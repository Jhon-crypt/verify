
'use client';

import {
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  CircularProgress,
  Paper,
  Chip
} from '@mui/material';
import {
  Description as DocumentIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon
} from '@mui/icons-material';
import { useState, useRef, useEffect } from 'react';

import { FileUpload } from './FileUpload';
import { LivenessCheck, StaticFaceMatch } from './LivenessCheck';

interface UserDataFields {
  firstname: boolean;
  middlename: boolean;
  lastname: boolean;
  email: boolean;
  dateOfBirth: boolean;
  address: boolean;
}

interface GovernmentDataFields {
  bvn: boolean;
  nin: boolean;
  passport: boolean;
  driversLicense: boolean;
}

interface VerificationFields {
  email: boolean;
  phone: boolean;
  livenessGesture: boolean;
  staticFaceMatch: boolean;
  utilityBills: boolean;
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
  bvnData?: {
    bvn: string;
    first_name: string;
    last_name: string;
    middle_name?: string;
    full_name: string;
    gender: string;
    date_of_birth: string;
    phone_number: string;
    phone_number_alt?: string;
  };
  verificationFields: VerificationFields;
}

interface VerificationConfig {
  id: string;
  organization_id: string;
  verification_steps: {
    user_data_fields?: UserDataFields;
    government_data_fields?: GovernmentDataFields;
    verification_fields?: VerificationFields;
  };
}

interface VerificationStepProps {
  fields: UserDataFields | GovernmentDataFields | VerificationFields;
  buttonColor?: string;
  onNext?: () => void;
  onBack?: () => void;
  showNavigation?: boolean;
  isPreview?: boolean;
  verificationData?: VerificationData;
  setVerificationData?: React.Dispatch<React.SetStateAction<VerificationData>>;
  config?: VerificationConfig;
  getStorageKey?: (key: string) => string;
}

type UploadProgressStep = 'idle' | 'uploading' | 'error';

interface VerificationStepsProps {
  currentField: string;
  isPreview?: boolean;
  verificationData?: VerificationData;
  setVerificationData?: (data: VerificationData | ((prev: VerificationData) => VerificationData)) => void;
  onNext?: () => void;
  onBack?: () => void;
  showNavigation?: boolean;
  buttonColor?: string;
}

interface AnalysisResults {
  nin_number?: string;
  full_name?: string;
  date_of_birth?: string;
  gender?: string;
  state_of_origin?: string;
  place_of_birth?: string;
  passport_number?: string;
  document_number?: string;
  nationality?: string;
  issue_date?: string;
  expiry_date?: string;
  place_of_birth_passport?: string;
  birth_date?: string;
  sex?: string;
  name?: string;
  given_names?: string;
  issuing_country?: string;
  confidence: number;
}

interface StaticFaceMatchStepProps {
  buttonColor?: string;
  onNext?: () => void;
  onBack?: () => void;
  showNavigation?: boolean;
  setVerificationData?: React.Dispatch<React.SetStateAction<VerificationData>>;
  fields?: VerificationFields;
}

interface CompleteStepProps {
  buttonColor?: string;
  onNext?: () => void;
  onBack?: () => void;
  showNavigation?: boolean;
  verificationData?: VerificationData;
  fields?: VerificationFields;
}

// Personal Information Component
export const PersonalInfoStep = ({
  fields,
  buttonColor = '#6366F1',
  onNext,
  onBack,
  showNavigation = false,
  isPreview = false,
  setVerificationData,
  verificationData
}: VerificationStepProps & { fields: UserDataFields }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleNext = async () => {
    if (!onNext) return;
    try {
      setIsLoading(true);
      await onNext();
    } catch (error) {
      console.error('Error submitting personal info:', error);
      throw error; // Re-throw the error so parent component can handle it
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
          Personal Information
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Please provide your personal details for verification
        </Typography>
      </Box>
      
      {fields.firstname && (
        <TextField
          label="First Name"
          placeholder="Enter your first name"
          fullWidth
          disabled={isPreview}
          value={verificationData?.personalInfo?.firstName || ''}
          onChange={!isPreview ? (e) => setVerificationData?.((prev: VerificationData) => ({
            ...prev,
            personalInfo: { ...prev.personalInfo, firstName: e.target.value }
          })) : undefined}
          InputLabelProps={{ 
            shrink: true,
            sx: {
              backgroundColor: 'background.paper',
              px: 0.5,
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              height: '48px',
              '&:hover fieldset': {
                borderColor: buttonColor,
              },
              '&.Mui-focused fieldset': {
                borderColor: buttonColor,
              },
            },
            '& .MuiInputLabel-root': {
              fontSize: '1rem',
              transform: 'translate(14px, -9px) scale(0.75)',
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '1rem',
              pt: 1,
            },
          }}
        />
      )}
      
      {fields.middlename && (
        <TextField
          label="Middle Name"
          placeholder="Enter your middle name"
          fullWidth
          disabled={isPreview}
          value={verificationData?.personalInfo?.middleName || ''}
          onChange={!isPreview ? (e) => setVerificationData?.((prev: VerificationData) => ({
            ...prev,
            personalInfo: { ...prev.personalInfo, middleName: e.target.value }
          })) : undefined}
          InputLabelProps={{ 
            shrink: true,
            sx: {
              backgroundColor: 'background.paper',
              px: 0.5,
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              height: '48px',
              '&:hover fieldset': {
                borderColor: buttonColor,
              },
              '&.Mui-focused fieldset': {
                borderColor: buttonColor,
              },
            },
            '& .MuiInputLabel-root': {
              fontSize: '1rem',
              transform: 'translate(14px, -9px) scale(0.75)',
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '1rem',
              pt: 1,
            },
          }}
        />
      )}
      
      {fields.lastname && (
        <TextField
          label="Last Name"
          placeholder="Enter your last name"
          fullWidth
          disabled={isPreview}
          value={verificationData?.personalInfo?.lastName || ''}
          onChange={!isPreview ? (e) => setVerificationData?.((prev: VerificationData) => ({
            ...prev,
            personalInfo: { ...prev.personalInfo, lastName: e.target.value }
          })) : undefined}
          InputLabelProps={{ 
            shrink: true,
            sx: {
              backgroundColor: 'background.paper',
              px: 0.5,
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              height: '48px',
              '&:hover fieldset': {
                borderColor: buttonColor,
              },
              '&.Mui-focused fieldset': {
                borderColor: buttonColor,
              },
            },
            '& .MuiInputLabel-root': {
              fontSize: '1rem',
              transform: 'translate(14px, -9px) scale(0.75)',
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '1rem',
              pt: 1,
            },
          }}
        />
      )}
      
      {fields.email && (
        <TextField
          label="Email"
          placeholder="Enter your email address"
          type="email"
          fullWidth
          disabled={isPreview}
          value={verificationData?.personalInfo?.email || ''}
          onChange={!isPreview ? (e) => setVerificationData?.((prev: VerificationData) => ({
            ...prev,
            personalInfo: { ...prev.personalInfo, email: e.target.value }
          })) : undefined}
          InputLabelProps={{ 
            shrink: true,
            sx: {
              backgroundColor: 'background.paper',
              px: 0.5,
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              height: '48px',
              '&:hover fieldset': {
                borderColor: buttonColor,
              },
              '&.Mui-focused fieldset': {
                borderColor: buttonColor,
              },
            },
            '& .MuiInputLabel-root': {
              fontSize: '1rem',
              transform: 'translate(14px, -9px) scale(0.75)',
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '1rem',
              pt: 1,
            },
          }}
        />
      )}
      
      {fields.dateOfBirth && (
        <TextField
          label="Date of Birth"
          type="date"
          fullWidth
          disabled={isPreview}
          value={verificationData?.personalInfo?.dateOfBirth || ''}
          onChange={!isPreview ? (e) => setVerificationData?.((prev: VerificationData) => ({
            ...prev,
            personalInfo: { ...prev.personalInfo, dateOfBirth: e.target.value }
          })) : undefined}
          InputLabelProps={{ 
            shrink: true,
            sx: {
              backgroundColor: 'background.paper',
              px: 0.5,
            }
          }}
          inputProps={{
            max: new Date().toISOString().split('T')[0], // Prevent future dates
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              height: '48px',
              '&:hover fieldset': {
                borderColor: buttonColor,
              },
              '&.Mui-focused fieldset': {
                borderColor: buttonColor,
              },
            },
            '& .MuiInputLabel-root': {
              fontSize: '1rem',
              transform: 'translate(14px, -9px) scale(0.75)',
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '1rem',
              pt: 1,
              // Mobile-specific fixes
              '&::-webkit-calendar-picker-indicator': {
                cursor: 'pointer',
                fontSize: '1.2rem',
                opacity: 0.7,
              },
            },
            // Mobile viewport fixes
            '@media (max-width: 768px)': {
              '& .MuiOutlinedInput-input': {
                WebkitAppearance: 'none',
                MozAppearance: 'textfield',
                '&::-webkit-calendar-picker-indicator': {
                  background: 'transparent',
                  bottom: 0,
                  color: 'transparent',
                  cursor: 'pointer',
                  height: 'auto',
                  left: 0,
                  position: 'absolute',
                  right: 0,
                  top: 0,
                  width: 'auto',
                },
              },
            },
          }}
        />
      )}
      
      {fields.address && (
        <TextField
          label="Address"
          placeholder="Enter your address"
          fullWidth
          multiline
          rows={3}
          disabled={isPreview}
          value={verificationData?.personalInfo?.address || ''}
          onChange={!isPreview ? (e) => setVerificationData?.((prev: VerificationData) => ({
            ...prev,
            personalInfo: { ...prev.personalInfo, address: e.target.value }
          })) : undefined}
          InputLabelProps={{ 
            shrink: true,
            sx: {
              backgroundColor: 'background.paper',
              px: 0.5,
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              '&:hover fieldset': {
                borderColor: buttonColor,
              },
              '&.Mui-focused fieldset': {
                borderColor: buttonColor,
              },
            },
            '& .MuiInputLabel-root': {
              fontSize: '1rem',
              transform: 'translate(14px, -9px) scale(0.75)',
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '1rem',
              pt: 1,
            },
          }}
        />
      )}

      {showNavigation && (
        <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
          {onBack && (
            <Button
              variant="outlined"
              onClick={onBack}
              disabled={isLoading}
              sx={{ flex: 1 }}
            >
              Back
            </Button>
          )}
          {onNext && (
            <Button
              variant="contained"
              onClick={handleNext}
              disabled={isLoading}
              sx={{ 
                flex: 1,
                bgcolor: buttonColor,
                '&:hover': { bgcolor: buttonColor, filter: 'brightness(0.9)' }
              }}
            >
              {isLoading ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={20} sx={{ color: 'white' }} />
                  <span>Processing...</span>
                </Box>
              ) : (
                'Continue'
              )}
            </Button>
          )}
        </Box>
      )}
    </Stack>
  );
};

// Document Verification Component
export const DocumentStep = ({
  fields,
  buttonColor = '#6366F1',
  onNext,
  onBack,
  showNavigation = false,
  isPreview = false,
  setVerificationData,
  verificationData,
  config,
  getStorageKey
}: VerificationStepProps & { 
  fields: GovernmentDataFields; 
  setVerificationData?: (data: VerificationData | ((prev: VerificationData) => VerificationData)) => void;
  verificationData?: VerificationData;
  config?: VerificationConfig;
  getStorageKey?: (key: string) => string;
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, File | null>>({});
  const [imagePreview, setImagePreview] = useState<Record<string, string | null>>(() => {
    const previews: Record<string, string | null> = {};
    if (verificationData?.documents) {
      if (verificationData.documents.nin && typeof verificationData.documents.nin === 'object' && 'document_file' in verificationData.documents.nin) {
        previews.nin = verificationData.documents.nin.document_file;
      }
      if (verificationData.documents.passport && typeof verificationData.documents.passport === 'object' && 'document_file' in verificationData.documents.passport) {
        previews.passport = verificationData.documents.passport.document_file;
      }
      if (verificationData.documents.driversLicense && typeof verificationData.documents.driversLicense === 'object' && 'document_file' in verificationData.documents.driversLicense) {
        previews.driversLicense = verificationData.documents.driversLicense.document_file;
      }
    }
    return previews;
  });
  const [bvnValue, setBvnValue] = useState<string>(verificationData?.documents?.bvn as string || '');
  const [currentFieldIndex, setCurrentFieldIndex] = useState(0);
  const [bvnVerificationData, setBvnVerificationData] = useState<{
    status: 'idle' | 'verifying' | 'verified' | 'error';
    data?: {
      bvn: string;
      first_name: string;
      last_name: string;
      middle_name?: string;
      full_name: string;
      gender: string;
      date_of_birth: string;
      phone_number: string;
      phone_number_alt?: string;
    };
    error?: string;
  }>({
    status: verificationData?.bvnData ? 'verified' : 'idle',
    data: verificationData?.bvnData
  });
  const [documentDetails, setDocumentDetails] = useState(() => {
    if (verificationData?.documents?.nin && typeof verificationData.documents.nin === 'object' && 'extracted_data' in verificationData.documents.nin) {
      return {
        nin_number: verificationData.documents.nin.document_number || '',
        date_of_birth: verificationData.documents.nin.extracted_data.date_of_birth || '',
        gender: verificationData.documents.nin.extracted_data.gender || '',
        full_name: verificationData.documents.nin.extracted_data.full_name || ''
      };
    }
    return {
      nin_number: '',
      date_of_birth: '',
      gender: '',
      full_name: ''
    };
  });
  const [passportDetails, setPassportDetails] = useState(() => {
    if (verificationData?.documents?.passport && typeof verificationData.documents.passport === 'object' && 'extracted_data' in verificationData.documents.passport) {
      return {
        passport_number: verificationData.documents.passport.document_number || '',
        date_of_birth: verificationData.documents.passport.extracted_data.date_of_birth || '',
        gender: verificationData.documents.passport.extracted_data.gender || '',
        full_name: verificationData.documents.passport.extracted_data.full_name || ''
      };
    }
    return {
      passport_number: '',
      date_of_birth: '',
      gender: '',
      full_name: ''
    };
  });
  const [analysisResults, setAnalysisResults] = useState<AnalysisResults | null>(null);

  const [uploadProgress, setUploadProgress] = useState<{
    step: 'idle' | 'uploading' | 'error';
    message: string;
    progress: number;
  }>({
    step: 'idle',
    message: '',
    progress: 0
  });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Get all valid active fields (only BVN, NIN, and Passport)
  const validFields = ['bvn', 'nin', 'passport', 'driversLicense'];
  const activeFields = Object.entries(fields)
    .filter(([field, isActive]) => validFields.includes(field) && isActive);
  const currentField = activeFields[currentFieldIndex]?.[0];

  // Update image previews and document details when verificationData changes
  useEffect(() => {
    if (verificationData?.documents) {
      const previews: Record<string, string | null> = {};
      
      if (verificationData.documents.nin && typeof verificationData.documents.nin === 'object' && 'document_file' in verificationData.documents.nin) {
        previews.nin = verificationData.documents.nin.document_file;
      }
      if (verificationData.documents.passport && typeof verificationData.documents.passport === 'object' && 'document_file' in verificationData.documents.passport) {
        previews.passport = verificationData.documents.passport.document_file;
      }
      if (verificationData.documents.driversLicense && typeof verificationData.documents.driversLicense === 'object' && 'document_file' in verificationData.documents.driversLicense) {
        previews.driversLicense = verificationData.documents.driversLicense.document_file;
      }
      
      setImagePreview(previews);

      // Update NIN details if available
      if (verificationData.documents.nin && typeof verificationData.documents.nin === 'object' && 'extracted_data' in verificationData.documents.nin) {
        setDocumentDetails({
          nin_number: verificationData.documents.nin.document_number || '',
          date_of_birth: verificationData.documents.nin.extracted_data.date_of_birth || '',
          gender: verificationData.documents.nin.extracted_data.gender || '',
          full_name: verificationData.documents.nin.extracted_data.full_name || ''
        });
      }

      // Update passport details if available
      if (verificationData.documents.passport && typeof verificationData.documents.passport === 'object' && 'extracted_data' in verificationData.documents.passport) {
        setPassportDetails({
          passport_number: verificationData.documents.passport.document_number || '',
          date_of_birth: verificationData.documents.passport.extracted_data.date_of_birth || '',
          gender: verificationData.documents.passport.extracted_data.gender || '',
          full_name: verificationData.documents.passport.extracted_data.full_name || ''
        });
      }
    }
  }, [verificationData, currentField]);

  // Monitor passport details changes
  useEffect(() => {
    console.log('passportDetails state changed:', passportDetails);
  }, [passportDetails]);

  const isLastField = currentFieldIndex === activeFields.length - 1;
  const isFirstField = currentFieldIndex === 0;

  const handleReplaceImage = () => {
    fileInputRef.current?.click();
    // Reset states when replacing image
    setUploadProgress({ step: 'idle', message: '', progress: 0 });
    setUploadError(null);
    setUploadSuccess(false);
    setAnalysisResults(null);

    
    // Clear the uploaded files and image preview
    setUploadedFiles(prev => ({ ...prev, [currentField]: null }));
    setImagePreview(prev => ({ ...prev, [currentField]: null }));
    
    // Reset form data based on current field
    if (currentField === 'nin') {
      setDocumentDetails({
        nin_number: '',
        date_of_birth: '',
        gender: '',
        full_name: ''
      });
    } else if (currentField === 'passport') {
      setPassportDetails({
        passport_number: '',
        date_of_birth: '',
        gender: '',
        full_name: ''
      });
    }
  };

  const handleBvnChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setBvnValue(value);
    // Reset verification state when BVN changes
    setBvnVerificationData({
      status: 'idle'
    });
    // Update verification data for BVN
    if (setVerificationData) {
      setVerificationData((prev: VerificationData) => ({
        ...prev,
        documents: { ...prev.documents, bvn: value }
      }));
    }
  };

  const handleBvnVerification = async () => {
    if (!bvnValue || bvnValue.length !== 11) return;

    setBvnVerificationData({
      status: 'verifying'
    });

    try {
      // Generate proper UUID for customer ID
      const customerId = crypto.randomUUID();

      // Get session ID from URL and storage
      const pathParts = window.location.pathname.split('/');
      const verificationId = pathParts[pathParts.indexOf('verify') + 1];
      const sessionId = localStorage.getItem(`verification_${verificationId}_sessionId`);

      if (!sessionId) {
        setBvnVerificationData({
          status: 'error',
          error: 'Session not found. Please try again.'
        });
        return;
      }

      const response = await fetch('/api/verify/bvn', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bvn: bvnValue,
          customerId: customerId,
          sessionId: sessionId
        }),
      });

      const result = await response.json();

      if (!result.success) {
        setBvnVerificationData({
          status: 'error',
          error: result.message || 'BVN verification failed'
        });
        return;
      }

      // Successful verification
      setBvnVerificationData({
        status: 'verified',
        data: result.data.bvn_data
      });

      // Update verification data with BVN results
      if (setVerificationData) {
        setVerificationData((prev: VerificationData) => ({
          ...prev,
          documents: { ...prev.documents, bvn: bvnValue },
          bvnData: result.data.bvn_data
        }));
      }

    } catch (error) {
      console.error('BVN verification error:', error);
      setBvnVerificationData({
        status: 'error',
        error: 'Network error. Please try again.'
      });
    }
  };

  const handleNextField = () => {
    if (isLastField) {
      // All fields completed, proceed to next verification step
      onNext?.();
    } else {
      // Move to next field
      setCurrentFieldIndex(prev => prev + 1);
    }
  };

  const handlePrevField = () => {
    if (isFirstField) {
      // Go back to previous verification step
      onBack?.();
    } else {
      // Move to previous field
      setCurrentFieldIndex(prev => prev - 1);
    }
  };

  const getFieldLabel = (field: string) => {
    switch (field) {
      case 'bvn': return 'BVN';
      case 'nin': return 'NIN';
      case 'passport': return 'Passport';
      case 'driversLicense': return 'Driver\'s License';
      default: return '';
    }
  };

  const getFieldDescription = (field: string) => {
    switch (field) {
      case 'bvn': return 'Please provide your 11-digit Bank Verification Number';
      case 'nin': return 'Please provide a clear image of your National Identity Number (NIN) slip';
      case 'passport': return 'Please provide a clear image of your International Passport data page';
      case 'driversLicense': return 'Please provide a clear image of your Driver\'s License';
      default: return '';
    }
  };

  const canProceed = () => {
    if (currentField === 'bvn') {
      return bvnValue.length === 11 && bvnVerificationData.status === 'verified';
    } else {
      return uploadSuccess;
    }
  };

  const handleFileUpload = (file: File) => {
    if (!currentField) return;

    // Create preview URL
    const reader = new FileReader();
    reader.onload = () => {
      const imageData = reader.result as string;
      setImagePreview(prev => ({
        ...prev,
        [currentField]: imageData
      }));

      // Update verification data with the file and preview
      if (setVerificationData) {
        setVerificationData((prev: VerificationData) => ({
          ...prev,
          documents: {
            ...prev.documents,
            [currentField]: {
              document_file: imageData,
              document_number: '',
              extracted_data: {
                date_of_birth: '',
                gender: '',
                full_name: ''
              }
            }
          }
        }));
      }
    };
    reader.readAsDataURL(file);

    // Update local state
    setUploadedFiles(prev => ({
      ...prev,
      [currentField]: file
    }));

    // Start upload progress
    setUploadProgress({
      step: 'uploading',
      message: 'Uploading document...',
      progress: 0
    });
  };

  const handleNext = () => {
    if (!verificationData || !setVerificationData) {
      onNext?.();
      return;
    }

    // If we have uploadSuccess, just move to the next step
    if (uploadSuccess) {
      onNext?.();
      return;
    }

    // Get session ID from URL and storage
    const pathParts = window.location.pathname.split('/');
    const verificationId = pathParts[pathParts.indexOf('verify') + 1];
    const sessionId = localStorage.getItem(`verification_${verificationId}_sessionId`);

    if (!sessionId) {
      console.error('Session ID not found in storage');
      return;
    }

    // Update verification data with current field data
    const updatedDocuments = {
      ...(verificationData.documents || {}),
      [currentField]: {
        document_file: imagePreview[currentField] || '',
        document_number: '',
        extracted_data: {
          date_of_birth: '',
          gender: '',
          full_name: ''
        }
      }
    };

    // If it's NIN and we have document details, store them in the verification data
    if (currentField === 'nin' && documentDetails.nin_number) {
      // Store NIN details with proper formatting for API
      const updatedData: VerificationData = {
        ...verificationData,
        documents: {
          ...updatedDocuments,
          nin: {
            document_file: imagePreview[currentField] || '',
            document_number: documentDetails.nin_number,
            extracted_data: {
              date_of_birth: documentDetails.date_of_birth,
              gender: documentDetails.gender,
              full_name: documentDetails.full_name
            }
          }
        },
        ninDetails: {
          document_number: documentDetails.nin_number,
          date_of_birth: documentDetails.date_of_birth,
          gender: documentDetails.gender,
          full_name: documentDetails.full_name
        }
      };
      setVerificationData(updatedData);
    } else if (currentField === 'passport' && passportDetails.passport_number) {
      // Store passport details with proper formatting for API
      const updatedData: VerificationData = {
        ...verificationData,
        documents: {
          ...updatedDocuments,
          passport: {
            document_file: imagePreview[currentField] || '',
            document_number: passportDetails.passport_number,
            extracted_data: {
              date_of_birth: passportDetails.date_of_birth,
              gender: passportDetails.gender,
              full_name: passportDetails.full_name,
              expiry_date: analysisResults?.expiry_date || '',
              issuing_country: analysisResults?.issuing_country || 'NGA'
            }
          }
        },
        passportDetails: {
          passport_number: passportDetails.passport_number,
          date_of_birth: passportDetails.date_of_birth,
          gender: passportDetails.gender,
          full_name: passportDetails.full_name
        }
      };
      setVerificationData(updatedData);
    } else {
      // For other document types, just store the basic info
      setVerificationData({
        ...verificationData,
        documents: updatedDocuments
      });
    }

    onNext?.();
  };

  const handleSkip = () => {
    if (!currentField) return;

    // Mark current document as skipped
    if (setVerificationData) {
      setVerificationData((prev: VerificationData) => ({
        ...prev,
        documents: { ...prev.documents, [currentField]: 'skipped' }
      }));
    }

    // Reset states for current field
    setUploadProgress({ step: 'idle', message: '', progress: 0 });
    setUploadError(null);
    setUploadSuccess(false);
    setAnalysisResults(null);
    
    if (currentField === 'nin') {
      setDocumentDetails({
        nin_number: '',
        date_of_birth: '',
        gender: '',
        full_name: ''
      });
    } else if (currentField === 'passport') {
      setPassportDetails({
        passport_number: '',
        date_of_birth: '',
        gender: '',
        full_name: ''
      });
    } else if (currentField === 'bvn') {
      setBvnValue('');
      setBvnVerificationData({ status: 'idle' });
    }

    // Move to next field or complete if last field
    handleNextField();
  };

  // Get session ID from URL and storage
  const pathParts = window.location.pathname.split('/');
  const verificationId = pathParts[pathParts.indexOf('verify') + 1];
  const sessionId = localStorage.getItem(`verification_${verificationId}_sessionId`);

  // Only check for session ID if we're not in preview mode
  if (!isPreview && !sessionId) {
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
          onClick={onBack}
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

  if (!currentField) {
    return null;
  }

  // Render BVN input field
  if (currentField === 'bvn') {
    return (
      <Stack spacing={3}>
        <Box>
          <Typography variant="h5" sx={{ mb: 1, textAlign: 'center', fontWeight: 600 }}>
            Document Verification
          </Typography>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
            Enter your {getFieldLabel(currentField)}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {getFieldDescription(currentField)}
          </Typography>
        </Box>

        <TextField
          label="BVN"
          placeholder="Enter BVN"
          fullWidth
          value={bvnValue}
          onChange={handleBvnChange}
          disabled={isPreview || bvnVerificationData.status === 'verifying'}
          inputProps={{
            maxLength: 11,
            pattern: '[0-9]*'
          }}
          sx={{
            mb: 2,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              height: '48px',
              '&:hover fieldset': {
                borderColor: buttonColor,
              },
              '&.Mui-focused fieldset': {
                borderColor: buttonColor,
              },
            },
            '& .MuiInputLabel-root': {
              fontSize: '1rem',
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '1rem',
            },
          }}
        />

        {/* BVN Verification Button */}
        {bvnValue.length === 11 && bvnVerificationData.status === 'idle' && (
          <Button
            fullWidth
            variant="contained"
            onClick={handleBvnVerification}
            disabled={isPreview}
            sx={{
              bgcolor: buttonColor,
              color: 'white',
              py: 1.5,
              mb: 2,
              '&:hover': {
                bgcolor: '#4F46E5',
              }
            }}
          >
            Verify BVN
          </Button>
        )}

        {/* Verification Status */}
        {bvnVerificationData.status === 'verifying' && (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 2,
            p: 2,
            bgcolor: 'rgba(99, 102, 241, 0.1)',
            borderRadius: 2,
            mb: 2
          }}>
            <CircularProgress size={20} sx={{ color: buttonColor }} />
            <Typography variant="body2" sx={{ color: buttonColor, fontWeight: 500 }}>
              Verifying BVN with bank records...
            </Typography>
          </Box>
        )}

        {/* Verification Success */}
        {bvnVerificationData.status === 'verified' && bvnVerificationData.data && (
          <Box sx={{ 
            p: 2,
            bgcolor: 'rgba(34, 197, 94, 0.1)',
            borderRadius: 2,
            border: '1px solid rgba(34, 197, 94, 0.2)',
            mb: 2
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <CheckCircleIcon sx={{ color: '#22C55E', fontSize: 20 }} />
              <Typography variant="body2" sx={{ color: '#166534', fontWeight: 600 }}>
                BVN Verified Successfully!
              </Typography>
            </Box>
            
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#6B7280', fontWeight: 500 }}>
                  Full Name
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {bvnVerificationData.data.full_name}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: '#6B7280', fontWeight: 500 }}>
                  Gender
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {bvnVerificationData.data.gender}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: '#6B7280', fontWeight: 500 }}>
                  Date of Birth
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {new Date(bvnVerificationData.data.date_of_birth).toLocaleDateString()}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: '#6B7280', fontWeight: 500 }}>
                  Phone Number
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {bvnVerificationData.data.phone_number}
                </Typography>
              </Box>
            </Box>
          </Box>
        )}

        {/* Verification Error */}
        {bvnVerificationData.status === 'error' && (
          <Box sx={{ 
            p: 2,
            bgcolor: 'rgba(239, 68, 68, 0.1)',
            borderRadius: 2,
            border: '1px solid rgba(239, 68, 68, 0.2)',
            mb: 2
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <ErrorIcon sx={{ color: '#EF4444', fontSize: 20 }} />
              <Typography variant="body2" sx={{ color: '#DC2626', fontWeight: 600 }}>
                BVN Verification Failed
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: '#7F1D1D' }}>
              {bvnVerificationData.error}
            </Typography>
            {bvnValue.length === 11 && (
              <Button
                variant="text"
                onClick={handleBvnVerification}
                sx={{ 
                  mt: 1, 
                  color: '#EF4444',
                  '&:hover': {
                    bgcolor: 'rgba(239, 68, 68, 0.1)'
                  }
                }}
              >
                Try Again
              </Button>
            )}
          </Box>
        )}

        {/* Progress indicator */}
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <Typography variant="body2" color="text.secondary">
            {currentFieldIndex + 1} of {activeFields.length}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {activeFields.map((_, index) => (
              <Box
                key={index}
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: index === currentFieldIndex ? buttonColor : '#E5E7EB',
                  transition: 'all 0.2s ease'
                }}
              />
            ))}
          </Box>
        </Box>

        {showNavigation && (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              onClick={handlePrevField}
              disabled={uploadProgress.step === 'uploading'}
              sx={{ flex: 1 }}
            >
              Back
            </Button>
            <Button
              variant="outlined"
              onClick={handleSkip}
              sx={{ 
                flex: 1,
                color: 'text.secondary',
                borderColor: 'text.secondary',
                '&:hover': {
                  borderColor: 'text.primary',
                  color: 'text.primary',
                }
              }}
            >
              Skip {getFieldLabel(currentField || '')}
            </Button>
            <Button
              variant="contained"
              onClick={handleNextField}
              disabled={!canProceed() || uploadProgress.step === 'uploading'}
              sx={{ 
                flex: 1,
                bgcolor: buttonColor,
                '&:hover': { bgcolor: buttonColor, filter: 'brightness(0.9)' },
                '&.Mui-disabled': {
                  bgcolor: 'rgba(99, 102, 241, 0.12)',
                  color: 'rgba(99, 102, 241, 0.5)',
                }
              }}
            >
              {uploadProgress.step === 'uploading'
                ? 'Processing...' 
                : isLastField ? 'Continue' : 'Next'
              }
            </Button>
          </Box>
        )}
      </Stack>
    );
  }

  // Render file upload for NIN and Passport
  const currentUpload = uploadedFiles[currentField];
  const currentPreview = imagePreview[currentField];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ mb: 1, textAlign: 'center', fontWeight: 600 }}>
          Document Verification
        </Typography>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
          Upload your {getFieldLabel(currentField)}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {getFieldDescription(currentField)}
        </Typography>
      </Box>

      {!currentUpload ? (
          <FileUpload
            documentType={currentField as 'nin' | 'passport' | 'driversLicense'}
            sessionId={sessionId || ''}
            email={verificationData?.personalInfo?.email || ''}
            isPreview={isPreview}
            onUploadSuccess={(result) => {
              setUploadSuccess(true);
              setUploadProgress({
                step: 'idle',
                message: '',
                progress: 100
              });
              console.log(`${currentField} upload successful:`, result);
            }}
            onUploadError={(error) => {
              setUploadError(error);
              setUploadProgress({
                step: 'error',
                message: error,
                progress: 0
              });
              console.error(`${currentField} upload error:`, error);
            }}
            onFileSelected={handleFileUpload}
          />
      ) : (
        <Box sx={{ position: 'relative' }}>
          {currentPreview && (
            <Box
              component="img"
              src={currentPreview}
              alt={`${currentField} preview`}
              sx={{
                width: '100%',
                height: 300,
                objectFit: 'contain',
                borderRadius: 2,
                bgcolor: 'background.paper'
              }}
            />
          )}
          {!isPreview && (
            <Box
              onClick={() => {
                setUploadedFiles(prev => ({ ...prev, [currentField]: null }));
                setImagePreview(prev => ({ ...prev, [currentField]: null }));
                setUploadSuccess(false);
                setUploadError(null);
                setUploadProgress({
                  step: 'idle',
                  message: '',
                  progress: 0
                });
              }}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'error.main',
                color: 'white',
                borderRadius: '50%',
                cursor: 'pointer',
                '&:hover': {
                  bgcolor: 'error.dark'
                }
              }}
            >
              ×
            </Box>
          )}
        </Box>
      )}

      {uploadError && (
        <Typography color="error" variant="caption" sx={{ mt: 1, display: 'block' }}>
          {uploadError}
        </Typography>
      )}

      {/* Progress indicator */}
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <Typography variant="body2" color="text.secondary">
          {currentFieldIndex + 1} of {activeFields.length}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {activeFields.map((_, index) => (
            <Box
              key={index}
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: index === currentFieldIndex ? buttonColor : '#E5E7EB',
                transition: 'all 0.2s ease'
              }}
            />
          ))}
        </Box>
      </Box>

      {showNavigation && (
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            onClick={handlePrevField}
            disabled={uploadProgress.step === 'uploading'}
            sx={{ flex: 1 }}
          >
            Back
          </Button>
          <Button
            variant="outlined"
            onClick={handleSkip}
            sx={{ 
              flex: 1,
              color: 'text.secondary',
              borderColor: 'text.secondary',
              '&:hover': {
                borderColor: 'text.primary',
                color: 'text.primary',
              }
            }}
          >
            Skip {getFieldLabel(currentField || '')}
          </Button>
          <Button
            variant="contained"
            onClick={handleNextField}
            disabled={!canProceed() || uploadProgress.step === 'uploading'}
            sx={{ 
              flex: 1,
              bgcolor: buttonColor,
              '&:hover': { bgcolor: buttonColor, filter: 'brightness(0.9)' },
              '&.Mui-disabled': {
                bgcolor: 'rgba(99, 102, 241, 0.12)',
                color: 'rgba(99, 102, 241, 0.5)',
              }
            }}
          >
            {uploadProgress.step === 'uploading'
              ? 'Processing...' 
              : isLastField ? 'Continue' : 'Next'
            }
          </Button>
        </Box>
      )}
    </Stack>
  );
};

// Face Verification Component with Advanced Liveness Detection
export const LivenessStep = ({
  buttonColor = '#6366F1',
  onNext,
  showNavigation = false,
  setVerificationData
}: VerificationStepProps & { fields: VerificationFields }) => {
  const [isUploading, setIsUploading] = useState(false);

  const handleComplete = async (images: Record<string, string>) => {
    try {
      setIsUploading(true);

      // Update verification data with liveness check completion and images
      if (setVerificationData) {
        setVerificationData(prev => ({
          ...prev,
          liveness: {
            ...prev.liveness,
            cameraEnabled: true,
            capturedImage: 'completed',
            images: images // Store all captured images
          }
        }));
      }

      // Wait for a short delay to ensure the state is updated
      await new Promise(resolve => setTimeout(resolve, 500));

      // Call onNext to move to complete step
      if (onNext) {
        onNext();
      }
    } catch (error) {
      console.error('Error completing liveness check:', error);
      throw error; // Re-throw the error so parent component can handle it
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <LivenessCheck
        onComplete={handleComplete}
      />
      {isUploading && (
        <Box sx={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          bgcolor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <Box sx={{
            bgcolor: 'white',
            p: 3,
            borderRadius: 2,
            textAlign: 'center'
          }}>
            <CircularProgress size={40} sx={{ color: buttonColor }} />
            <Typography sx={{ mt: 2 }}>
              Moving to final review...
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
};

// Complete and Review Component
export const CompleteStep = ({
  buttonColor = '#6366F1',
  onNext,
  onBack,
  showNavigation = false,
  verificationData,
  fields = {} as VerificationFields
}: CompleteStepProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      // Call onNext to complete the verification
      if (onNext) {
        await onNext();
      }
    } catch (error) {
      console.error('Error submitting verification:', error);
      throw error; // Re-throw the error so parent component can handle it
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Stack spacing={4}>
      <Box>
        <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
          Review Your Verification
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Please review your submitted information before completing the verification.
        </Typography>
      </Box>

      {/* Personal Information Section */}
      <Box>
        <Typography variant="h6" sx={{ mb: 2, color: buttonColor, fontWeight: 600 }}>
          Personal Information
        </Typography>
        <Stack spacing={2}>
          {verificationData?.personalInfo && Object.entries(verificationData.personalInfo).map(([key, value]) => (
            value && (
              <Box key={key} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="subtitle2" sx={{ minWidth: 120, color: 'text.secondary' }}>
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:
                </Typography>
                <Typography variant="body1">
                  {value}
                </Typography>
              </Box>
            )
          ))}
        </Stack>
      </Box>

      {/* Documents Section */}
      {verificationData?.documents && Object.keys(verificationData.documents).length > 0 && (
        <Box>
          <Typography variant="h6" sx={{ mb: 2, color: buttonColor, fontWeight: 600 }}>
            Submitted Documents
          </Typography>
          <Stack spacing={2}>
            {Object.entries(verificationData.documents).map(([key, value]) => (
              value && (
                <Box key={key} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <DocumentIcon sx={{ color: buttonColor }} />
                  <Typography variant="body1">
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </Typography>
                  <CheckCircleIcon sx={{ color: 'success.main' }} />
                </Box>
              )
            ))}
          </Stack>
        </Box>
      )}

      {/* Face Verification Section */}
      {verificationData?.liveness?.images && (
        <Box>
          <Typography variant="h6" sx={{ mb: 2, color: buttonColor, fontWeight: 600 }}>
            Face Verification
          </Typography>
          <Box sx={{ 
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 3,
            mb: 2
          }}>
            {Object.entries(verificationData.liveness.images).map(([pose, imageUrl]) => (
              <Box key={pose} sx={{ textAlign: 'center' }}>
                <Box sx={{
                  width: '200px',
                  height: '200px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: `4px solid ${buttonColor}`,
                  mb: 1,
                  mx: 'auto'
                }}>
                  <img 
                    src={imageUrl} 
                    alt={`${pose} pose`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                </Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
                  {pose.charAt(0).toUpperCase() + pose.slice(1)} View
                </Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircleIcon sx={{ color: 'success.main' }} />
            <Typography variant="body1">
              Face verification completed successfully
            </Typography>
          </Box>
        </Box>
      )}

      {/* Submit Button */}
      <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
        {showNavigation && (
          <Button
            variant="outlined"
            onClick={onBack}
            disabled={isSubmitting}
            sx={{ flex: 1 }}
          >
            Back
          </Button>
        )}
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={isSubmitting}
          sx={{ 
            flex: 1,
            bgcolor: buttonColor,
            '&:hover': { bgcolor: buttonColor, filter: 'brightness(0.9)' },
            '&.Mui-disabled': {
              bgcolor: 'rgba(99, 102, 241, 0.12)',
              color: 'rgba(99, 102, 241, 0.5)',
            }
          }}
        >
          {isSubmitting ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CircularProgress size={20} sx={{ color: 'white' }} />
              <span>Submitting...</span>
            </Box>
          ) : (
            'Complete Verification'
          )}
        </Button>
      </Box>

      {/* Loading Overlay */}
      {isSubmitting && (
        <Box sx={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          bgcolor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <Box sx={{
            bgcolor: 'white',
            p: 3,
            borderRadius: 2,
            textAlign: 'center'
          }}>
            <CircularProgress size={40} sx={{ color: buttonColor }} />
            <Typography sx={{ mt: 2 }}>
              Completing your verification...
            </Typography>
          </Box>
        </Box>
      )}
    </Stack>
  );
};

// Utility Bills Upload Component
const UtilityBillsUpload = ({
  sessionId,
  email,
  isPreview = false,
  buttonColor = '#6366F1',
  onUploadSuccess,
  isUploaded = false
}: {
  sessionId: string;
  email: string;
  isPreview?: boolean;
  buttonColor?: string;
  onUploadSuccess: (result: { document?: { file_url?: string } }) => void;
  isUploaded?: boolean;
}) => {
  const [uploadState, setUploadState] = useState<{
    status: 'idle' | 'uploading' | 'success' | 'error';
    progress: number;
    error?: string;
    preview?: string;
  }>({
    status: isUploaded ? 'success' : 'idle',
    progress: isUploaded ? 100 : 0
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    if (!file) return;

    // Create preview
    const reader = new FileReader();
    reader.onload = () => {
      setUploadState(prev => ({
        ...prev,
        preview: reader.result as string
      }));
    };
    reader.readAsDataURL(file);

    // Start upload
    setUploadState({
      status: 'uploading',
      progress: 0,
      preview: undefined
    });

    try {
      // Get organization ID from localStorage
      const organizationId = localStorage.getItem('organizationId');
      if (!organizationId) {
        throw new Error('Organization ID not found');
      }

      // Create FormData
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', 'utilityBills');
      formData.append('email', email);
      formData.append('organizationId', organizationId);
      formData.append('sessionId', sessionId);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadState(prev => ({
          ...prev,
          progress: Math.min(prev.progress + 10, 90)
        }));
      }, 100);

      // Upload file
      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }

      const result = await response.json();
      
      setUploadState({
        status: 'success',
        progress: 100,
        preview: reader.result as string
      });

      onUploadSuccess(result);
    } catch (error) {
      setUploadState({
        status: 'error',
        progress: 0,
        error: error instanceof Error ? error.message : 'Upload failed'
      });
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleRetry = () => {
    setUploadState({
      status: 'idle',
      progress: 0
    });
    fileInputRef.current?.click();
  };

  const handleReplace = () => {
    setUploadState({
      status: 'idle',
      progress: 0
    });
    fileInputRef.current?.click();
  };

  if (uploadState.status === 'success') {
    return (
      <Stack spacing={2}>
        {uploadState.preview && (
          <Box
            component="img"
            src={uploadState.preview}
            alt="Utility bill preview"
            sx={{
              width: '100%',
              height: 200,
              objectFit: 'contain',
              borderRadius: 2,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'success.main'
            }}
          />
        )}
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 2,
          p: 2,
          bgcolor: 'rgba(76, 175, 80, 0.1)',
          borderRadius: 2
        }}>
          <CheckCircleIcon sx={{ color: 'success.main' }} />
          <Typography variant="body2" sx={{ color: 'success.main', fontWeight: 500, flex: 1 }}>
            Utility bill uploaded successfully
          </Typography>
        </Box>
        {!isPreview && (
          <Button
            variant="outlined"
            onClick={handleReplace}
            sx={{
              borderColor: buttonColor,
              color: buttonColor,
              '&:hover': {
                borderColor: '#4F46E5',
                bgcolor: 'rgba(99, 102, 241, 0.1)'
              }
            }}
          >
            Replace File
          </Button>
        )}
      </Stack>
    );
  }

  if (uploadState.status === 'uploading') {
    return (
      <Box sx={{ 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        gap: 2,
        p: 3,
        border: '2px solid',
        borderColor: buttonColor,
        borderRadius: 2,
        bgcolor: 'rgba(99, 102, 241, 0.05)'
      }}>
        <CircularProgress size={40} sx={{ color: buttonColor }} />
        <Typography variant="body2" sx={{ color: buttonColor, fontWeight: 500 }}>
          Uploading utility bill... {uploadState.progress}%
        </Typography>
        <Box sx={{ width: '100%', bgcolor: 'rgba(99, 102, 241, 0.1)', borderRadius: 1, height: 4 }}>
          <Box
            sx={{
              width: `${uploadState.progress}%`,
              height: '100%',
              bgcolor: buttonColor,
              borderRadius: 1,
              transition: 'width 0.3s ease'
            }}
          />
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/pjpeg,image/webp,image/bmp,image/tiff,image/tif,image/gif,image/heic,image/heif"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
      
      <Box
        onClick={() => !isPreview && fileInputRef.current?.click()}
        onDrop={!isPreview ? handleDrop : undefined}
        onDragOver={!isPreview ? handleDragOver : undefined}
        sx={{
          height: 200,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2px dashed',
          borderColor: uploadState.status === 'error' ? 'error.main' : 'divider',
          borderRadius: 2,
          bgcolor: uploadState.status === 'error' ? 'rgba(244, 67, 54, 0.05)' : 'background.paper',
          cursor: isPreview ? 'default' : 'pointer',
          transition: 'all 0.2s ease',
          '&:hover': !isPreview ? {
            borderColor: uploadState.status === 'error' ? 'error.main' : buttonColor,
            bgcolor: uploadState.status === 'error' ? 'rgba(244, 67, 54, 0.1)' : 'rgba(99, 102, 241, 0.04)'
          } : {}
        }}
      >
        <Typography variant="subtitle1" color={uploadState.status === 'error' ? 'error' : 'text.secondary'} sx={{ mb: 1 }}>
          {uploadState.status === 'error' ? 'Upload failed - Click to try again' : 'Click to upload or drag and drop'}
        </Typography>
        <Typography variant="body2" color={uploadState.status === 'error' ? 'error' : 'text.secondary'}>
          {uploadState.error || 'Supported formats: JPG, PNG'}
        </Typography>
        {uploadState.status === 'error' && (
          <Button
            variant="outlined"
            onClick={handleRetry}
            sx={{
              mt: 2,
              borderColor: 'error.main',
              color: 'error.main',
              '&:hover': {
                borderColor: 'error.dark',
                bgcolor: 'rgba(244, 67, 54, 0.1)'
              }
            }}
          >
            Try Again
          </Button>
        )}
      </Box>
    </Box>
  );
};

export const VerificationFieldsStep = ({
  fields,
  buttonColor = '#6366F1',
  onNext,
  onBack,
  showNavigation = false,
  isPreview = false,
  setVerificationData,
  verificationData,
  sessionId
}: VerificationStepProps & { fields: VerificationFields; sessionId?: string | null }) => {
  // Get sessionId from localStorage if not provided as prop
  const getSessionId = () => {
    if (sessionId) return sessionId;
    
    // Try to get from localStorage using the same pattern as verify page
    if (typeof window !== 'undefined') {
      const pathParts = window.location.pathname.split('/');
      const verificationId = pathParts[pathParts.indexOf('verify') + 1];
      if (verificationId) {
        return localStorage.getItem(`verification_${verificationId}_sessionId`);
      }
    }
    return null;
  };

  const effectiveSessionId = getSessionId();
  const [emailValue, setEmailValue] = useState(verificationData?.personalInfo?.email || '');
  const [phoneValue, setPhoneValue] = useState(verificationData?.personalInfo?.phone || '');
  const [emailOtpValue, setEmailOtpValue] = useState('');
  const [phoneOtpValue, setPhoneOtpValue] = useState('');
  const [emailVerificationState, setEmailVerificationState] = useState<{
    status: 'idle' | 'verifying' | 'verified' | 'error' | 'otp_sent';
    error?: string;
  }>({ 
    status: verificationData?.verificationFields?.email ? 'verified' : 'idle'
  });
  const [emailResendCooldown, setEmailResendCooldown] = useState(0);
  const [phoneVerificationState, setPhoneVerificationState] = useState<{
    status: 'idle' | 'verifying' | 'verified' | 'error' | 'otp_sent';
    error?: string;
  }>({ 
    status: verificationData?.verificationFields?.phone ? 'verified' : 'idle'
  });
  const [faceVerificationState, setFaceVerificationState] = useState<{
    status: 'idle' | 'verifying' | 'verified' | 'error';
    error?: string;
  }>({ 
    status: verificationData?.verificationFields?.staticFaceMatch ? 'verified' : 'idle'
  });
  const [showFaceMatch, setShowFaceMatch] = useState(false);

  // Update verification states when verificationData changes (e.g., when switching steps)
  useEffect(() => {
    if (verificationData?.verificationFields?.email && emailVerificationState.status !== 'verified') {
      setEmailVerificationState({ status: 'verified' });
    }
    if (verificationData?.verificationFields?.phone && phoneVerificationState.status !== 'verified') {
      setPhoneVerificationState({ status: 'verified' });
    }
    if (verificationData?.verificationFields?.staticFaceMatch && faceVerificationState.status !== 'verified') {
      setFaceVerificationState({ status: 'verified' });
    }
    if (verificationData?.personalInfo?.email && emailValue !== verificationData.personalInfo.email) {
      setEmailValue(verificationData.personalInfo.email);
    }
    if (verificationData?.personalInfo?.phone && phoneValue !== verificationData.personalInfo.phone) {
      setPhoneValue(verificationData.personalInfo.phone);
    }
  }, [verificationData, emailVerificationState.status, phoneVerificationState.status, faceVerificationState.status, emailValue, phoneValue]);

  const handleEmailVerification = async (isResend: boolean = false) => {
    if (!emailValue || !emailValue.includes('@')) return;
    if (isResend && emailResendCooldown > 0) return;

    setEmailVerificationState({
      status: 'verifying'
    });

    try {
      const response = await fetch('/api/verify/email-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailValue,
          sessionId: effectiveSessionId
        }),
      });

      const result = await response.json();

      if (result.success) {
      setEmailVerificationState({
        status: 'otp_sent'
      });

        // Start resend cooldown (60 seconds)
        if (isResend) {
          setEmailResendCooldown(60);
          const timer = setInterval(() => {
            setEmailResendCooldown((prev) => {
              if (prev <= 1) {
                clearInterval(timer);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        }
      } else {
        setEmailVerificationState({
          status: 'error',
          error: result.error || 'Failed to send OTP'
        });
      }
    } catch (error) {
      setEmailVerificationState({
        status: 'error',
        error: 'Failed to send OTP'
      });
    }
  };

  const handleEmailResend = () => {
    if (emailResendCooldown > 0) return;
    handleEmailVerification(true);
  };

  const handleEmailOtpVerification = async () => {
    if (!emailOtpValue || emailOtpValue.length !== 6) return;

    setEmailVerificationState({
      status: 'verifying'
    });

    try {
      const response = await fetch('/api/verify/email-otp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailValue,
          otp: emailOtpValue,
          sessionId: effectiveSessionId
        }),
      });

      const result = await response.json();

      if (result.success) {
      setEmailVerificationState({
        status: 'verified'
      });

      if (setVerificationData) {
        setVerificationData((prev: VerificationData) => ({
          ...prev,
          verificationFields: {
            ...prev.verificationFields,
            email: true
          },
          personalInfo: {
            ...prev.personalInfo,
            email: emailValue
          }
        }));
        }
      } else {
        setEmailVerificationState({
          status: 'error',
          error: result.error || 'Invalid OTP'
        });
      }
    } catch (error) {
      setEmailVerificationState({
        status: 'error',
        error: 'Invalid OTP'
      });
    }
  };

  const handlePhoneVerification = async () => {
    if (!phoneValue || phoneValue.length < 10) return;

    setPhoneVerificationState({
      status: 'verifying'
    });

    try {
      // Simulate sending OTP
      await new Promise(resolve => setTimeout(resolve, 1000));

      setPhoneVerificationState({
        status: 'otp_sent'
      });
    } catch (error) {
      setPhoneVerificationState({
        status: 'error',
        error: 'Failed to send OTP'
      });
    }
  };

  const handlePhoneOtpVerification = async () => {
    if (!phoneOtpValue || phoneOtpValue.length !== 6) return;

    setPhoneVerificationState({
      status: 'verifying'
    });

    try {
      // Simulate OTP verification
      await new Promise(resolve => setTimeout(resolve, 1000));

      setPhoneVerificationState({
        status: 'verified'
      });

      if (setVerificationData) {
        setVerificationData((prev: VerificationData) => ({
          ...prev,
          verificationFields: {
            ...prev.verificationFields,
            phone: true
          },
          personalInfo: {
            ...prev.personalInfo,
            phone: phoneValue
          }
        }));
      }
    } catch (error) {
      setPhoneVerificationState({
        status: 'error',
        error: 'Invalid OTP'
      });
    }
  };

  const handleFaceVerificationComplete = (imageData: string) => {
    setFaceVerificationState({
      status: 'verified'
    });

    if (setVerificationData) {
      setVerificationData((prev: VerificationData) => ({
        ...prev,
        verificationFields: {
          ...prev.verificationFields,
          staticFaceMatch: true
        },
        liveness: {
          ...prev.liveness,
          capturedImage: imageData
        }
      }));
    }
  };

  const handleSkip = () => {
    if (!setVerificationData || !onNext) return;

    // Update verification data to mark fields as skipped
    setVerificationData((prev: VerificationData) => ({
      ...prev,
      verificationFields: {
        ...prev.verificationFields,
        email: fields.email ? false : prev.verificationFields.email,
        phone: fields.phone ? false : prev.verificationFields.phone,
        staticFaceMatch: fields.staticFaceMatch ? false : prev.verificationFields.staticFaceMatch,
        utilityBills: fields.utilityBills ? false : prev.verificationFields.utilityBills
      }
    }));
    
    // Move to liveness check step
    onNext();
  };

  // Check if all required verifications are complete
  const isVerificationComplete = () => {
    const requiredVerifications = {
      email: fields.email && emailVerificationState.status === 'verified',
      phone: fields.phone && phoneVerificationState.status === 'verified',
      staticFaceMatch: fields.staticFaceMatch && faceVerificationState.status === 'verified',
      utilityBills: fields.utilityBills && verificationData?.verificationFields?.utilityBills === true
    } as const;

    return Object.entries(requiredVerifications)
      .filter(([key]) => fields[key as keyof VerificationFields])
      .every(([, isComplete]) => isComplete);
  };

  // Handle next step
  const handleNext = () => {
    if (isVerificationComplete() && onNext) {
      onNext();
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ mb: 1, textAlign: 'center', fontWeight: 600 }}>
          Verification
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3, textAlign: 'center' }}>
          Please complete the following verification steps
        </Typography>
      </Box>

      {fields.email && (
        <Paper sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 2 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 1 }}>
              Email Verification
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Enter and verify your email address
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
            <TextField
              label="Email Address"
              placeholder="Enter your email address"
              fullWidth
              value={emailValue}
              onChange={(e) => setEmailValue(e.target.value)}
                disabled={emailVerificationState.status === 'verified' || emailVerificationState.status === 'otp_sent' || isPreview}
              error={emailVerificationState.status === 'error'}
              helperText={emailVerificationState.error}
              InputLabelProps={{ 
                shrink: true,
                sx: {
                  backgroundColor: 'white',
                  px: 0.5,
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'background.paper',
                  height: '48px',
                  '&:hover fieldset': {
                    borderColor: buttonColor,
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: buttonColor,
                  },
                },
                '& .MuiInputLabel-root': {
                  fontSize: '1rem',
                  transform: 'translate(14px, -9px) scale(0.75)',
                },
                '& .MuiOutlinedInput-input': {
                  fontSize: '1rem',
                },
              }}
            />
            {emailVerificationState.status === 'verified' ? (
              <Chip
                icon={<CheckCircleIcon />}
                label="Verified"
                color="success"
                variant="outlined"
                sx={{ minWidth: '100px' }}
              />
            ) : (
              <Button
                variant="contained"
                onClick={() => handleEmailVerification(false)}
                  disabled={!emailValue || !emailValue.includes('@') || isPreview || emailVerificationState.status === 'verifying' || emailVerificationState.status === 'otp_sent'}
                sx={{
                  bgcolor: buttonColor,
                  '&:hover': { bgcolor: '#4F46E5' },
                  minWidth: '100px',
                  height: '48px'
                }}
              >
                {emailVerificationState.status === 'verifying' ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                    'Send OTP'
                )}
              </Button>
              )}
            </Box>

            {emailVerificationState.status === 'otp_sent' && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
              <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
                <TextField
                  label="Email OTP"
                  placeholder="Enter 6-digit OTP"
                  fullWidth
                  value={emailOtpValue}
                  onChange={(e) => setEmailOtpValue(e.target.value)}
                  InputLabelProps={{ 
                    shrink: true,
                    sx: {
                      backgroundColor: 'white',
                      px: 0.5,
                    }
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'background.paper',
                      height: '48px',
                      '&:hover fieldset': {
                        borderColor: buttonColor,
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: buttonColor,
                      },
                    },
                    '& .MuiInputLabel-root': {
                      fontSize: '1rem',
                      transform: 'translate(14px, -9px) scale(0.75)',
                    },
                    '& .MuiOutlinedInput-input': {
                      fontSize: '1rem',
                    },
                  }}
                />
                <Button
                  variant="contained"
                  onClick={handleEmailOtpVerification}
                  disabled={!emailOtpValue || emailOtpValue.length !== 6}
                  sx={{
                    bgcolor: buttonColor,
                    '&:hover': { bgcolor: '#4F46E5' },
                    minWidth: '100px',
                    height: '48px'
                  }}
                >
                  Verify OTP
                </Button>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Didn't receive the code?
                  </Typography>
                  {emailResendCooldown > 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      Resend in {emailResendCooldown}s
                    </Typography>
                  ) : (
                    <Button
                      variant="text"
                      onClick={handleEmailResend}
                      disabled={emailResendCooldown > 0}
                      sx={{
                        color: buttonColor,
                        textTransform: 'none',
                        minWidth: 'auto',
                        p: 0,
                        '&:hover': {
                          backgroundColor: 'transparent',
                          textDecoration: 'underline'
                        }
                      }}
                    >
                      Resend OTP
                    </Button>
                  )}
                </Box>
              </Box>
            )}
          </Box>
        </Paper>
      )}

      {fields.phone && (
        <Paper sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 2 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 1 }}>
              Phone Verification
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Enter and verify your phone number
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
            <TextField
              label="Phone Number"
              placeholder="Enter your phone number"
              fullWidth
              value={phoneValue}
              onChange={(e) => setPhoneValue(e.target.value)}
                disabled={phoneVerificationState.status === 'verified' || phoneVerificationState.status === 'otp_sent' || isPreview}
              error={phoneVerificationState.status === 'error'}
              helperText={phoneVerificationState.error}
              InputLabelProps={{ 
                shrink: true,
                sx: {
                  backgroundColor: 'white',
                  px: 0.5,
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'background.paper',
                  height: '48px',
                  '&:hover fieldset': {
                    borderColor: buttonColor,
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: buttonColor,
                  },
                },
                '& .MuiInputLabel-root': {
                  fontSize: '1rem',
                  transform: 'translate(14px, -9px) scale(0.75)',
                },
                '& .MuiOutlinedInput-input': {
                  fontSize: '1rem',
                },
              }}
            />
            {phoneVerificationState.status === 'verified' ? (
              <Chip
                icon={<CheckCircleIcon />}
                label="Verified"
                color="success"
                variant="outlined"
                sx={{ minWidth: '100px' }}
              />
            ) : (
              <Button
                variant="contained"
                onClick={handlePhoneVerification}
                  disabled={!phoneValue || phoneValue.length < 10 || isPreview || phoneVerificationState.status === 'verifying' || phoneVerificationState.status === 'otp_sent'}
                sx={{
                  bgcolor: buttonColor,
                  '&:hover': { bgcolor: '#4F46E5' },
                  minWidth: '100px',
                  height: '48px'
                }}
              >
                {phoneVerificationState.status === 'verifying' ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                    'Send OTP'
                )}
              </Button>
              )}
            </Box>

            {phoneVerificationState.status === 'otp_sent' && (
              <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
                <TextField
                  label="Phone OTP"
                  placeholder="Enter 6-digit OTP"
                  fullWidth
                  value={phoneOtpValue}
                  onChange={(e) => setPhoneOtpValue(e.target.value)}
                  InputLabelProps={{ 
                    shrink: true,
                    sx: {
                      backgroundColor: 'white',
                      px: 0.5,
                    }
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'background.paper',
                      height: '48px',
                      '&:hover fieldset': {
                        borderColor: buttonColor,
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: buttonColor,
                      },
                    },
                    '& .MuiInputLabel-root': {
                      fontSize: '1rem',
                      transform: 'translate(14px, -9px) scale(0.75)',
                    },
                    '& .MuiOutlinedInput-input': {
                      fontSize: '1rem',
                    },
                  }}
                />
                <Button
                  variant="contained"
                  onClick={handlePhoneOtpVerification}
                  disabled={!phoneOtpValue || phoneOtpValue.length !== 6}
                  sx={{
                    bgcolor: buttonColor,
                    '&:hover': { bgcolor: '#4F46E5' },
                    minWidth: '100px',
                    height: '48px'
                  }}
                >
                  Verify OTP
                </Button>
              </Box>
            )}
          </Box>
        </Paper>
      )}

      {fields.staticFaceMatch && (
        <Paper sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 2 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 1 }}>
              Face Verification
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Take a selfie for face verification
            </Typography>
          </Box>
          
          {showFaceMatch ? (
            <StaticFaceMatch onComplete={handleFaceVerificationComplete} />
          ) : (
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
              <Box sx={{ flex: 1 }}>
                {faceVerificationState.status === 'error' && (
                  <Typography color="error" variant="caption">
                    {faceVerificationState.error}
                  </Typography>
                )}
              </Box>
              {faceVerificationState.status === 'verified' ? (
                <Chip
                  icon={<CheckCircleIcon />}
                  label="Verified"
                  color="success"
                  variant="outlined"
                  sx={{ minWidth: '100px' }}
                />
              ) : (
                <Button
                  variant="contained"
                  onClick={() => setShowFaceMatch(true)}
                  sx={{
                    bgcolor: buttonColor,
                    '&:hover': { bgcolor: '#4F46E5' },
                    minWidth: '100px',
                    height: '48px'
                  }}
                >
                  Start
                </Button>
              )}
            </Box>
          )}
        </Paper>
      )}

      {fields.utilityBills && (
        <Paper sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 2 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 1 }}>
              Utility Bills
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Upload utility bills for address verification
            </Typography>
          </Box>
          
          <UtilityBillsUpload
            sessionId={effectiveSessionId || ''}
            email={verificationData?.personalInfo?.email || ''}
            isPreview={isPreview}
            buttonColor={buttonColor}
            onUploadSuccess={(result) => {
              if (setVerificationData) {
                setVerificationData((prev: VerificationData) => ({
                  ...prev,
                  documents: {
                    ...prev.documents,
                    utilityBills: result.document?.file_url || 'uploaded'
                  },
                  verificationFields: {
                    ...prev.verificationFields,
                    utilityBills: true
                  }
                }));
              }
            }}
            isUploaded={verificationData?.verificationFields?.utilityBills === true}
          />
        </Paper>
      )}

      {showNavigation && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3, gap: 2 }}>
            <Button
              variant="outlined"
              onClick={onBack}
              sx={{
                borderColor: buttonColor,
                color: buttonColor,
                '&:hover': {
                  borderColor: '#4F46E5',
                  bgcolor: 'rgba(79, 70, 229, 0.1)'
                }
              }}
            >
              Back
            </Button>
          <Box sx={{ display: 'flex', gap: 2 }}>
            {fields.livenessGesture && (
              <Button
                variant="outlined"
                onClick={handleSkip}
                sx={{
                  borderColor: 'text.secondary',
                  color: 'text.secondary',
                  '&:hover': {
                    borderColor: 'text.primary',
                    color: 'text.primary',
                  }
                }}
              >
                Skip to Liveness Check
              </Button>
            )}
          <Button
            variant="contained"
            onClick={onNext}
            disabled={
              (fields.email && emailVerificationState.status !== 'verified') ||
                (fields.phone && phoneVerificationState.status !== 'verified') ||
                (fields.staticFaceMatch && faceVerificationState.status !== 'verified') ||
                (fields.utilityBills && verificationData?.verificationFields?.utilityBills !== true)
            }
            sx={{
              bgcolor: buttonColor,
              '&:hover': { bgcolor: '#4F46E5' }
            }}
          >
            Next
          </Button>
          </Box>
        </Box>
      )}
    </Stack>
  );
};

export const StaticFaceMatchStep = ({
  buttonColor = '#6366F1',
  onNext,
  onBack,
  showNavigation = false,
  setVerificationData,
  fields = {} as VerificationFields
}: StaticFaceMatchStepProps) => {
  const [showFaceMatch, setShowFaceMatch] = useState(false);
  const [faceVerificationState, setFaceVerificationState] = useState<{
    status: 'idle' | 'verifying' | 'verified' | 'error';
    error?: string;
  }>({ status: 'idle' });

  const handleFaceVerificationComplete = (imageData: string) => {
    setFaceVerificationState({
      status: 'verified'
    });

    if (setVerificationData) {
      setVerificationData((prev: VerificationData) => ({
        ...prev,
        verificationFields: {
          ...prev.verificationFields,
          staticFaceMatch: true
        },
        liveness: {
          ...prev.liveness,
          capturedImage: imageData
        }
      }));
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ mb: 1, textAlign: 'center', fontWeight: 600 }}>
          Static Face Match
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3, textAlign: 'center' }}>
          Take a photo for face verification
        </Typography>
      </Box>

      <Paper sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 2 }}>
        {showFaceMatch ? (
          <StaticFaceMatch onComplete={handleFaceVerificationComplete} />
        ) : (
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ flex: 1 }}>
              {faceVerificationState.status === 'error' && (
                <Typography color="error" variant="caption">
                  {faceVerificationState.error}
                </Typography>
              )}
            </Box>
            {faceVerificationState.status === 'verified' ? (
              <Chip
                icon={<CheckCircleIcon />}
                label="Verified"
                color="success"
                variant="outlined"
                sx={{ minWidth: '100px' }}
              />
            ) : (
              <Button
                variant="contained"
                onClick={() => setShowFaceMatch(true)}
                sx={{
                  bgcolor: buttonColor,
                  '&:hover': { bgcolor: '#4F46E5' },
                  minWidth: '100px',
                  height: '48px'
                }}
              >
                Start
              </Button>
            )}
          </Box>
        )}
      </Paper>

      {showNavigation && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
          <Button
            variant="outlined"
            onClick={onBack}
            sx={{
              borderColor: buttonColor,
              color: buttonColor,
              '&:hover': {
                borderColor: '#4F46E5',
                bgcolor: 'rgba(79, 70, 229, 0.1)'
              }
            }}
          >
            Back
          </Button>
          <Button
            variant="contained"
            onClick={onNext}
            disabled={faceVerificationState.status !== 'verified'}
            sx={{
              bgcolor: buttonColor,
              '&:hover': { bgcolor: '#4F46E5' }
            }}
          >
            Next
          </Button>
        </Box>
      )}
    </Stack>
  );
};

export function VerificationSteps({
  currentField,
  isPreview = false,
  verificationData,
  setVerificationData,
  onNext,
  onBack,
  showNavigation = false,
  buttonColor = '#6366F1'
}: VerificationStepsProps) {
  const [config, setConfig] = useState<VerificationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 5;
  const retryDelay = 2000; // 2 seconds

  const loadConfig = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get verification ID from URL
      const pathParts = window.location.pathname.split('/');
      const verificationId = pathParts[pathParts.indexOf('verify') + 1];

      if (!verificationId) {
        throw new Error('Verification ID not found in URL');
      }

      // First check if auth is ready by making a test request
      const authResponse = await fetch('/api/auth/debug-user');
      if (!authResponse.ok) {
        // If auth is not ready and we haven't exceeded max retries, retry after delay
        if (retryCount < maxRetries) {
          setRetryCount(prev => prev + 1);
          setTimeout(loadConfig, retryDelay);
          return;
        }
        throw new Error('Authentication failed');
      }

      // Get configuration from API
      const configResponse = await fetch(`/api/verify/${verificationId}`);
      if (!configResponse.ok) {
        throw new Error('Failed to fetch configuration');
      }

      const configData = await configResponse.json();
      if (!configData?.id || !configData?.organization_id) {
        throw new Error('Invalid configuration format');
      }

      // Store in localStorage for future use
      localStorage.setItem(`verification_${verificationId}_config`, JSON.stringify(configData));
      
      setConfig(configData);
      setLoading(false);
      setRetryCount(0); // Reset retry count on success
    } catch (err) {
      console.error('Config loading error:', err);
      if (retryCount < maxRetries) {
        // Retry after delay
        setRetryCount(prev => prev + 1);
        setTimeout(loadConfig, retryDelay);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load configuration');
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const getStorageKey = (suffix: string) => `verification_${config?.id}_${suffix}`;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, py: 4 }}>
        <CircularProgress size={24} sx={{ color: buttonColor }} />
        <Typography variant="body2" color="text.secondary">
          {retryCount > 0 
            ? `Loading verification configuration (attempt ${retryCount}/${maxRetries})...`
            : 'Loading verification configuration...'}
        </Typography>
      </Box>
    );
  }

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
            loadConfig();
          }}
          sx={{
            bgcolor: buttonColor,
            '&:hover': { bgcolor: '#4F46E5' }
          }}
        >
          Try Again
        </Button>
      </Box>
    );
  }

  const renderStep = () => {
    if (!config) return null;

  switch (currentField) {
      case 'personal_info':
      return (
        <PersonalInfoStep
            fields={config.verification_steps.user_data_fields || {
              firstname: false,
            middlename: false,
              lastname: false,
              email: false,
              dateOfBirth: false,
              address: false
          }}
          buttonColor={buttonColor}
          onNext={onNext}
          onBack={onBack}
          showNavigation={showNavigation}
          isPreview={isPreview}
          verificationData={verificationData}
          setVerificationData={setVerificationData}
        />
      );
    case 'documents':
      return (
        <DocumentStep
            fields={config.verification_steps.government_data_fields || {
              bvn: false,
              nin: false,
              passport: false,
              driversLicense: false
          }}
          buttonColor={buttonColor}
          onNext={onNext}
          onBack={onBack}
          showNavigation={showNavigation}
          isPreview={isPreview}
          verificationData={verificationData}
          setVerificationData={setVerificationData}
          config={config}
          getStorageKey={getStorageKey}
        />
      );
      case 'verification':
        return (
          <VerificationFieldsStep
            fields={config.verification_steps.verification_fields || {
              email: false,
              phone: false,
              livenessGesture: false,
              staticFaceMatch: false,
              utilityBills: false
            }}
            buttonColor={buttonColor}
            onNext={onNext}
            onBack={onBack}
            showNavigation={showNavigation}
            isPreview={isPreview}
            verificationData={verificationData}
            setVerificationData={setVerificationData}
          />
        );
      case 'static_face_match':
        return (
          <StaticFaceMatchStep
            buttonColor={buttonColor}
            onNext={onNext}
            onBack={onBack}
            showNavigation={showNavigation}
            setVerificationData={setVerificationData}
            fields={config.verification_steps.verification_fields || {
              email: false,
              phone: false,
              livenessGesture: false,
              staticFaceMatch: false,
              utilityBills: false
            }}
          />
        );
    case 'liveness':
      return (
        <LivenessStep
            fields={{
              email: false,
              phone: false,
            livenessGesture: true,
              staticFaceMatch: false,
              utilityBills: false
          }}
          buttonColor={buttonColor}
          onNext={onNext}
          showNavigation={showNavigation}
          setVerificationData={setVerificationData}
        />
      );
    case 'complete':
      return (
        <CompleteStep
          buttonColor={buttonColor}
          onNext={onNext}
          onBack={onBack}
          showNavigation={showNavigation}
          verificationData={verificationData}
          fields={config.verification_steps.verification_fields || {
            email: false,
            phone: false,
            livenessGesture: false,
            staticFaceMatch: false,
            utilityBills: false
          }}
        />
      );
    default:
      return null;
  }
  };

  return renderStep();
} 