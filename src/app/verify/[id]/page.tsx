'use client';

import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Alert,
  Button,
  Avatar,
  Divider,
  Stack,
  Snackbar,
  Stepper,
  Step,
  StepLabel,
  StepButton,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Person as PersonIcon,
  Description as DocumentIcon,
  CameraAlt as CameraIcon,
  CheckCircle as CheckIcon,
  ArrowForward as ArrowIcon,
  VerifiedUser as VerifiedUserIcon
} from '@mui/icons-material';
import { useParams } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import { PersonalInfoStep, DocumentStep, LivenessStep, VerificationFieldsStep } from '@/components/VerificationSteps';
import Logo from '@/components/Logo';
import VerificationSuccess from '@/components/VerificationSuccess';
import { useApiClient } from '@/hooks/useApiClient';

// Custom hook for application settings
const useApplicationSettings = (config: VerificationConfig | null) => {
  const applicationSettings = config?.application_settings || {};
  return {
    buttonColor: applicationSettings.buttonColor || '#6366F1',
    customMessage: applicationSettings.customMessage,
    showCustomMessage: applicationSettings.showCustomMessage
  };
};

// Powered by AutoVerify Component
const PoweredByAutoVerify = () => {
  return (
    <Box sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      py: { xs: 2, md: 3 },
      px: 2,
      background: 'transparent'
    }}>
      <Box sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        opacity: 0.8,
        transition: 'all 0.3s ease',
        '&:hover': {
          opacity: 1,
          transform: 'translateY(-1px)'
        }
      }}>
        <Typography variant="caption" sx={{
          color: 'rgba(255, 255, 255, 0.7)',
          fontSize: { xs: '0.75rem', md: '0.8rem' },
          fontWeight: 500,
          letterSpacing: '0.5px'
        }}>
          Powered by
        </Typography>
        
        <Logo iconColor="rgba(255, 255, 255, 0.9)" textColor="rgba(255, 255, 255, 0.9)" textHighlightColor="#A855F7" />
      </Box>
    </Box>
  );
};

interface UserDataFields {
    firstname: boolean;
    middlename: boolean;
    lastname: boolean;
    email: boolean;
    dateOfBirth: boolean;
    address: boolean;
  [key: string]: boolean;
}

interface GovernmentDataFields {
    bvn: boolean;
    nin: boolean;
    passport: boolean;
    driversLicense: boolean;
  [key: string]: boolean;
}

interface VerificationFields {
    email: boolean;
    phone: boolean;
    livenessGesture: boolean;
    staticFaceMatch: boolean;
    utilityBills: boolean;
  [key: string]: boolean;
}

interface VerificationSteps {
  user_data_enabled?: boolean;
  government_data_enabled?: boolean;
  liveness_active_enabled?: boolean;
  liveness_passive_enabled?: boolean;
  email_verification_enabled?: boolean;
  phone_verification_enabled?: boolean;
  user_data_fields?: UserDataFields;
  government_data_fields?: GovernmentDataFields;
  verification_fields?: VerificationFields;
}

interface ApplicationSettings {
  topBarColor?: string;
  buttonColor?: string;
  customMessage?: string;
  showCustomMessage?: boolean;
}

interface VerificationData {
  personalInfo: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    address?: string;
    [key: string]: string | undefined;
  };
  documents: {
    [key: string]: File | string | null | {
      document_file: string;
      document_number: string;
      extracted_data: {
        date_of_birth: string;
        gender: string;
        full_name: string;
        expiry_date?: string;
        issuing_country?: string;
      };
    };
  };
  liveness?: {
    cameraEnabled?: boolean;
    capturedImage?: string;
    images?: Record<string, string>;
  };
  ninDetails?: {
    document_number?: string;
    date_of_birth?: string;
    gender?: string;
    full_name?: string;
  };
  passportDetails?: {
    passport_number?: string;
    date_of_birth?: string;
    gender?: string;
    full_name?: string;
  };
  verificationFields: VerificationFields;
}

interface VerificationConfig {
  id: string;
  name: string;
  description: string;
  organization_id: string;
  verification_steps: VerificationSteps;
  required_documents: string[];
  optional_documents: string[];
  liveness_required: boolean;
  liveness_type: string;
  face_match_required: boolean;
  application_settings?: ApplicationSettings;
}

type VerificationStep = 'landing' | 'personal' | 'documents' | 'verification_fields' | 'liveness' | 'complete';

interface CustomerResponse {
  customerId: string;
  success: boolean;
  sessionId: string;
  sessionToken: string;
}

interface VerificationStepResponse {
  success: boolean;
  message?: string;
}

export default function PublicVerificationPage() {
  const params = useParams();
  const verificationId = params.id as string;
  const api = useApiClient();
  
  const [config, setConfig] = useState<VerificationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 5;
  const retryDelay = 2000; // 2 seconds

  const [currentStep, setCurrentStep] = useState<VerificationStep>('landing');
  const [verificationData, setVerificationData] = useState<VerificationData>({
    personalInfo: {},
    documents: {},
    verificationFields: {
      email: false,
      phone: false,
      livenessGesture: false,
      staticFaceMatch: false,
      utilityBills: false
    }
  });

  const [customerId, setCustomerId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [alertState, setAlertState] = useState<{
    open: boolean;
    message: string;
    severity: 'error' | 'warning' | 'info' | 'success';
  }>({
    open: false,
    message: '',
    severity: 'info'
  });

  const verificationIdMemo = useMemo(() => {
    if (typeof window !== 'undefined') {
      const pathParts = window.location.pathname.split('/');
      return pathParts[pathParts.indexOf('verify') + 1];
    }
    return null;
  }, []);

  const getStorageKey = (suffix: string) => `verification_${verificationIdMemo}_${suffix}`;

  // Custom alert helper function
  const showAlert = (message: string, severity: 'error' | 'warning' | 'info' | 'success' = 'error') => {
    setAlertState({
      open: true,
      message,
      severity
    });
  };

  const handleCloseAlert = () => {
    setAlertState(prev => ({ ...prev, open: false }));
  };

  const clearVerificationState = (preserveCustomerId: boolean = false) => {
    const customerId = preserveCustomerId ? localStorage.getItem(getStorageKey('customerId')) : null;
      localStorage.removeItem(getStorageKey('step'));
      localStorage.removeItem(getStorageKey('data'));
      localStorage.removeItem(getStorageKey('customerId'));
    localStorage.removeItem(getStorageKey('sessionId'));
    localStorage.removeItem(getStorageKey('sessionToken'));
    if (preserveCustomerId && customerId) {
      localStorage.setItem(getStorageKey('customerId'), customerId);
    }
  };

  const saveVerificationState = (nextStep: VerificationStep, data: VerificationData, customerId?: string) => {
    localStorage.setItem(getStorageKey('step'), nextStep);
    localStorage.setItem(getStorageKey('data'), JSON.stringify(data));
    if (customerId) {
      localStorage.setItem(getStorageKey('customerId'), customerId);
      setCustomerId(customerId);
    }
    setCurrentStep(nextStep);
    setVerificationData(data);
  };

  // Initialize verification data with configuration settings and prefilled data
  const initializeVerificationData = (config: VerificationConfig, prefilledData?: any) => {
    console.log('initializeVerificationData called with:', { config, prefilledData });
    const { verification_steps } = config;
    
    // Initialize personal info fields based on configuration
    const personalInfo: Record<string, string> = {};
    if (verification_steps.user_data_fields) {
      console.log('User data fields from config:', verification_steps.user_data_fields);
      Object.entries(verification_steps.user_data_fields).forEach(([field, enabled]) => {
        if (enabled) {
          // Use prefilled data if available, otherwise empty string
          let fieldValue = '';
          if (prefilledData) {
            // Map configuration field names to prefilled field names
            const fieldMapping: Record<string, string> = {
              firstname: 'firstName',
              middlename: 'middleName',
              lastname: 'lastName',
              email: 'email',
              phone: 'phone',
              dateOfBirth: 'dateOfBirth',
              address: 'address'
            };
            const prefilledFieldName = fieldMapping[field];
            console.log(`Mapping field ${field} to ${prefilledFieldName}, value:`, prefilledData[prefilledFieldName]);
            if (prefilledFieldName && prefilledData[prefilledFieldName]) {
              fieldValue = prefilledData[prefilledFieldName];
            }
          }
          
          // Store with the camelCase name that the component expects
          const componentFieldMapping: Record<string, string> = {
            firstname: 'firstName',
            middlename: 'middleName', 
            lastname: 'lastName',
            email: 'email',
            phone: 'phone',
            dateOfBirth: 'dateOfBirth',
            address: 'address'
          };
          const componentFieldName = componentFieldMapping[field] || field;
          personalInfo[componentFieldName] = fieldValue;
          console.log(`Set ${field} = ${fieldValue}`);
        }
      });
    }
    console.log('Final personalInfo:', personalInfo);

    // Initialize document fields based on configuration
    const documents: Record<string, null> = {};
    if (verification_steps.government_data_fields) {
      Object.entries(verification_steps.government_data_fields).forEach(([field, enabled]) => {
        if (enabled) {
          documents[field] = null;
        }
      });
    }

    // Initialize verification fields completion status (all start as false/incomplete)
    const verificationFields = {
      email: false,
      phone: false,
      livenessGesture: false,
      staticFaceMatch: false,
      utilityBills: false
    };

    return {
      personalInfo,
      documents,
      verificationFields
    };
  };

  // Fetch configuration and initialize data
  const fetchConfiguration = async () => {
    try {
      const response = await fetch(`/api/verify/${verificationIdMemo}`);
      if (!response.ok) {
        throw new Error('Failed to fetch configuration');
      }

      const data = await response.json();
      if (!data.configuration?.id || !data.configuration?.organization_id) {
        throw new Error('Invalid configuration format');
      }

      setConfig(data.configuration);
      
      // Store organization ID in localStorage
      if (data.configuration?.organization_id) {
        localStorage.setItem('organizationId', data.configuration.organization_id);
      }

      // If we have session and customer IDs from the response, store them
      if (data.configuration?.session_id) {
        setSessionId(data.configuration.session_id);
        localStorage.setItem(getStorageKey('sessionId'), data.configuration.session_id);
      }
      if (data.configuration?.customer_id) {
        setCustomerId(data.configuration.customer_id);
        localStorage.setItem(getStorageKey('customerId'), data.configuration.customer_id);
      }

      // Initialize verification data with configuration settings and prefilled data
      console.log('Configuration received:', data.configuration);
      console.log('Prefilled user data:', data.configuration?.prefilled_user_data);
      
      const initialData = initializeVerificationData(data.configuration, data.configuration?.prefilled_user_data);
      console.log('Initial data after initialization:', initialData);
      
      setVerificationData(prevData => ({
        ...prevData,
        ...initialData,
        personalInfo: {
          ...prevData.personalInfo,
          ...initialData.personalInfo
        }
      }));
      
      return data.configuration;
    } catch (error) {
      console.error('Error fetching configuration:', error);
      throw error;
    }
  };

  // Initialize on mount
  useEffect(() => {
    const initializeVerification = async () => {
      if (!verificationIdMemo) {
        setError('Invalid verification URL');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // First check for step parameter in URL
        const urlParams = new URLSearchParams(window.location.search);
        const stepParam = urlParams.get('step');
        
        // If it's the complete step, we still need the configuration for styling
        if (stepParam === 'complete') {
          // Fetch configuration first
        await fetchConfiguration();

          // Clear state but preserve customer ID
          clearVerificationState(true);

          setCurrentStep('complete');
          setLoading(false);
          return;
        }
        
        // For other steps, proceed with normal initialization
        const configData = await fetchConfiguration();
        
        // Check if we have prefilled data
        console.log('Checking for prefilled data:', {
          prefilledUserData: configData?.prefilled_user_data,
          hasKeys: configData?.prefilled_user_data ? Object.keys(configData.prefilled_user_data).length : 0,
          configData: configData
        });
        
        const hasPrefilledData = configData?.prefilled_user_data && Object.keys(configData.prefilled_user_data).length > 0;
        
        if (hasPrefilledData) {
          // If we have prefilled data, clear any saved state and go directly to personal info
          console.log('Has prefilled data, clearing saved state and going directly to personal info');
          setCurrentStep('personal');
          clearVerificationState();
        } else {
          console.log('No prefilled data found, proceeding with normal flow');
          // Only restore saved state if we don't have prefilled data
        const savedStep = localStorage.getItem(getStorageKey('step'));
        const savedData = localStorage.getItem(getStorageKey('data'));
        const savedCustomerId = localStorage.getItem(getStorageKey('customerId'));
        const savedSessionId = localStorage.getItem(getStorageKey('sessionId'));

        if (savedStep && savedData && savedStep !== 'landing' && savedStep !== 'complete') {
          setCurrentStep(savedStep as VerificationStep);
          setVerificationData(JSON.parse(savedData));
          if (savedCustomerId) {
            setCustomerId(savedCustomerId);
          }
          if (savedSessionId) {
            setSessionId(savedSessionId);
          }
          console.log('Restored verification state:', { step: savedStep, customerId: savedCustomerId, sessionId: savedSessionId });
        } else {
          setCurrentStep('landing');
          clearVerificationState();
          }
        }
        setLoading(false);
      } catch (error) {
        console.error('Error initializing verification:', error);
        if (retryCount < maxRetries) {
          setRetryCount(prev => prev + 1);
          setTimeout(initializeVerification, retryDelay);
        } else {
        setError(error instanceof Error ? error.message : 'Failed to initialize verification');
        setCurrentStep('landing');
        clearVerificationState();
        setLoading(false);
        }
      }
    };

    initializeVerification();
  }, [verificationIdMemo]);

  // Save state changes to localStorage
  useEffect(() => {
    if (currentStep !== 'landing' && currentStep !== 'complete') {
      localStorage.setItem(getStorageKey('step'), currentStep);
      localStorage.setItem(getStorageKey('data'), JSON.stringify(verificationData));
      if (customerId) {
        localStorage.setItem(getStorageKey('customerId'), customerId);
      }
      if (sessionId) {
        localStorage.setItem(getStorageKey('sessionId'), sessionId);
      }
    }
  }, [currentStep, verificationData, customerId, sessionId]);

  // Get application settings with fallback values
  const { buttonColor, customMessage, showCustomMessage } = useApplicationSettings(config);

  // Submit personal info with configuration validation
  const submitPersonalInfo = async (personalData: typeof verificationData.personalInfo) => {
    try {
      if (!config?.verification_steps.user_data_fields) {
        throw new Error('User data configuration is missing');
      }

      // 🧹 CLEANUP: Clear old verification data when existing customer continues
      console.log('🧹 Checking for existing customer to clear old verification data...');
      const emailValue = personalData.email;
      
      if (emailValue && customerId) {
        console.log('🧹 Clearing old verification data for existing customer:', customerId);
        
        try {
          // Clear old documents
          const deleteDocsResponse = await fetch('/api/customers/clear-verification-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              customerId,
              dataTypes: ['documents', 'liveness_checks']
            })
          });
          
          if (deleteDocsResponse.ok) {
            const result = await deleteDocsResponse.json();
            console.log('✅ Cleanup completed:', result);
          } else {
            console.warn('❌ Cleanup failed:', await deleteDocsResponse.text());
          }
        } catch (cleanupError) {
          console.warn('❌ Cleanup error:', cleanupError);
          // Don't fail the submission if cleanup fails
        }
      }

      // Map form field names to API field names
      const fieldMapping: Record<string, string> = {
        firstName: 'first_name',
        middleName: 'middle_name',
        lastName: 'last_name',
        dateOfBirth: 'date_of_birth',
        email: 'email',
        phone: 'phone',
        address: 'address'
      };

      // Convert form data to match API field names
      const mappedPersonalData: Record<string, string> = {};
      Object.entries(personalData).forEach(([key, value]) => {
        const apiKey = fieldMapping[key];
        if (apiKey && value) {
          mappedPersonalData[apiKey] = value;
        }
      });

      // Validate required fields based on configuration
      const requiredFields = Object.entries(config.verification_steps.user_data_fields)
        .filter(([, enabled]) => enabled)
        .map(([field]) => {
          // Map configuration field names to API field names
          switch (field) {
            case 'firstname': return 'first_name';
            case 'middlename': return 'middle_name';
            case 'lastname': return 'last_name';
            case 'dateOfBirth': return 'date_of_birth';
            default: return field;
          }
        });

      const missingFields = requiredFields.filter(field => {
        // Find the form field name for this API field
        const formField = Object.entries(fieldMapping).find(([, apiField]) => apiField === field)?.[0];
        return !formField || !personalData[formField];
      });

      if (missingFields.length > 0) {
        // Convert API field names back to form field names for error message
        const formFieldNames = missingFields.map(field => {
          const formField = Object.entries(fieldMapping).find(([, apiField]) => apiField === field)?.[0];
          return formField || field;
        });
        throw new Error(`Required fields missing: ${formFieldNames.join(', ')}`);
      }

      // Create customer with configured fields
      const { data: customerData, error: customerError } = await api.post<CustomerResponse>('/api/customers', {
        ...mappedPersonalData,
        configurationId: config?.id,
      });

      if (customerError) {
        throw new Error(customerError);
      }
      
      // Store customer ID
      if (!customerData?.customerId) {
        throw new Error('Customer ID not returned from API');
      }
      
      setCustomerId(customerData.customerId);
      localStorage.setItem(getStorageKey('customerId'), customerData.customerId);
      
      // Store session ID and token from customer creation response
      if (!customerData?.sessionId || !customerData?.sessionToken) {
        throw new Error('Session information not returned from API');
      }
      
      setSessionId(customerData.sessionId);
      localStorage.setItem(getStorageKey('sessionId'), customerData.sessionId);
      localStorage.setItem(getStorageKey('sessionToken'), customerData.sessionToken);

      // Log activity for personal info completion
      try {
        await api.post('/api/logs/activity', {
          action: 'personal_info_completed',
          user_email: mappedPersonalData.email,
          customer_id: customerData.customerId,
          session_id: customerData.sessionId,
          message: `${mappedPersonalData.email || 'Customer'} filled personal information`,
          details: 'Customer completed the personal information step in verification process',
          page: 'verify'
        });
      } catch (logError) {
        console.error('Failed to log activity:', logError);
        // Don't fail the verification process if logging fails
      }

      return customerData;
    } catch (error) {
      console.error('Error submitting personal info:', error);
        throw error;
    }
  };

  const submitVerificationStep = async (stepType: string, stepData: Record<string, unknown>, isLastStep: boolean = false) => {
    if (!customerId) {
      throw new Error('Customer ID not found');
    }

    try {
      const organizationId = localStorage.getItem('organizationId');
      const sessionId = localStorage.getItem(getStorageKey('sessionId'));

      if (!organizationId || !sessionId) {
        throw new Error('Missing required session information');
      }

      // Always use 'in_progress' status as sessions start from 'initiated' 
      // and can only transition to 'in_progress' first, then to 'passed'
      const targetStatus = 'in_progress';

      console.log('Submitting verification step:', {
        stepType,
        sessionId,
        targetStatus,
        isLastStep,
        organizationId
      });

      const { data, error } = await api.post<VerificationStepResponse>(
        `/api/v1/verification/sessions/${sessionId}/verification`,
        {
          stepType,
          stepData,
          status: targetStatus
        },
        {
          'x-organization-id': organizationId
        }
      );

      if (error) {
        console.error('Error from verification step API:', error);
        throw new Error(error);
      }

      console.log('Verification step submitted successfully:', data);
      
      // Log activity for verification step completion
      try {
        const userEmail = verificationData.personalInfo?.email || 'Unknown';
        let stepMessage = '';
        if (stepType === 'verification_fields') {
          stepMessage = `${userEmail} completed verification fields`;
        } else if (stepType === 'face_verification') {
          stepMessage = `${userEmail} completed liveness check`;
        } else {
          stepMessage = `${userEmail} completed ${stepType}`;
        }
        
        await api.post('/api/logs/activity', {
          action: stepType === 'face_verification' ? 'liveness_check_completed' : 'verification_fields_completed',
          user_email: userEmail,
          customer_id: customerId,
          session_id: sessionId,
          message: stepMessage,
          details: `Customer completed the ${stepType} step in verification process`,
          page: 'verify'
        });
      } catch (logError) {
        console.error('Failed to log activity:', logError);
        // Don't fail the verification process if logging fails
      }
      
      return data;
    } catch (error) {
      console.error('Error submitting verification step:', error);
      throw error;
    }
  };

  const completeVerification = async () => {
    if (!customerId) {
      throw new Error('Customer ID not found');
    }

    try {
      console.log('Completing verification for customer:', customerId);
      
      const { data, error } = await api.post(
        `/api/verify/${verificationIdMemo}/complete`,
        {
          customerId
        }
      );

      if (error) {
        console.error('Error completing verification:', error);
        throw new Error(error);
      }

      console.log('Verification completed successfully:', data);
      return data;
    } catch (error) {
      console.error('Error in complete verification:', error);
      throw error;
    }
  };

  const submitGovernmentDocuments = async (documents: Record<string, File | string | null | {
    document_file: string;
    document_number: string;
    extracted_data: {
      date_of_birth: string;
      gender: string;
      full_name: string;
      expiry_date?: string;
      issuing_country?: string;
    };
  }>) => {
    try {
      const organizationId = localStorage.getItem('organizationId');
      const sessionId = localStorage.getItem(`verification_${verificationIdMemo}_sessionId`);

      if (!organizationId || !sessionId) {
        throw new Error('Missing required session information');
      }

      // Check if all documents are marked as skipped
      const allSkipped = Object.values(documents).every(doc => doc === 'skipped');
      
      if (allSkipped) {
        // If all documents are skipped, just update verification data and move to next step
        const updatedData = {
          ...verificationData,
          documents
        };
        setVerificationData(updatedData);
        saveVerificationState('verification_fields', updatedData);
        
        // Log activity for skipped documents step
        try {
          const userEmail = verificationData.personalInfo?.email || 'Unknown';
          await api.post('/api/logs/activity', {
            action: 'government_documents_completed',
            user_email: userEmail,
            customer_id: customerId,
            session_id: sessionId,
            message: `${userEmail} skipped government documents`,
            details: 'Customer skipped the government documents upload step in verification process',
            page: 'verify'
          });
        } catch (logError) {
          console.error('Failed to log activity:', logError);
        }
        
        setCurrentStep('verification_fields');
        return;
      }

      // Check if documents are already uploaded (they have URLs or are objects with document_file)
      const hasUploadedDocuments = Object.values(documents).some(doc => 
        (typeof doc === 'string' && doc.startsWith('http')) || 
        (typeof doc === 'object' && doc !== null && 'document_file' in doc)
      );

      if (hasUploadedDocuments) {
        // Documents are already uploaded, just move to next step
        const updatedData = {
          ...verificationData,
          documents
        };
        setVerificationData(updatedData);
        saveVerificationState('verification_fields', updatedData);
        
        // Log activity for already uploaded documents
        try {
          const userEmail = verificationData.personalInfo?.email || 'Unknown';
          await api.post('/api/logs/activity', {
            action: 'government_documents_completed',
            user_email: userEmail,
            customer_id: customerId,
            session_id: sessionId,
            message: `${userEmail} already has government documents`,
            details: 'Customer already has government documents uploaded in verification process',
            page: 'verify'
          });
        } catch (logError) {
          console.error('Failed to log activity:', logError);
        }
        
        setCurrentStep('verification_fields');
        return;
      }

      // Upload each document that isn't skipped
      const uploadPromises = Object.entries(documents).map(async ([docType, file]) => {
        if (!file || typeof file === 'string') return null;

        const formData = new FormData();
        formData.append('file', file as File);
        formData.append('documentType', docType);
        formData.append('email', verificationData.personalInfo.email || '');
        formData.append('organizationId', organizationId);
        formData.append('sessionId', sessionId);

        const response = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `Failed to upload ${docType}`);
        }

        const data = await response.json();
        console.log(`Document upload response for ${docType}:`, data);
        return data;
      });

      const uploadResults = await Promise.all(uploadPromises);
      console.log('All document upload results:', uploadResults);

      // Update verification data with uploaded document URLs
      const updatedDocuments = { ...documents };
      uploadResults.forEach(result => {
        if (result && result.document) {
          const { document_type, front_url } = result.document;
          updatedDocuments[document_type] = front_url;
        }
      });

      const updatedData = {
        ...verificationData,
        documents: updatedDocuments
      };
      setVerificationData(updatedData);
      saveVerificationState('verification_fields', updatedData);
      
      // Log activity for document upload completion
      try {
        const userEmail = verificationData.personalInfo?.email || 'Unknown';
        await api.post('/api/logs/activity', {
          action: 'government_documents_completed',
          user_email: userEmail,
          customer_id: customerId,
          session_id: sessionId,
          message: `${userEmail} uploaded government documents`,
          details: 'Customer completed the government documents upload step in verification process',
          page: 'verify'
        });
      } catch (logError) {
        console.error('Failed to log activity:', logError);
        // Don't fail the verification process if logging fails
      }
      
      setCurrentStep('verification_fields');

    } catch (error) {
      console.error('Error uploading documents:', error);
      throw error;
    }
  };

  const nextStep = async () => {
    try {
      switch (currentStep) {
        case 'personal':
          if (Object.keys(verificationData.personalInfo || {}).length === 0) {
            showAlert('Please fill in the required information', 'warning');
            return;
          }

          // Submit personal info and create customer
          await submitPersonalInfo(verificationData.personalInfo);

          // Move to next step - check if any government data fields are actually enabled
          const hasGovernmentDataFields = config?.verification_steps?.government_data_fields && 
            Object.values(config.verification_steps.government_data_fields).some(field => field);
          const hasVerificationFields = config?.verification_steps?.verification_fields &&
            Object.values(config.verification_steps.verification_fields).some(field => field);

          if (hasGovernmentDataFields) {
            setCurrentStep('documents');
            saveVerificationState('documents', verificationData, customerId || undefined);
          } else if (hasVerificationFields || config?.verification_steps?.verification_fields?.livenessGesture) {
            setCurrentStep('verification_fields');
            saveVerificationState('verification_fields', verificationData, customerId || undefined);
          } else {
            // Call the completion endpoint to finalize verification
            await completeVerification();
            
            setCurrentStep('complete');
            // Keep customer ID but clear other state
            localStorage.removeItem(getStorageKey('step'));
            localStorage.removeItem(getStorageKey('data'));
            localStorage.removeItem(getStorageKey('sessionId'));
          }
          break;

        case 'documents':
          // Check if documents are required or skipped
          const documents = verificationData.documents || {};
          const allSkipped = Object.values(documents).every(doc => doc === 'skipped');
          const hasDocuments = Object.keys(documents).length > 0;

          if (!hasDocuments && !allSkipped) {
            showAlert('Please upload the required documents or skip this step', 'warning');
            return;
          }
          
          await submitGovernmentDocuments(documents);

          // Move to next step - check if verification fields are enabled
          const hasVerificationFieldsFromDocs = config?.verification_steps?.verification_fields &&
            Object.values(config.verification_steps.verification_fields).some(field => field);

          if (hasVerificationFieldsFromDocs || config?.verification_steps?.verification_fields?.livenessGesture) {
            setCurrentStep('verification_fields');
            saveVerificationState('verification_fields', verificationData, customerId || undefined);
          } else {
            // Call the completion endpoint to finalize verification
            await completeVerification();
            
            setCurrentStep('complete');
            // Keep customer ID but clear other state
            localStorage.removeItem(getStorageKey('step'));
            localStorage.removeItem(getStorageKey('data'));
            localStorage.removeItem(getStorageKey('sessionId'));
          }
          break;

        case 'verification_fields':
          // Check if liveness check is enabled to determine if this is the last step
          const hasLivenessCheck = config?.verification_steps?.verification_fields?.livenessGesture || false;
          const isLastStepForVerificationFields = !hasLivenessCheck;

          // Submit verification fields step
          await submitVerificationStep('verification_fields', verificationData.verificationFields || {}, isLastStepForVerificationFields);

          if (hasLivenessCheck) {
            setCurrentStep('liveness');
            saveVerificationState('liveness', verificationData, customerId || undefined);
          } else {
            // Call the completion endpoint to finalize verification
            await completeVerification();
            
            setCurrentStep('complete');
            // Keep customer ID but clear other state
            localStorage.removeItem(getStorageKey('step'));
            localStorage.removeItem(getStorageKey('data'));
            localStorage.removeItem(getStorageKey('sessionId'));
          }
          break;

        case 'liveness':
          // Submit liveness verification step - this is always the last step
          await submitVerificationStep('face_verification', verificationData.liveness || {}, true);
          
          // Call the completion endpoint to finalize verification
          await completeVerification();
          
          setCurrentStep('complete');
          // Keep customer ID but clear other state
          localStorage.removeItem(getStorageKey('step'));
          localStorage.removeItem(getStorageKey('data'));
          localStorage.removeItem(getStorageKey('sessionId'));
          break;
      }
    } catch (error) {
      console.error('Error proceeding to next step:', error);
      showAlert(error instanceof Error ? error.message : 'An error occurred', 'error');
    }
  };

  // Helper function to get step status
  const getStepStatus = (step: string): 'completed' | 'current' | 'pending' => {
    switch (step) {
      case 'personal':
        return Object.values(verificationData.personalInfo).some(Boolean) ? 'completed' : currentStep === 'personal' ? 'current' : 'pending';
      case 'documents':
        return Object.values(verificationData.documents).some(Boolean) ? 'completed' : currentStep === 'documents' ? 'current' : 'pending';
      case 'verification_fields':
        return Object.values(verificationData.verificationFields).some(Boolean) ? 'completed' : currentStep === 'verification_fields' ? 'current' : 'pending';
      case 'liveness':
        // Allow transitioning to liveness if it's the current step or if verification fields are completed/skipped
        if (currentStep === 'liveness') return 'current';
        if (verificationData.liveness?.images) return 'completed';
        if (currentStep === 'verification_fields' &&
          (!config?.verification_steps?.verification_fields ||
            Object.values(verificationData.verificationFields).every(field => field === false))) {
          return 'current';
        }
        return 'pending';
      default:
        return 'pending';
    }
  };

  // Stepper Component
  const VerificationStepper = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    
    const steps = [
      {
        id: 'personal',
        label: 'Personal Info',
        icon: <PersonIcon />,
        enabled: config?.verification_steps.user_data_enabled
      },
      {
        id: 'documents',
        label: 'Documents',
        icon: <DocumentIcon />,
        enabled: config?.verification_steps.government_data_enabled
      },
      {
        id: 'verification_fields',
        label: 'Verification',
        icon: <VerifiedUserIcon />,
        enabled: config?.verification_steps.verification_fields &&
          Object.values(config.verification_steps.verification_fields).some(Boolean)
      },
      {
        id: 'liveness',
        label: 'Liveness',
        icon: <CameraIcon />,
        enabled: config?.verification_steps.verification_fields?.livenessGesture || false
      }
    ].filter(step => step.enabled);

    const handleStepClick = (stepId: string) => {
      const status = getStepStatus(stepId);
      // Only allow clicking on completed steps or the current step
      if (status === 'completed' || status === 'current') {
        setCurrentStep(stepId as VerificationStep);
        saveVerificationState(stepId as VerificationStep, verificationData, customerId || undefined);
      }
    };

    const getActiveStepIndex = () => {
      const stepIndex = steps.findIndex(step => step.id === currentStep);
      return stepIndex >= 0 ? stepIndex : 0;
    };

    // Mobile stepper view
    if (isMobile) {
      return (
        <Box sx={{
          width: '100%',
          bgcolor: 'background.paper',
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}>
          <Box sx={{ mb: 3, textAlign: 'center' }}>
            <Logo />
          </Box>
          
          <Stepper 
            activeStep={getActiveStepIndex()} 
            alternativeLabel
            sx={{
              '& .MuiStepLabel-root': {
                cursor: 'pointer'
              },
              '& .MuiStepIcon-root': {
                color: 'rgba(99, 102, 241, 0.3)',
                '&.Mui-active': {
                  color: buttonColor,
                },
                '&.Mui-completed': {
                  color: buttonColor,
                }
              },
              '& .MuiStepLabel-label': {
                fontSize: { xs: '0.7rem', sm: '0.75rem' },
                fontWeight: 500,
                '&.Mui-active': {
                  color: buttonColor,
                  fontWeight: 600
                },
                '&.Mui-completed': {
                  color: 'text.primary',
                  fontWeight: 500
                }
              }
            }}
          >
            {steps.map((step, index) => {
              const status = getStepStatus(step.id);
              const isClickable = status === 'completed' || status === 'current';
              
              return (
                <Step key={step.id} completed={status === 'completed'}>
                  <StepButton
                    onClick={() => isClickable && handleStepClick(step.id)}
                    disabled={!isClickable}
                    sx={{
                      '& .MuiStepLabel-label': {
                        fontSize: { xs: '0.7rem', sm: '0.75rem' }
                      }
                    }}
                  >
                    <StepLabel>{step.label}</StepLabel>
                  </StepButton>
                </Step>
              );
            })}
          </Stepper>
        </Box>
      );
    }

    // Desktop sidebar view (existing layout)
    return (
      <Box sx={{
        width: 280,
        bgcolor: 'background.paper',
        borderRight: '1px solid',
        borderColor: 'divider',
        p: 3
      }}>
        <Box sx={{ mb: 4 }}>
          <Logo />
        </Box>

        <Stack spacing={2}>
          {steps.map((step) => {
            const status = getStepStatus(step.id);
            const isActive = currentStep === step.id;

            return (
              <Box 
                key={step.id} 
                onClick={() => handleStepClick(step.id)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  p: 2,
                  borderRadius: 2,
                  cursor: 'pointer',
                  bgcolor: isActive ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                  '&:hover': {
                    bgcolor: isActive ? 'rgba(99, 102, 241, 0.1)' : 'action.hover'
                  }
                }}
              >
                <Box sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: status === 'completed' ? buttonColor : 'rgba(99, 102, 241, 0.1)',
                  color: status === 'completed' ? 'white' : buttonColor,
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  flexShrink: 0
                }}>
                  {status === 'completed' ? <CheckIcon fontSize="small" /> : step.icon}
                </Box>
                <Box>
                  <Typography sx={{
                    fontWeight: 500,
                    color: isActive ? buttonColor : 'text.primary',
                    fontSize: '0.875rem'
                  }}>
                    {step.label}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Stack>
      </Box>
    );
  };

  // Navigation functions
  const startVerification = () => {
    setCurrentStep('personal');
  };

  const prevStep = () => {
    switch (currentStep) {
      case 'personal':
        setCurrentStep('landing');
        break;
      case 'documents':
        setCurrentStep('personal');
        break;
      case 'verification_fields':
        setCurrentStep('documents');
        break;
      case 'liveness':
        setCurrentStep('verification_fields');
        break;
      default:
        break;
    }
  };

  const SessionRequiredStep = ({ children }: { children: React.ReactNode }) => {
    const sessionId = localStorage.getItem(getStorageKey('sessionId'));
    
    if (!sessionId) {
      return (
        <Box sx={{ textAlign: 'center', p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2, color: 'error.main', fontWeight: 500 }}>
            Session ID not found
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Please complete personal information first.
          </Typography>
          <Button
            variant="contained"
            onClick={() => setCurrentStep('personal')}
            sx={{
              bgcolor: buttonColor,
              '&:hover': { bgcolor: '#4F46E5' }
            }}
          >
            Go Back
          </Button>
      </Box>
    );
    }

    return <>{children}</>;
  };

  const renderStep = () => {
    switch (currentStep) {
      case 'landing':
        return (
          <Box sx={{ textAlign: 'center', maxWidth: 600, mx: 'auto', p: 3 }}>
            {/* ... existing landing step code ... */}
          </Box>
        );
      case 'personal':
        return (
          <PersonalInfoStep
            fields={config?.verification_steps.user_data_fields || {} as UserDataFields}
            buttonColor={buttonColor}
            onNext={nextStep}
            showNavigation
            verificationData={verificationData}
            setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
          />
        );
      case 'documents':
        return (
          <SessionRequiredStep>
            <DocumentStep
              fields={config?.verification_steps.government_data_fields || {} as GovernmentDataFields}
              buttonColor={buttonColor}
              onNext={nextStep}
              onBack={prevStep}
              showNavigation
              verificationData={verificationData}
              setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
              config={config || undefined}
              getStorageKey={getStorageKey}
            />
          </SessionRequiredStep>
        );
      case 'verification_fields':
        const verificationFields: VerificationFields = {
          email: config?.verification_steps.verification_fields?.email || false,
          phone: config?.verification_steps.verification_fields?.phone || false,
          livenessGesture: config?.verification_steps.verification_fields?.livenessGesture || false,
          staticFaceMatch: config?.verification_steps.verification_fields?.staticFaceMatch || false,
          utilityBills: config?.verification_steps.verification_fields?.utilityBills || false
        };
        return (
          <SessionRequiredStep>
            <VerificationFieldsStep
              fields={verificationFields}
              buttonColor={buttonColor}
              onNext={nextStep}
              onBack={prevStep}
              showNavigation
              verificationData={verificationData}
              setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
              sessionId={sessionId}
            />
          </SessionRequiredStep>
        );
      case 'liveness':
        const livenessFields: VerificationFields = {
          email: config?.verification_steps.verification_fields?.email || false,
          phone: config?.verification_steps.verification_fields?.phone || false,
          livenessGesture: config?.verification_steps.verification_fields?.livenessGesture || false,
          staticFaceMatch: config?.verification_steps.verification_fields?.staticFaceMatch || false,
          utilityBills: config?.verification_steps.verification_fields?.utilityBills || false
        };
        return (
          <SessionRequiredStep>
            <LivenessStep
              fields={livenessFields}
              buttonColor={buttonColor}
              onNext={nextStep}
              onBack={prevStep}
              showNavigation
              setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
            />
          </SessionRequiredStep>
        );
      case 'complete':
        return (
          <VerificationSuccess
            buttonColor={buttonColor}
            verificationId={verificationId}
          />
        );
      default:
        return null;
    }
  };

  // Loading state
  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, py: 4 }}>
        <CircularProgress size={24} sx={{ color: config?.application_settings?.buttonColor || '#6366F1' }} />
        <Typography variant="body2" color="text.secondary">
          {retryCount > 0 
            ? `Loading verification configuration (attempt ${retryCount}/${maxRetries})...`
            : 'Loading verification configuration...'}
          </Typography>
      </Box>
    );
  }

  // Error state
  if (error) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, py: 4 }}>
        <Typography variant="body1" color="error" align="center" gutterBottom>
          {error}
        </Typography>
        <Button
          variant="contained"
          onClick={() => {
            setRetryCount(0);
            setError(null);
            setLoading(true);
            fetchConfiguration();
          }}
          sx={{
            bgcolor: config?.application_settings?.buttonColor || '#6366F1',
            '&:hover': { bgcolor: '#4F46E5' }
          }}
        >
          Try Again
        </Button>
      </Box>
    );
  }

  // Completion Step
  if (currentStep === 'complete') {
    // Only render success page if we have the configuration loaded
    if (!config) {
    return (
      <Box sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
          bgcolor: 'background.default'
        }}>
          <CircularProgress sx={{ color: buttonColor }} />
      </Box>
    );
  }
    return (
      <VerificationSuccess
        buttonColor={buttonColor}
        verificationId={verificationId}
      />
    );
  }

  // Landing page content
  if (currentStep === 'landing' && config) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        p: { xs: 1, sm: 2, md: 4 }
      }}>
        <Box sx={{ maxWidth: { xs: '100%', md: 1200 }, mx: 'auto', pt: { xs: 1, sm: 2, md: 4 } }}>
          <Paper elevation={24} sx={{ 
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            borderRadius: { xs: 2, md: 3 },
            overflow: 'hidden',
            minHeight: { xs: 'auto', md: 600 },
            mx: { xs: 0, sm: 1, md: 0 }
          }}>
            <VerificationStepper />
            <Box sx={{ flex: 1, p: { xs: 2, sm: 3, md: 4 } }}>
              <Box sx={{ maxWidth: { xs: '100%', sm: 480, md: 520 }, mx: 'auto' }}>
                {/* Logo */}
                {/* <Box sx={{ textAlign: 'center', mb: 4 }}>
                  <Logo />
                </Box> */}
          
                {/* Welcome Message */}
              <Typography variant="h4" sx={{ 
                  fontWeight: 600,
                  textAlign: 'center',
                mb: { xs: 1.5, md: 2 },
                  fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.25rem' },
                  lineHeight: { xs: 1.2, md: 1.3 }
              }}>
                  Welcome to Identity Verification
              </Typography>
              
                <Typography variant="body1" sx={{ 
                  color: 'text.secondary',
                textAlign: 'center',
                  mb: { xs: 3, md: 4 },
                  fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
                  lineHeight: { xs: 1.4, md: 1.5 },
                  px: { xs: 1, sm: 0 }
              }}>
                  Please complete the following steps to verify your identity. This process typically takes 2-3 minutes.
              </Typography>

                {/* Steps Overview */}
                <Stack spacing={{ xs: 1.5, md: 2 }} sx={{ mb: 4 }}>
                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: { xs: 1.5, md: 2 },
                    p: { xs: 1.5, md: 2 },
                    borderRadius: 2,
                    bgcolor: 'rgba(99, 102, 241, 0.05)',
                    border: '1px solid rgba(99, 102, 241, 0.1)'
                  }}>
                    <Avatar sx={{ 
                      bgcolor: 'rgba(99, 102, 241, 0.1)',
                      width: { xs: 36, md: 40 },
                      height: { xs: 36, md: 40 }
                    }}>
                      <PersonIcon sx={{ 
                        color: buttonColor,
                        fontSize: { xs: '1.2rem', md: '1.5rem' }
                      }} />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle1" sx={{ 
                        fontWeight: 600,
                        fontSize: { xs: '0.9rem', md: '1rem' }
                      }}>
                        Personal Information
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{
                        fontSize: { xs: '0.8rem', md: '0.875rem' }
                      }}>
                        Basic details for identification
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: { xs: 1.5, md: 2 },
                    p: { xs: 1.5, md: 2 },
                    borderRadius: 2,
                    bgcolor: 'rgba(99, 102, 241, 0.05)',
                    border: '1px solid rgba(99, 102, 241, 0.1)'
                  }}>
                    <Avatar sx={{ 
                      bgcolor: 'rgba(99, 102, 241, 0.1)',
                      width: { xs: 36, md: 40 },
                      height: { xs: 36, md: 40 }
                    }}>
                      <DocumentIcon sx={{ 
                        color: buttonColor,
                        fontSize: { xs: '1.2rem', md: '1.5rem' }
                      }} />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle1" sx={{ 
                        fontWeight: 600,
                        fontSize: { xs: '0.9rem', md: '1rem' }
                      }}>
                        Document Verification
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{
                        fontSize: { xs: '0.8rem', md: '0.875rem' }
                      }}>
                        Upload required documents
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: { xs: 1.5, md: 2 },
                    p: { xs: 1.5, md: 2 },
                    borderRadius: 2,
                    bgcolor: 'rgba(99, 102, 241, 0.05)',
                    border: '1px solid rgba(99, 102, 241, 0.1)'
                  }}>
                    <Avatar sx={{ 
                      bgcolor: 'rgba(99, 102, 241, 0.1)',
                      width: { xs: 36, md: 40 },
                      height: { xs: 36, md: 40 }
                    }}>
                      <CameraIcon sx={{ 
                        color: buttonColor,
                        fontSize: { xs: '1.2rem', md: '1.5rem' }
                      }} />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle1" sx={{ 
                        fontWeight: 600,
                        fontSize: { xs: '0.9rem', md: '1rem' }
                      }}>
                        Face Verification
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{
                        fontSize: { xs: '0.8rem', md: '0.875rem' }
                      }}>
                        Quick selfie verification
                      </Typography>
                    </Box>
                  </Box>
              </Stack>

                {/* Custom Message */}
                {showCustomMessage && customMessage && (
                  <Alert severity="info" sx={{ mb: 4 }}>
                    {customMessage}
                  </Alert>
                )}

              <Divider sx={{ my: { xs: 3, md: 4 } }} />

              {/* CTA Button */}
              <Button
                variant="contained"
                size="large"
                fullWidth
                endIcon={<ArrowIcon />}
                onClick={startVerification}
                sx={{
                  background: `linear-gradient(135deg, ${buttonColor} 0%, ${buttonColor}dd 100%)`,
                  py: { xs: 1.5, md: 2 },
                  fontSize: { xs: '1rem', md: '1.2rem' },
                  fontWeight: 600,
                  textTransform: 'none',
                  borderRadius: 3,
                  boxShadow: `0 8px 32px ${buttonColor}40`,
                  '&:hover': {
                    background: `linear-gradient(135deg, ${buttonColor} 0%, ${buttonColor}cc 100%)`,
                    transform: 'translateY(-2px)',
                    boxShadow: `0 12px 40px ${buttonColor}50`
                  },
                  transition: 'all 0.3s ease'
                }}
              >
                Start Verification Process
              </Button>

              {/* Security Info */}
              <Box sx={{
                mt: 4,
                p: { xs: 2, md: 3 },
                borderRadius: 2,
                bgcolor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                textAlign: 'center'
              }}>
                <CheckIcon sx={{ color: '#10b981', mb: 1 }} />
                <Typography variant="body2" sx={{ 
                  color: '#059669', 
                  fontWeight: 500,
                  fontSize: { xs: '0.8rem', md: '0.875rem' }
                }}>
                  🔒 Your information is secure and encrypted
                </Typography>
                <Typography variant="caption" sx={{ 
                  color: '#6b7280', 
                  display: 'block', 
                  mt: 1,
                  fontSize: { xs: '0.7rem', md: '0.75rem' }
                }}>
                  This process typically takes 2-3 minutes • SSL Encrypted • GDPR Compliant
                </Typography>
                </Box>
              </Box>
            </Box>
          </Paper>
        </Box>
        
        {/* Powered by AutoVerify */}
        <PoweredByAutoVerify />
        
        {/* Custom Alert Snackbar */}
        <Snackbar
          open={alertState.open}
          autoHideDuration={6000}
          onClose={handleCloseAlert}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleCloseAlert}
            severity={alertState.severity}
            sx={{
              width: '100%',
              borderRadius: 2,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
              '& .MuiAlert-icon': {
                fontSize: '1.5rem'
              },
              '& .MuiAlert-message': {
                fontSize: '1rem',
                fontWeight: 500
              }
            }}
          >
            {alertState.message}
          </Alert>
        </Snackbar>
      </Box>
    );
  }

  // Personal Information Step
  if (currentStep === 'personal' && config) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        p: { xs: 2, md: 4 }
      }}>
        <Box sx={{ maxWidth: { xs: '100%', md: 1200 }, mx: 'auto', pt: { xs: 2, md: 4 } }}>
          <Paper elevation={24} sx={{ 
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            borderRadius: 3,
            overflow: 'hidden',
            minHeight: { xs: 'auto', md: 600 }
          }}>
            <VerificationStepper />
            <Box sx={{ flex: 1, p: { xs: 3, md: 4 } }}>
              <PersonalInfoStep
                fields={config.verification_steps?.user_data_fields || {
                  firstname: true,
                  middlename: true,
                  lastname: true,
                  email: true,
                  dateOfBirth: false,
                  address: false
                }}
                buttonColor={buttonColor}
                onNext={nextStep}
                onBack={prevStep}
                showNavigation={true}
                verificationData={verificationData}
                setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
              />
            </Box>
          </Paper>
        </Box>
        
        {/* Powered by AutoVerify */}
        <PoweredByAutoVerify />
        
        {/* Custom Alert Snackbar */}
        <Snackbar
          open={alertState.open}
          autoHideDuration={6000}
          onClose={handleCloseAlert}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleCloseAlert}
            severity={alertState.severity}
            sx={{
              width: '100%',
              borderRadius: 2,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
              '& .MuiAlert-icon': {
                fontSize: '1.5rem'
              },
              '& .MuiAlert-message': {
                fontSize: '1rem',
                fontWeight: 500
              }
            }}
          >
            {alertState.message}
          </Alert>
        </Snackbar>
      </Box>
    );
  }

  // Documents Step
  if (currentStep === 'documents' && config) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        p: { xs: 2, md: 4 }
      }}>
        <Box sx={{ maxWidth: { xs: '100%', md: 1200 }, mx: 'auto', pt: { xs: 2, md: 4 } }}>
          <Paper elevation={24} sx={{ 
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            borderRadius: 3,
            overflow: 'hidden',
            minHeight: { xs: 'auto', md: 600 }
          }}>
            <VerificationStepper />
            <Box sx={{ flex: 1, p: { xs: 3, md: 4 } }}>
              <DocumentStep
                fields={config.verification_steps?.government_data_fields || {
                  bvn: true,
                  nin: true,
                  passport: false,
                  driversLicense: false
                }}
                buttonColor={buttonColor}
                onNext={nextStep}
                onBack={prevStep}
                showNavigation={true}
                verificationData={verificationData}
                setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
                config={config}
                getStorageKey={getStorageKey}
              />
            </Box>
          </Paper>
        </Box>
        
        {/* Powered by AutoVerify */}
        <PoweredByAutoVerify />
        
        {/* Custom Alert Snackbar */}
        <Snackbar
          open={alertState.open}
          autoHideDuration={6000}
          onClose={handleCloseAlert}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleCloseAlert}
            severity={alertState.severity}
            sx={{
              width: '100%',
              borderRadius: 2,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
              '& .MuiAlert-icon': {
                fontSize: '1.5rem'
              },
              '& .MuiAlert-message': {
                fontSize: '1rem',
                fontWeight: 500
              }
            }}
          >
            {alertState.message}
          </Alert>
        </Snackbar>
      </Box>
    );
  }

  // Verification Fields Step
  if (currentStep === 'verification_fields' && config) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        p: { xs: 2, md: 4 }
      }}>
        <Box sx={{ maxWidth: { xs: '100%', md: 1200 }, mx: 'auto', pt: { xs: 2, md: 4 } }}>
          <Paper elevation={24} sx={{ 
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            borderRadius: 3,
            overflow: 'hidden',
            minHeight: { xs: 'auto', md: 600 }
          }}>
            <VerificationStepper />
            <Box sx={{ flex: 1, p: { xs: 3, md: 4 } }}>
              <VerificationFieldsStep
                fields={config.verification_steps?.verification_fields || {} as VerificationFields}
                buttonColor={buttonColor}
                onNext={nextStep}
                onBack={prevStep}
                showNavigation={true}
                verificationData={verificationData}
                setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
              />
            </Box>
          </Paper>
        </Box>
        
        {/* Powered by AutoVerify */}
        <PoweredByAutoVerify />
        
        {/* Custom Alert Snackbar */}
        <Snackbar
          open={alertState.open}
          autoHideDuration={6000}
          onClose={handleCloseAlert}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleCloseAlert}
            severity={alertState.severity}
            sx={{
              width: '100%',
              borderRadius: 2,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
              '& .MuiAlert-icon': {
                fontSize: '1.5rem'
              },
              '& .MuiAlert-message': {
                fontSize: '1rem',
                fontWeight: 500
              }
            }}
          >
            {alertState.message}
          </Alert>
        </Snackbar>
      </Box>
    );
  }

  // Liveness Step
  if (currentStep === 'liveness' && config) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        p: { xs: 2, md: 4 }
      }}>
        <Box sx={{ maxWidth: { xs: '100%', md: 1200 }, mx: 'auto', pt: { xs: 2, md: 4 } }}>
        <Paper elevation={24} sx={{ 
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
          borderRadius: 3, 
            overflow: 'hidden',
            minHeight: { xs: 'auto', md: 600 }
          }}>
            <VerificationStepper />
            <Box sx={{ flex: 1, p: { xs: 3, md: 4 } }}>
              <LivenessStep
                fields={config.verification_steps?.verification_fields || {} as VerificationFields}
                buttonColor={buttonColor}
                onNext={nextStep}
                onBack={prevStep}
                showNavigation={true}
                setVerificationData={setVerificationData as React.Dispatch<React.SetStateAction<any>>}
              />
            </Box>
        </Paper>
        </Box>
        
        {/* Powered by AutoVerify */}
        <PoweredByAutoVerify />
        
        {/* Custom Alert Snackbar */}
        <Snackbar
          open={alertState.open}
          autoHideDuration={6000}
          onClose={handleCloseAlert}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleCloseAlert}
            severity={alertState.severity}
            sx={{
              width: '100%',
              borderRadius: 2,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
              '& .MuiAlert-icon': {
                fontSize: '1.5rem'
              },
              '& .MuiAlert-message': {
                fontSize: '1rem',
                fontWeight: 500
              }
            }}
          >
            {alertState.message}
          </Alert>
        </Snackbar>
      </Box>
    );
  }

  return (
    <>
      {renderStep()}
      
      {/* Custom Alert Snackbar */}
      <Snackbar
        open={alertState.open}
        autoHideDuration={6000}
        onClose={handleCloseAlert}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseAlert}
          severity={alertState.severity}
          sx={{
            width: '100%',
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
            '& .MuiAlert-icon': {
              fontSize: '1.5rem'
            },
            '& .MuiAlert-message': {
              fontSize: '1rem',
              fontWeight: 500
            }
          }}
        >
          {alertState.message}
        </Alert>
      </Snackbar>
    </>
  );
} 