'use client';

import {
  Box,
  Typography,
  Button,
  IconButton,
  Stack,
  FormControlLabel,
  Paper,
  Checkbox,
  Collapse,
  TextField,
  Popover,
  Alert,
  CircularProgress,
  Snackbar,
  Stepper,
  Step,
  StepLabel
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import * as faceapi from 'face-api.js';
import { ChromePicker, ColorResult } from 'react-color';
import { FaceLandmarks68 } from 'face-api.js';
import { useSearchParams } from 'next/navigation';
import { useApiClient } from '@/hooks/useApiClient';
import { useAuth } from '@/lib/auth';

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
  [key: string]: boolean;
}

interface VerificationFields {
  email: boolean;
  phone: boolean;
  livenessGesture: boolean;
  staticFaceMatch: boolean;
  utilityBills: boolean;
}

interface UploadedFile {
  file: File;
  preview: string;
}

interface BvnVerificationState {
  step: 'input' | 'verify';
  bvnNumber: string;
  verificationCode: string[];
}

interface VerificationState {
  currentStep: number;
  emailStep: 'input' | 'verify';
  phoneStep: 'input' | 'verify';
  email: string;
  phone: string;
  emailCode: string[];
  phoneCode: string[];
  livenessStep: LivenessState['step'];
}

interface LivenessState {
  step: 'center' | 'left' | 'right' | 'complete';
  image?: string;
}

interface ApplicationSettings {
  topBarColor: string;
  buttonColor: string;
  customMessage: string;
  showTopBarColor: boolean;
  showButtonColor: boolean;
  showCustomMessage: boolean;
}

// Add this type definition after the existing interfaces
interface PageConfig {
  type: 'userData' | 'governmentData' | 'verification';
  fields: UserDataFields | GovernmentDataFields | VerificationFields;
}

interface ConfigurationFormData {
  name: string;
  description: string;
  status: 'draft' | 'published';
}

interface Template {
  id: string;
  name: string;
  description: string;
  template_config: Record<string, unknown>;
  category?: string;
  industry?: string;
  usage_count?: number;
}

interface ConfigurationData {
  name?: string;
  description?: string;
  status?: 'draft' | 'published';
  verification_steps?: {
    user_data_fields?: UserDataFields;
    user_data_enabled?: boolean;
    address_verification_enabled?: boolean;
    government_data_fields?: GovernmentDataFields;
    government_data_enabled?: boolean;
    verification_fields?: VerificationFields;
    email_verification_enabled?: boolean;
    phone_verification_enabled?: boolean;
    liveness_active_enabled?: boolean;
    liveness_passive_enabled?: boolean;
    application_settings?: ApplicationSettings;
  };
}

// Add this helper function near the top of the file, after the imports
const adjustColorBrightness = (hex: string, percent: number) => {
  // Remove the # if present
  hex = hex.replace('#', '');
  
  // Convert to RGB
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  // Adjust brightness
  const adjustedR = Math.max(0, Math.min(255, r + (r * percent / 100)));
  const adjustedG = Math.max(0, Math.min(255, g + (g * percent / 100)));
  const adjustedB = Math.max(0, Math.min(255, b + (b * percent / 100)));
  
  // Convert back to hex
  const toHex = (n: number) => {
    const hex = Math.round(n).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  return `#${toHex(adjustedR)}${toHex(adjustedG)}${toHex(adjustedB)}`;
};

// Add function to calculate text color based on background
const getContrastTextColor = (hex: string) => {
  // Remove the # if present
  hex = hex.replace('#', '');
  
  // Convert to RGB
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  // Calculate relative luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  
  // Return white for dark colors, black for light colors
  return luminance > 0.5 ? '#000000' : '#FFFFFF';
};

// Preview Components
const UserDataPreview = ({ fields }: { fields: UserDataFields }) => (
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
        sx={{
          '& .MuiOutlinedInput-root': {
            bgcolor: 'background.paper',
            height: '48px',
            '&:hover fieldset': {
              borderColor: '#6366F1',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#6366F1',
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
    )}
    {fields.middlename && (
      <TextField
        label="Middle Name"
        placeholder="Enter your middle name"
        fullWidth
        sx={{
          '& .MuiOutlinedInput-root': {
            bgcolor: 'background.paper',
            height: '48px',
            '&:hover fieldset': {
              borderColor: '#6366F1',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#6366F1',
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
    )}
    {fields.lastname && (
      <TextField
        label="Last Name"
        placeholder="Enter your last name"
        fullWidth
        sx={{
          '& .MuiOutlinedInput-root': {
            bgcolor: 'background.paper',
            height: '48px',
            '&:hover fieldset': {
              borderColor: '#6366F1',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#6366F1',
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
    )}
    {fields.email && (
      <TextField
        label="Email"
        placeholder="Enter your email"
        fullWidth
        type="email"
        sx={{
          '& .MuiOutlinedInput-root': {
            bgcolor: 'background.paper',
            height: '48px',
            '&:hover fieldset': {
              borderColor: '#6366F1',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#6366F1',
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
    )}
    {fields.dateOfBirth && (
      <TextField
        label="Date of Birth"
        fullWidth
        type="date"
        InputLabelProps={{ shrink: true }}
        inputProps={{
          max: new Date().toISOString().split('T')[0], // Prevent future dates
        }}
        sx={{
          '& .MuiOutlinedInput-root': {
            bgcolor: 'background.paper',
            height: '48px',
            '&:hover fieldset': {
              borderColor: '#6366F1',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#6366F1',
            },
          },
          '& .MuiInputLabel-root': {
            fontSize: '1rem',
          },
          '& .MuiOutlinedInput-input': {
            fontSize: '1rem',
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
        sx={{
          '& .MuiOutlinedInput-root': {
            bgcolor: 'background.paper',
            '&:hover fieldset': {
              borderColor: '#6366F1',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#6366F1',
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
    )}
  </Stack>
);

const GovernmentDataPreview = ({ 
  fields, 
  currentIndex
}: { 
  fields: GovernmentDataFields;
  currentIndex: number;
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, UploadedFile | null>>({
    nin: null,
    passport: null,
    driversLicense: null
  });
  const [bvnVerification, setBvnVerification] = useState<BvnVerificationState>({
    step: 'input',
    bvnNumber: '',
    verificationCode: Array(6).fill('')
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Create an array of active fields
  const validFields = ['bvn', 'nin', 'passport', 'driversLicense'];
  const activeFields = Object.entries(fields)
    .filter(([field, isActive]) => validFields.includes(field) && isActive)
    .map(([field]) => field);

  // Return early if no fields are enabled
  if (activeFields.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', p: 4 }}>
        <Typography 
          color="text.secondary" 
          variant="h6"
          sx={{ opacity: 0.8, mb: 2 }}
        >
          No document types selected
        </Typography>
        <Typography 
          color="text.secondary" 
          variant="body1"
          sx={{ opacity: 0.8 }}
        >
          Please select at least one document type (BVN, NIN, or Passport) to preview the verification flow.
        </Typography>
      </Box>
    );
  }

  const currentField = activeFields[currentIndex];

  // Return early if current field is not enabled
  if (!currentField || !(currentField in fields) || !fields[currentField]) {
    return (
      <Box sx={{ textAlign: 'center', p: 4 }}>
        <Typography 
          color="text.secondary" 
          variant="h6"
          sx={{ opacity: 0.8, mb: 2 }}
        >
          Invalid document type
        </Typography>
        <Typography 
          color="text.secondary" 
          variant="body1"
          sx={{ opacity: 0.8 }}
        >
          The selected document type is no longer available. Please select a different document type.
        </Typography>
      </Box>
    );
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    
    const file = event.dataTransfer.files?.[0];
    if (file && currentField && currentField !== 'bvn') {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedFiles(prev => ({
          ...prev,
          [currentField]: {
            file,
            preview: reader.result as string
          }
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBvnChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setBvnVerification(prev => ({
      ...prev,
      bvnNumber: event.target.value
    }));
  };

  const handleVerificationCodeChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digit
    if (!/^\d*$/.test(value)) return; // Only allow numbers

    setBvnVerification(prev => {
      const newCode = [...prev.verificationCode];
      newCode[index] = value;
      return {
        ...prev,
        verificationCode: newCode
      };
    });

    // Auto focus next input
    if (value && index < 5) {
      const nextInput = document.querySelector(`input[name="code-${index + 1}"]`) as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  };

  const handleBvnKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !bvnVerification.verificationCode[index] && index > 0) {
      // Focus previous input on backspace if current input is empty
      const prevInput = document.querySelector(`input[name="code-${index - 1}"]`) as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
  };

  const handleBvnSubmit = () => {
    setBvnVerification(prev => ({
      ...prev,
      step: 'verify'
    }));
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const getFieldLabel = (field: string) => {
    switch (field) {
      case 'bvn':
        return 'BVN';
      case 'nin':
        return 'NIN';
      case 'passport':
        return 'Passport';
      case 'driversLicense':
        return 'Driver\'s License';
      default:
        return '';
    }
  };

  const currentUpload = currentField && currentField !== 'bvn' ? uploadedFiles[currentField] : null;

  // Render BVN verification UI
  if (currentField === 'bvn') {
      return (
        <Box>
        {bvnVerification.step === 'input' ? (
          <>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
            Enter your BVN
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Please provide your 11-digit Bank Verification Number
          </Typography>
          <TextField
            label="BVN"
            placeholder="Enter BVN"
            fullWidth
            value={bvnVerification.bvnNumber}
            onChange={handleBvnChange}
            inputProps={{
              maxLength: 11,
              pattern: '[0-9]*'
            }}
            sx={{
              mb: 3,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'background.paper',
                height: '48px',
                '&:hover fieldset': {
                  borderColor: '#6366F1',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366F1',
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
          <Button
            fullWidth
            variant="contained"
            disabled={bvnVerification.bvnNumber.length !== 11}
            onClick={handleBvnSubmit}
            sx={{
              bgcolor: '#6366F1',
              color: 'white',
              py: 1.5,
              '&:hover': {
                bgcolor: '#4F46E5',
              },
              '&.Mui-disabled': {
                bgcolor: 'rgba(99, 102, 241, 0.12)',
                color: 'rgba(99, 102, 241, 0.5)',
              }
            }}
          >
            Continue
          </Button>
          </>
        ) : (
          <>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
          Verify your BVN
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Enter the verification code sent to the phone number linked to your BVN
        </Typography>
        <Box sx={{ 
          display: 'flex', 
          gap: 1.5, 
          justifyContent: 'space-between',
          mb: 3 
        }}>
              {bvnVerification.verificationCode.map((code, index) => (
            <TextField
              key={index}
              name={`code-${index}`}
                  value={code}
              onChange={(e) => handleVerificationCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleBvnKeyDown(index, e)}
              inputProps={{
                maxLength: 1,
                    style: { textAlign: 'center' }
              }}
              sx={{
                    width: '48px',
                '& .MuiOutlinedInput-root': {
                      height: '48px',
                  bgcolor: 'background.paper',
                  '&:hover fieldset': {
                    borderColor: '#6366F1',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                }
              }}
            />
          ))}
        </Box>
        <Button
          fullWidth
          variant="contained"
              disabled={bvnVerification.verificationCode.some(code => !code)}
              onClick={handleBvnSubmit}
          sx={{
            bgcolor: '#6366F1',
            color: 'white',
            py: 1.5,
            '&:hover': {
              bgcolor: '#4F46E5',
            },
            '&.Mui-disabled': {
              bgcolor: 'rgba(99, 102, 241, 0.12)',
              color: 'rgba(99, 102, 241, 0.5)',
            }
          }}
        >
              Verify
        </Button>
          </>
        )}
      </Box>
    );
  }

  // Render document upload UI for NIN and Passport
  return (
    <Stack spacing={3}>
      {!currentUpload ? (
          <>
          <Box>
            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
              Upload your {getFieldLabel(currentField)}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {currentField === 'nin' 
                ? 'Please provide a clear image of your NIN slip'
                : currentField === 'passport'
                ? 'Please provide a clear image of your International Passport data page'
                : 'Please provide a clear image of your Driver\'s License'
              }
            </Typography>
          </Box>
            <Paper 
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
              sx={{ 
              border: '2px dashed',
                borderColor: 'divider',
                borderRadius: 2,
              p: 4,
              textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: '#6366F1',
                  bgcolor: 'rgba(99, 102, 241, 0.04)'
                }
              }}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && currentField && currentField !== 'bvn') {
                    const reader = new FileReader();
                    reader.onload = () => {
                      setUploadedFiles(prev => ({
                        ...prev,
                        [currentField]: {
                          file,
                          preview: reader.result as string
                        }
                      }));
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                accept="image/jpeg,image/jpg,image/png,image/pjpeg,image/webp,image/bmp,image/tiff,image/tif,image/gif,image/heic,image/heif"
                style={{ display: 'none' }}
              />
              <Box sx={{ 
                width: 48, 
                height: 48, 
                borderRadius: '50%', 
                bgcolor: 'rgba(99, 102, 241, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              mb: 2,
              mx: 'auto'
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11 14.9861C11 15.5384 11.4477 15.9861 12 15.9861C12.5523 15.9861 13 15.5384 13 14.9861V7.82831L16.2428 11.0711C16.6333 11.4616 17.2665 11.4616 17.657 11.0711C18.0475 10.6806 18.0475 10.0474 17.657 9.65692L12.7071 4.70703C12.3166 4.31651 11.6834 4.31651 11.2929 4.70703L6.34315 9.65692C5.95262 10.0474 5.95262 10.6806 6.34315 11.0711C6.73367 11.4616 7.36684 11.4616 7.75736 11.0711L11 7.82831V14.9861Z" fill="#6366F1"/>
                  <path d="M4 14H6V18H18V14H20V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14Z" fill="#6366F1"/>
                </svg>
              </Box>
              <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 1 }}>
                Click to upload or drag and drop
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Supported formats: JPG, PNG
              </Typography>
            </Paper>
          </>
        ) : (
          <>
            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
              Preview your {getFieldLabel(currentField)}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {currentField === 'nin' 
                ? 'Review your uploaded NIN slip to ensure all details are clearly visible'
                : currentField === 'passport'
                ? 'Review your uploaded passport data page to ensure all details are clearly visible'
                : 'Review your uploaded driver\'s license to ensure all details are clearly visible'
              }
            </Typography>
          <Box sx={{ position: 'relative' }}>
            <img 
              src={currentUpload.preview} 
              alt={`${currentField} preview`}
              style={{ 
                width: '100%', 
                height: 'auto', 
                borderRadius: '8px',
                border: '1px solid rgba(0, 0, 0, 0.1)'
              }} 
            />
            <IconButton
              onClick={() => {
                setUploadedFiles(prev => ({
                  ...prev,
                  [currentField]: null
                }));
              }}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 1)'
                }
              }}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 11.7676L13.8787 15.6464L15.2929 14.2322L11.4142 10.3535L15.2929 6.47473L13.8787 5.06052L10 8.93934L6.12132 5.06052L4.70711 6.47473L8.58579 10.3535L4.70711 14.2322L6.12132 15.6464L10 11.7676Z" fill="#EF4444"/>
              </svg>
            </IconButton>
          </Box>
          </>
        )}
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <Typography variant="body2" color="text.secondary">
          {currentIndex + 1} of {activeFields.length}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {activeFields.map((field, index) => (
            <Box
              key={field}
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: index === currentIndex ? '#6366F1' : '#E5E7EB',
                transition: 'all 0.2s ease'
              }}
            />
          ))}
        </Box>
      </Box>
    </Stack>
  );
};

const VerificationPreview = ({ 
  fields,
  verificationState,
  setVerificationState 
}: { 
  fields: VerificationFields;
  verificationState: VerificationState;
  setVerificationState: React.Dispatch<React.SetStateAction<VerificationState>>;
}) => {
  const [uploadedUtilityBill, setUploadedUtilityBill] = useState<UploadedFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setVerificationState(prev => ({
      ...prev,
      email: event.target.value
    }));
  };

  const handleEmailSubmit = () => {
    setVerificationState(prev => ({
      ...prev,
      emailStep: 'verify'
    }));
  };

  const handleCodeChange = (type: 'email' | 'phone', index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digit
    if (!/^\d*$/.test(value)) return; // Only allow numbers

    setVerificationState(prev => {
      const newCode = type === 'email' ? [...prev.emailCode] : [...prev.phoneCode];
      newCode[index] = value;
      return {
        ...prev,
        [type === 'email' ? 'emailCode' : 'phoneCode']: newCode
      };
    });

    // Auto focus next input
    if (value && index < 5) {
      const nextInput = document.querySelector(`input[name="${type}-code-${index + 1}"]`) as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  };

  const handleKeyDown = (type: 'email' | 'phone', index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    const codes = type === 'email' ? verificationState.emailCode : verificationState.phoneCode;
    if (e.key === 'Backspace' && !codes[index] && index > 0) {
      // Focus previous input on backspace if current input is empty
      const prevInput = document.querySelector(`input[name="${type}-code-${index - 1}"]`) as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
  };

  const handlePhoneChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setVerificationState(prev => ({
      ...prev,
      phone: event.target.value
    }));
  };

  const handlePhoneSubmit = () => {
    setVerificationState(prev => ({
      ...prev,
      phoneStep: 'verify'
    }));
  };

  const handleEmailVerify = () => {
    // Move to the next verification method
    setVerificationState(prev => ({
      ...prev,
      currentStep: prev.currentStep + 1,
      phoneStep: 'input'
    }));
  };

  const handlePhoneVerify = () => {
    // Move to the next verification method
    setVerificationState(prev => ({
      ...prev,
      currentStep: prev.currentStep + 1,
      livenessStep: 'center'
    }));
  };

  const handleLivenessComplete = () => {
    const activeSteps = Object.entries(fields)
      .filter(([, isActive]) => isActive)
      .map(([field]) => field);
    
    const currentStepIndex = activeSteps.indexOf('livenessGesture');
    if (currentStepIndex < activeSteps.length - 1) {
      setVerificationState(prev => ({
        ...prev,
        currentStep: prev.currentStep + 1
      }));
    }
  };

  const handleStaticFaceComplete = () => {
    const activeSteps = Object.entries(fields)
      .filter(([, isActive]) => isActive)
      .map(([field]) => field);
    
    const currentStepIndex = activeSteps.indexOf('staticFaceMatch');
    if (currentStepIndex < activeSteps.length - 1) {
      setVerificationState(prev => ({
        ...prev,
        currentStep: prev.currentStep + 1
      }));
    }
  };

  const renderEmailVerification = () => {
    if (verificationState.emailStep === 'input') {
      return (
        <Box>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
            Email Verification
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Enter your email address to receive a verification code
          </Typography>
          <TextField
            label="Email"
            placeholder="Enter your email"
            fullWidth
            type="email"
            value={verificationState.email}
            onChange={handleEmailChange}
            sx={{
              mb: 3,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'background.paper',
                height: '48px',
                '&:hover fieldset': {
                  borderColor: '#6366F1',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366F1',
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
          <Button
            fullWidth
            variant="contained"
            disabled={!verificationState.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verificationState.email)}
            onClick={handleEmailSubmit}
            sx={{
              bgcolor: '#6366F1',
              color: 'white',
              py: 1.5,
              '&:hover': {
                bgcolor: '#4F46E5',
              },
              '&.Mui-disabled': {
                bgcolor: 'rgba(99, 102, 241, 0.12)',
                color: 'rgba(99, 102, 241, 0.5)',
              }
            }}
          >
            Continue
          </Button>
        </Box>
      );
    }

    return (
      <Box>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
          Email Verification
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Enter the verification code sent to {verificationState.email}
        </Typography>
        <Box sx={{ 
          display: 'flex', 
          gap: 1.5, 
          justifyContent: 'space-between',
          mb: 3 
        }}>
          {Array(6).fill(0).map((_, index) => (
            <TextField
              key={index}
              name={`email-code-${index}`}
              value={verificationState.emailCode[index]}
              onChange={(e) => handleCodeChange('email', index, e.target.value)}
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => handleKeyDown('email', index, e)}
              inputProps={{
                maxLength: 1,
                style: { 
                  textAlign: 'center',
                  fontSize: '1.25rem',
                  padding: '12px 0'
                }
              }}
              sx={{
                width: '52px',
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'background.paper',
                  '&:hover fieldset': {
                    borderColor: '#6366F1',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                }
              }}
            />
          ))}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="body2" color="text.secondary">
            Didn&apos;t receive code?
          </Typography>
          <Button
            variant="text"
            sx={{
              color: '#6366F1',
              '&:hover': {
                bgcolor: 'rgba(99, 102, 241, 0.04)',
              }
            }}
          >
            Resend Code
          </Button>
        </Box>
        <Button
          fullWidth
          variant="contained"
          disabled={verificationState.emailCode.some(digit => !digit)}
          onClick={handleEmailVerify}
          sx={{
            bgcolor: '#6366F1',
            color: 'white',
            py: 1.5,
            '&:hover': {
              bgcolor: '#4F46E5',
            },
            '&.Mui-disabled': {
              bgcolor: 'rgba(99, 102, 241, 0.12)',
              color: 'rgba(99, 102, 241, 0.5)',
            }
          }}
        >
          Verify Email
        </Button>
      </Box>
    );
  };

  const renderPhoneVerification = () => {
    if (verificationState.phoneStep === 'input') {
      return (
        <Box>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
            Phone Verification
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Enter your phone number to receive a verification code
          </Typography>
          <TextField
            label="Phone"
            placeholder="Enter your phone number"
            fullWidth
            type="tel"
            value={verificationState.phone}
            onChange={handlePhoneChange}
            sx={{
              mb: 3,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'background.paper',
                height: '48px',
                '&:hover fieldset': {
                  borderColor: '#6366F1',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366F1',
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
          <Button
            fullWidth
            variant="contained"
            disabled={!verificationState.phone || verificationState.phone.length < 10}
            onClick={handlePhoneSubmit}
            sx={{
              bgcolor: '#6366F1',
              color: 'white',
              py: 1.5,
              '&:hover': {
                bgcolor: '#4F46E5',
              },
              '&.Mui-disabled': {
                bgcolor: 'rgba(99, 102, 241, 0.12)',
                color: 'rgba(99, 102, 241, 0.5)',
              }
            }}
          >
            Continue
          </Button>
        </Box>
      );
    }

    return (
      <Box>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
          Phone Verification
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Enter the verification code sent to {verificationState.phone}
        </Typography>
        <Box sx={{ 
          display: 'flex', 
          gap: 1.5, 
          justifyContent: 'space-between',
          mb: 3 
        }}>
          {Array(6).fill(0).map((_, index) => (
            <TextField
              key={index}
              name={`phone-code-${index}`}
              value={verificationState.phoneCode[index]}
              onChange={(e) => handleCodeChange('phone', index, e.target.value)}
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => handleKeyDown('phone', index, e)}
              inputProps={{
                maxLength: 1,
                style: { 
                  textAlign: 'center',
                  fontSize: '1.25rem',
                  padding: '12px 0'
                }
              }}
              sx={{
                width: '52px',
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'background.paper',
                  '&:hover fieldset': {
                    borderColor: '#6366F1',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                }
              }}
            />
          ))}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="body2" color="text.secondary">
            Didn&apos;t receive code?
          </Typography>
          <Button
            variant="text"
            sx={{
              color: '#6366F1',
              '&:hover': {
                bgcolor: 'rgba(99, 102, 241, 0.04)',
              }
            }}
          >
            Resend Code
          </Button>
        </Box>
        <Button
          fullWidth
          variant="contained"
          disabled={verificationState.phoneCode.some(digit => !digit)}
          onClick={handlePhoneVerify}
          sx={{
            bgcolor: '#6366F1',
            color: 'white',
            py: 1.5,
            '&:hover': {
              bgcolor: '#4F46E5',
            },
            '&.Mui-disabled': {
              bgcolor: 'rgba(99, 102, 241, 0.12)',
              color: 'rgba(99, 102, 241, 0.5)',
            }
          }}
        >
          Verify Phone
        </Button>
      </Box>
    );
  };

  const getStepIndex = (step: LivenessState['step']): number => {
    switch (step) {
      case 'center':
        return 0;
      case 'left':
        return 1;
      case 'right':
        return 2;
      case 'complete':
        return 3;
      default:
        return 0;
    }
  };

  const LivenessCheck = ({
    verificationState,
    setVerificationState,
    handleLivenessComplete
  }: {
    verificationState: VerificationState;
    setVerificationState: React.Dispatch<React.SetStateAction<VerificationState>>;
    handleLivenessComplete: () => void;
  }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [hasCamera, setHasCamera] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

    const steps = [
      { label: 'Look Straight', key: 'center' },
      { label: 'Turn Right', key: 'left' },
      { label: 'Turn Left', key: 'right' }
    ];

    const getStepIndex = (step: string): number => {
      return steps.findIndex(s => s.key === step) || 0;
    };

    const initCamera = async () => {
        try {
          const mediaStream = await navigator.mediaDevices.getUserMedia({
              video: { 
              width: { ideal: 1280 },
              height: { ideal: 720 },
                facingMode: 'user'
              } 
            });
            
            if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
            setStream(mediaStream);
          setHasCamera(true);
          setError(null);
        }
        } catch (err) {
          console.error('Error accessing camera:', err);
        setError('Unable to access camera. Please ensure camera permissions are granted.');
        setHasCamera(false);
      }
    };

    useEffect(() => {
      initCamera();
      return () => {
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      };
    }, []);

    const handleCapture = () => {
      if (!videoRef.current || !hasCamera) return;
      
      setIsCapturing(true);
      
      // Create a canvas and capture the current frame
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        // Draw the current frame
        ctx.save();
        // Mirror the image horizontally
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, -canvas.width, 0, canvas.width, canvas.height);
        ctx.restore();
        
        // Convert to base64
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        // Store the captured image
        setCapturedImage(imageData);
        
        // Add current step to completed steps
        const newCompletedSteps = new Set(completedSteps);
        newCompletedSteps.add(verificationState.livenessStep);
        setCompletedSteps(newCompletedSteps);
        
        // Move to next step or complete
        setTimeout(() => {
          if (verificationState.livenessStep === 'center') {
            setVerificationState(prev => ({ ...prev, livenessStep: 'left' }));
            setCapturedImage(null);
          } else if (verificationState.livenessStep === 'left') {
            setVerificationState(prev => ({ ...prev, livenessStep: 'right' }));
            setCapturedImage(null);
      } else {
            handleLivenessComplete();
          }
          setIsCapturing(false);
        }, 1000);
      }
    };

    const handleRetry = () => {
      setCapturedImage(null);
      setError(null);
      initCamera();
    };

    return (
      <Stack spacing={3}>
      <Box>
          <Typography variant="h5" sx={{ mb: 1, textAlign: 'center', fontWeight: 600 }}>
          Start Face Verification
        </Typography>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500, textAlign: 'center' }}>
          Please follow the instructions to complete face verification
        </Typography>
        </Box>

        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center',
          p: 4,
          minHeight: '60vh',
          justifyContent: 'center',
        }}>
          {/* Camera Circle Container */}
          <Box sx={{
            position: 'relative',
            width: '300px',
            height: '300px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {/* Image Container */}
            <Box sx={{
              width: '250px',
              height: '250px',
                borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
              border: '4px solid #6366F1',
              '& img, & video': {
              width: '100%',
              height: '100%',
                objectFit: 'cover',
              },
            }}>
              {error ? (
                <Box sx={{ 
                  width: '100%', 
                  height: '100%', 
                  display: 'flex', 
                  flexDirection: 'column',
                  alignItems: 'center', 
                  justifyContent: 'center',
                  bgcolor: 'grey.100',
                  p: 2,
                  textAlign: 'center'
                }}>
                  <Typography variant="caption" color="error" sx={{ mb: 2 }}>
                    {error}
                  </Typography>
                  <Button
                    variant="contained"
                    onClick={handleRetry}
                    sx={{
                      bgcolor: '#6366F1',
                      '&:hover': { bgcolor: '#4F46E5' },
                    }}
                  >
                    Retry Camera
                  </Button>
                </Box>
              ) : capturedImage ? (
                    <Box 
                      component="img"
                      src={capturedImage}
                      alt="Captured face"
                      sx={{
                    transform: 'scaleX(-1)'
                      }}
                    />
                  ) : (
              <Box
                component="video"
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                sx={{
                  transform: 'scaleX(-1)'
                      }}
                    />
                  )}
                    </Box>
            
            {/* Scanner Ring */}
            {!error && !capturedImage && (
              <Box
                component="svg"
                sx={{
                  position: 'absolute',
                  top: '0',
                  left: '0',
                  width: '100%',
                  height: '100%',
                  transform: 'rotate(-90deg)',
                  '& circle': {
                    fill: 'none',
                    stroke: '#6366F1',
                    strokeWidth: '2',
                    strokeDasharray: '10, 5',
                    animation: 'rotate 3s linear infinite',
                  },
                  '@keyframes rotate': {
                    '0%': { strokeDashoffset: '0' },
                    '100%': { strokeDashoffset: '-360' },
                  },
                }}
              >
                <circle cx="150" cy="150" r="145" />
              </Box>
            )}

            {/* Capture Flash */}
            {isCapturing && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: 'white',
                  borderRadius: '50%',
                  opacity: 0,
                  pointerEvents: 'none',
                  zIndex: 10,
                  animation: 'captureFlash 0.3s ease-out',
                  '@keyframes captureFlash': {
                    '0%': { opacity: 0 },
                    '50%': { opacity: 0.8 },
                    '100%': { opacity: 0 },
                  },
                }}
              />
            )}
        </Box>

        {/* Instruction Text */}
          <Box sx={{ 
            textAlign: 'center', 
            mt: 2, 
            mb: 4,
            color: 'text.secondary',
          }}>
            {verificationState.livenessStep === 'center' && 'Please look straight at the camera'}
            {verificationState.livenessStep === 'left' && 'Please turn your head to the right'}
            {verificationState.livenessStep === 'right' && 'Please turn your head to the left'}
          </Box>

        {/* Stepper */}
          <Box sx={{ width: '100%', maxWidth: '600px', margin: '0 auto', mb: 4 }}>
            <Stepper activeStep={getStepIndex(verificationState.livenessStep)} alternativeLabel>
              {steps.map((step, index) => (
                <Step key={step.key} completed={completedSteps.has(step.key)}>
                  <StepLabel>
                    {step.label}
                  </StepLabel>
            </Step>
              ))}
          </Stepper>
                </Box>

        {/* Capture Button */}
          <Box sx={{ 
            mt: 4,
            width: '100%',
            maxWidth: '400px',
            bgcolor: hasCamera ? '#6366F1' : 'grey.300',
            color: 'white',
            p: 2,
            borderRadius: 2,
            textAlign: 'center',
            cursor: (hasCamera && !isCapturing) ? 'pointer' : 'not-allowed',
            opacity: (hasCamera && !isCapturing) ? 1 : 0.7,
                      '&:hover': {
              bgcolor: (hasCamera && !isCapturing) ? '#4F46E5' : 'grey.300',
            },
            transition: 'background-color 0.3s ease',
                    }}
          onClick={hasCamera && !isCapturing ? handleCapture : undefined}>
          {isCapturing ? 'Capturing...' : 'Capture Photo'}
      </Box>
        </Box>
      </Stack>
    );
  };

  const renderLivenessCheck = () => (
    <LivenessCheck 
      verificationState={verificationState}
      setVerificationState={setVerificationState}
      handleLivenessComplete={handleLivenessComplete}
    />
  );

  const StaticFaceMatch = ({
    handleStaticFaceComplete
  }: {
    handleStaticFaceComplete: () => void;
  }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [hasCamera, setHasCamera] = useState(false);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [stream, setStream] = useState<MediaStream | null>(null);

    const initCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
              video: { 
            width: { ideal: 1280 },
            height: { ideal: 720 },
                facingMode: 'user'
              } 
            });
            
            if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          setStream(mediaStream);
          setHasCamera(true);
          setError(null);
          }
        } catch (err) {
          console.error('Error accessing camera:', err);
        setError('Unable to access camera. Please ensure camera permissions are granted.');
        setHasCamera(false);
      }
    };

    useEffect(() => {
      initCamera();
      return () => {
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      };
    }, []);

    const handleCapture = () => {
      if (!videoRef.current || !hasCamera) return;
      
      setIsCapturing(true);
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        setError('Failed to capture image');
        setIsCapturing(false);
        return;
      }

      // Flip horizontally if using front camera
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, -canvas.width, 0, canvas.width, canvas.height);
        
        // Convert to base64
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(imageData);
        setIsCapturing(false);
    };

    const handleRetry = () => {
      setCapturedImage(null);
      setError(null);
      initCamera();
    };

    const handleContinue = () => {
      handleStaticFaceComplete();
    };

    return (
      <Stack spacing={3} alignItems="center">
      <Box>
          <Typography variant="h5" sx={{ mb: 1, textAlign: 'center', fontWeight: 600 }}>
            Static Face Match
        </Typography>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500, textAlign: 'center' }}>
            Take a photo for face verification
        </Typography>
        </Box>

        {/* Camera Circle Container */}
        <Box sx={{
          position: 'relative',
          width: '300px',
          height: '300px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {/* Image Container */}
          <Box sx={{
            width: '250px',
            height: '250px',
              borderRadius: '50%',
              overflow: 'hidden',
            backgroundColor: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            border: '4px solid #6366F1',
            '& img, & video': {
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            },
          }}>
            {error ? (
              <Box sx={{ 
                width: '100%', 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center', 
                justifyContent: 'center',
                bgcolor: 'grey.100',
                p: 2,
                textAlign: 'center'
              }}>
                <Typography variant="caption" color="error" sx={{ mb: 2 }}>
                  {error}
                </Typography>
                <Button
                  variant="contained"
                  onClick={handleRetry}
                  sx={{
                    bgcolor: '#6366F1',
                    '&:hover': { bgcolor: '#4F46E5' },
                  }}
                >
                  Retry Camera
                </Button>
              </Box>
            ) : capturedImage ? (
            <Box 
              component="img"
              src={capturedImage}
              alt="Captured face"
                sx={{ transform: 'scaleX(-1)' }}
            />
          ) : (
              <Box
                component="video"
              ref={videoRef}
              autoPlay
              playsInline
              muted
                sx={{ transform: 'scaleX(-1)' }}
            />
          )}
          </Box>

          {/* Scanner Ring */}
          {!error && !capturedImage && (
            <Box
              component="svg"
              sx={{
              position: 'absolute',
                top: '0',
                left: '0',
                width: '100%',
                height: '100%',
                transform: 'rotate(-90deg)',
                '& circle': {
                  fill: 'none',
                  stroke: '#6366F1',
                  strokeWidth: '2',
                  strokeDasharray: '10, 5',
                  animation: 'rotate 3s linear infinite',
                },
                '@keyframes rotate': {
                  '0%': { strokeDashoffset: '0' },
                  '100%': { strokeDashoffset: '-360' },
                },
              }}
            >
              <circle cx="150" cy="150" r="145" />
            </Box>
          )}

          {/* Capture Flash */}
          {isCapturing && (
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'white',
                borderRadius: '50%',
                opacity: 0,
                pointerEvents: 'none',
                zIndex: 10,
                animation: 'captureFlash 0.5s ease-out',
                '@keyframes captureFlash': {
                  '0%': { opacity: 0 },
                  '50%': { opacity: 0.8 },
                  '100%': { opacity: 0 },
                },
              }}
            />
          )}
        </Box>

        {/* Action Buttons */}
        <Box sx={{ mt: 2 }}>
          {!capturedImage ? (
            <Button
              variant="contained"
              onClick={handleCapture}
              disabled={!hasCamera || isCapturing}
              sx={{
                bgcolor: '#6366F1',
                '&:hover': { bgcolor: '#4F46E5' },
                minWidth: '150px',
                '&.Mui-disabled': {
                  bgcolor: 'rgba(99, 102, 241, 0.12)',
                  color: 'rgba(99, 102, 241, 0.5)',
                }
              }}
            >
              {isCapturing ? 'Capturing...' : 'Capture Photo'}
            </Button>
          ) : (
            <Stack direction="row" spacing={2}>
              <Button
                variant="outlined"
                onClick={handleRetry}
                sx={{
                  borderColor: '#6366F1',
                  color: '#6366F1',
                  '&:hover': {
                    borderColor: '#4F46E5',
                    bgcolor: 'rgba(79, 70, 229, 0.1)'
                  }
                }}
              >
                Retake Photo
              </Button>
              <Button
                variant="contained"
                onClick={handleContinue}
                sx={{
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                }}
              >
                Continue
              </Button>
            </Stack>
          )}
        </Box>
      </Stack>
    );
  };

  const renderStaticFaceMatch = () => (
    <StaticFaceMatch handleStaticFaceComplete={handleStaticFaceComplete} />
  );

  const renderUtilityBillsUpload = () => {
    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      
      const file = event.dataTransfer.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          setUploadedUtilityBill({
            file,
            preview: reader.result as string
          });
        };
        reader.readAsDataURL(file);
      }
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
    };

    const handleUtilityBillComplete = () => {
      const activeSteps = Object.entries(fields)
        .filter(([, isActive]) => isActive)
        .map(([field]) => field);
      
      const currentStepIndex = activeSteps.indexOf('utilityBills');
      if (currentStepIndex < activeSteps.length - 1) {
        setVerificationState(prev => ({
          ...prev,
          currentStep: prev.currentStep + 1
        }));
      }
    };

    return (
      <Stack spacing={3}>
        {!uploadedUtilityBill ? (
          <>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
                Upload Utility Bill
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Please provide a clear image of your utility bill for address verification
              </Typography>
            </Box>
            <Paper 
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              sx={{ 
                border: '2px dashed',
                borderColor: 'divider',
                  borderRadius: 2,
                p: 4,
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                  '&:hover': {
                  borderColor: '#6366F1',
                  bgcolor: 'rgba(99, 102, 241, 0.04)'
                }
              }}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => {
                      setUploadedUtilityBill({
                        file,
                        preview: reader.result as string
                      });
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                accept="image/jpeg,image/jpg,image/png,image/pjpeg,image/webp,image/bmp,image/tiff,image/tif,image/gif,image/heic,image/heif"
                style={{ display: 'none' }}
              />
              <Box sx={{ 
                width: 48, 
                height: 48, 
                borderRadius: '50%', 
                bgcolor: 'rgba(99, 102, 241, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 2,
                mx: 'auto'
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11 14.9861C11 15.5384 11.4477 15.9861 12 15.9861C12.5523 15.9861 13 15.5384 13 14.9861V7.82831L16.2428 11.0711C16.6333 11.4616 17.2665 11.4616 17.657 11.0711C18.0475 10.6806 18.0475 10.0474 17.657 9.65692L12.7071 4.70703C12.3166 4.31651 11.6834 4.31651 11.2929 4.70703L6.34315 9.65692C5.95262 10.0474 5.95262 10.6806 6.34315 11.0711C6.73367 11.4616 7.36684 11.4616 7.75736 11.0711L11 7.82831V14.9861Z" fill="#6366F1"/>
                  <path d="M4 14H6V18H18V14H20V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14Z" fill="#6366F1"/>
                </svg>
              </Box>
              <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 1 }}>
                Click to upload or drag and drop
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Supported formats: JPG, PNG
              </Typography>
            </Paper>
            </>
          ) : (
          <>
            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
              Preview your Utility Bill
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Review your uploaded utility bill to ensure all details are clearly visible
            </Typography>
            <Box sx={{ position: 'relative' }}>
              <img 
                src={uploadedUtilityBill.preview} 
                alt="Utility bill preview"
                style={{ 
                  width: '100%', 
                  height: 'auto', 
                  borderRadius: '8px',
                  border: '1px solid rgba(0, 0, 0, 0.1)'
                }} 
              />
              <IconButton
                onClick={() => setUploadedUtilityBill(null)}
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  '&:hover': {
                    bgcolor: 'rgba(255, 255, 255, 1)'
                  }
                }}
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 11.7676L13.8787 15.6464L15.2929 14.2322L11.4142 10.3535L15.2929 6.47473L13.8787 5.06052L10 8.93934L6.12132 5.06052L4.70711 6.47473L8.58579 10.3535L4.70711 14.2322L6.12132 15.6464L10 11.7676Z" fill="#EF4444"/>
                </svg>
              </IconButton>
            </Box>
            <Button
              fullWidth
              variant="contained"
              onClick={handleUtilityBillComplete}
              sx={{
                bgcolor: '#6366F1',
                color: 'white',
                py: 1.5,
                borderRadius: 2,
                '&:hover': {
                  bgcolor: '#4F46E5',
                }
              }}
            >
              Continue
            </Button>
          </>
          )}
      </Stack>
    );
  };

  // Get active verification methods
  const activeSteps = Object.entries(fields)
    .filter(([, isActive]) => isActive)
    .map(([field]) => field);

  if (activeSteps.length === 0) {
    return (
      <Typography 
        color="text.secondary" 
        textAlign="center" 
        variant="h6"
        sx={{ opacity: 0.8 }}
      >
        Select verification methods to preview
      </Typography>
    );
  }

  const currentStep = activeSteps[verificationState.currentStep];

  return (
    <Stack spacing={3}>
      {currentStep === 'email' && fields.email && renderEmailVerification()}
      {currentStep === 'phone' && fields.phone && renderPhoneVerification()}
      {currentStep === 'livenessGesture' && fields.livenessGesture && renderLivenessCheck()}
      {currentStep === 'staticFaceMatch' && fields.staticFaceMatch && renderStaticFaceMatch()}
      {currentStep === 'utilityBills' && fields.utilityBills && renderUtilityBillsUpload()}
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <Typography variant="body2" color="text.secondary">
          {verificationState.currentStep + 1} of {activeSteps.length}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {activeSteps.map((step, index) => (
            <Box
              key={step}
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: index === verificationState.currentStep ? '#6366F1' : '#E5E7EB',
                transition: 'all 0.2s ease'
              }}
            />
          ))}
        </Box>
      </Box>
    </Stack>
  );
};

export default function CreateConfigurationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { get, post, put } = useApiClient();
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const isEditing = searchParams.get('edit') !== null;
  const editConfigId = searchParams.get('edit');
  
  // Configuration form data
  const [configFormData, setConfigFormData] = useState<ConfigurationFormData>({
    name: '',
    description: '',
    status: 'draft'
  });
  
  // UI states
  const [draftLoading, setDraftLoading] = useState(false);
  const [publishLoading, setPublishLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Array<{
    id: string;
    name: string; 
    description: string;
    template_config: Record<string, unknown>;
  }>>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  
  // Load initial state from localStorage or use defaults
  const [userDataFields, setUserDataFields] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('userDataFields');
      return saved ? JSON.parse(saved) : {
        firstname: true,
        middlename: true,
        lastname: true,
        email: true,
        dateOfBirth: true,
        address: true
      };
    }
    return {
      firstname: true,
      middlename: true,
      lastname: true,
      email: true,
      dateOfBirth: true,
      address: true
    };
  });

  const [governmentDataFields, setGovernmentDataFields] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('governmentDataFields');
      return saved ? JSON.parse(saved) : {
        bvn: true,
        nin: true,
        passport: true,
        driversLicense: true
      };
    }
    return {
      bvn: true,
      nin: true,
      passport: true,
      driversLicense: true
    };
  });

  const [verificationFields, setVerificationFields] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('verificationFields');
      return saved ? JSON.parse(saved) : {
        email: true,
        phone: true,
        livenessGesture: true,
        staticFaceMatch: true,
        utilityBills: false
      };
    }
    return {
      email: true,
      phone: true,
      livenessGesture: true,
      staticFaceMatch: true,
      utilityBills: false
    };
  });

  const [applicationSettings, setApplicationSettings] = useState<ApplicationSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('applicationSettings');
      return saved ? JSON.parse(saved) : {
        topBarColor: '#6366F1',
        buttonColor: '#6366F1',
        customMessage: 'Welcome to our verification system',
        showTopBarColor: false,
        showButtonColor: false,
        showCustomMessage: false,
      };
    }
    return {
      topBarColor: '#6366F1',
      buttonColor: '#6366F1',
      customMessage: 'Welcome to our verification system',
      showTopBarColor: false,
      showButtonColor: false,
      showCustomMessage: false,
    };
  });

  // Save to localStorage whenever fields change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('userDataFields', JSON.stringify(userDataFields));
      localStorage.setItem('governmentDataFields', JSON.stringify(governmentDataFields));
      localStorage.setItem('verificationFields', JSON.stringify(verificationFields));
      localStorage.setItem('applicationSettings', JSON.stringify(applicationSettings));
    }
  }, [userDataFields, governmentDataFields, verificationFields, applicationSettings]);

  // Load configuration data when editing
  const loadConfigurationData = async (configId: string) => {
    if (authLoading || !isAuthenticated) {
      console.log('Skipping load - auth loading:', authLoading, 'authenticated:', isAuthenticated);
      return;
    }

    try {
      // Set initial loading state
      setDraftLoading(true);
      console.log('Loading configuration data with auth...');
      const { data, error: apiError } = await get<{ configuration: ConfigurationData }>(`/api/configurations/${configId}`);
      
      if (apiError) {
        throw new Error(apiError);
      }
      
      const { configuration } = data;
      const steps = configuration.verification_steps || {};
      
      // Populate form data
      setConfigFormData({
        name: configuration.name || '',
        description: configuration.description || '',
        status: configuration.status || 'draft'
      });
      
      // Load field-level configurations if available, otherwise fall back to general flags
      if (steps.user_data_fields) {
        setUserDataFields(steps.user_data_fields);
      } else {
        setUserDataFields({
          firstname: steps.user_data_enabled || false,
          middlename: steps.user_data_enabled || false,
          lastname: steps.user_data_enabled || false,
          email: steps.user_data_enabled || false,
          dateOfBirth: steps.user_data_enabled || false,
          address: steps.address_verification_enabled || false
        });
      }
      
      if (steps.government_data_fields) {
        setGovernmentDataFields(steps.government_data_fields);
      } else {
        setGovernmentDataFields({
          bvn: steps.government_data_enabled || false,
          nin: steps.government_data_enabled || false,
          passport: steps.government_data_enabled || false
        });
      }
      
      if (steps.verification_fields) {
        setVerificationFields(steps.verification_fields);
      } else {
        setVerificationFields({
          email: steps.email_verification_enabled || false,
          phone: steps.phone_verification_enabled || false,
          livenessGesture: steps.liveness_active_enabled || false,
          staticFaceMatch: steps.liveness_passive_enabled || false,
          utilityBills: false
        });
      }
      
      if (steps.application_settings) {
        setApplicationSettings(prev => ({
          ...prev,
          ...steps.application_settings
        }));
      }
      
    } catch (err) {
      console.error('Error loading configuration:', err);
      setError('Failed to load configuration data');
    } finally {
      setDraftLoading(false);
      setPublishLoading(false);
    }
  };

  // Load configuration data when in edit mode
  useEffect(() => {
    if (isEditing && editConfigId && !authLoading && isAuthenticated) {
      loadConfigurationData(editConfigId);
    }
  }, [isEditing, editConfigId, authLoading, isAuthenticated]);

  const [verificationState, setVerificationState] = useState<VerificationState>({
    currentStep: 0,
    emailStep: 'input',
    phoneStep: 'input',
    email: '',
    phone: '',
    emailCode: Array(6).fill(''),
    phoneCode: Array(6).fill(''),
    livenessStep: 'center'
  });

  const [userDataExpanded, setUserDataExpanded] = useState(true);
  const [governmentDataExpanded, setGovernmentDataExpanded] = useState(true);
  const [verificationExpanded, setVerificationExpanded] = useState(true);
  const [applicationExpanded, setApplicationExpanded] = useState(true);

  const [selectedSection, setSelectedSection] = useState<string | null>(null);

  const [currentDocIndex, setCurrentDocIndex] = useState(0);

  const [colorPickerAnchor, setColorPickerAnchor] = useState<{
    element: HTMLElement | null;
    type: 'topBar' | 'button' | null;
  }>({
    element: null,
    type: null,
  });

  const handleBack = () => {
    router.back();
  };

  const handleUserDataFieldChange = (field: keyof typeof userDataFields, event: React.MouseEvent) => {
    event.stopPropagation();
    const newFields = {
      ...userDataFields,
      [field]: !userDataFields[field]
    };
    setUserDataFields(newFields);
    localStorage.setItem('userDataFields', JSON.stringify(newFields));
  };

  const handleUserDataExpand = (event: React.MouseEvent) => {
    event.stopPropagation();
    setUserDataExpanded(!userDataExpanded);
  };

  const handleGovernmentDataFieldChange = (field: keyof typeof governmentDataFields, event: React.MouseEvent) => {
    event.stopPropagation();
    const newFields = {
      ...governmentDataFields,
      [field]: !governmentDataFields[field]
    };
    setGovernmentDataFields(newFields);
    localStorage.setItem('governmentDataFields', JSON.stringify(newFields));
  };

  const handleGovernmentDataExpand = (event: React.MouseEvent) => {
    event.stopPropagation();
    setGovernmentDataExpanded(!governmentDataExpanded);
  };

  const handleVerificationFieldChange = (field: keyof typeof verificationFields) => {
    const newFields = { ...verificationFields };
    
    // Toggle the clicked option
    newFields[field] = !newFields[field];

    // If enabling liveness or static face match, disable the other
    if (field === 'livenessGesture' && newFields.livenessGesture) {
      newFields.staticFaceMatch = false;
    } else if (field === 'staticFaceMatch' && newFields.staticFaceMatch) {
      newFields.livenessGesture = false;
    }

    setVerificationFields(newFields);
    localStorage.setItem('verificationFields', JSON.stringify(newFields));
  };

  const handleVerificationExpand = (event: React.MouseEvent) => {
    event.stopPropagation();
    setVerificationExpanded(!verificationExpanded);
  };

  const handleApplicationExpand = (event: React.MouseEvent) => {
    event.stopPropagation();
    setApplicationExpanded(!applicationExpanded);
  };

  const handleSectionSelect = (section: string) => {
    setSelectedSection(section === selectedSection ? null : section);
  };

  const handleNextSection = () => {
    if (selectedSection === 'userData') {
      setSelectedSection('governmentData');
      setCurrentDocIndex(0);
    } else if (selectedSection === 'governmentData') {
      const activeFields = Object.entries(governmentDataFields)
        .filter(([, isActive]) => isActive)
        .map(([field]) => field);

      if (currentDocIndex < activeFields.length - 1) {
        setCurrentDocIndex(currentDocIndex + 1);
      } else {
        setSelectedSection('verification');
        setVerificationState(prev => ({
          ...prev,
          currentStep: 0,
          emailStep: 'input',
          phoneStep: 'input'
        }));
      }
    }
  };

  const handleColorPickerClick = (event: React.MouseEvent<HTMLElement>, type: 'topBar' | 'button') => {
    event.preventDefault();
    event.stopPropagation();
    setColorPickerAnchor({
      element: event.currentTarget,
      type: type
    });
  };

  const handleColorPickerClose = () => {
    setColorPickerAnchor({
      element: null,
      type: null
    });
  };

  const handleColorChange = (color: ColorResult, type: 'topBar' | 'button') => {
    setApplicationSettings(prev => ({
      ...prev,
      [type === 'topBar' ? 'topBarColor' : 'buttonColor']: color.hex
    }));
  };

  const handleApplicationFieldChange = (field: keyof ApplicationSettings, event: React.MouseEvent) => {
    event.stopPropagation();
    const newSettings = {
      ...applicationSettings,
      [field]: !applicationSettings[field]
    };
    setApplicationSettings(newSettings);
    localStorage.setItem('applicationSettings', JSON.stringify(newSettings));
  };

  // API integration functions
  const buildVerificationSteps = () => {
    return {
      user_data_enabled: Object.values(userDataFields).some(field => field),
      government_data_enabled: Object.values(governmentDataFields).some(field => field),
      liveness_active_enabled: verificationFields.livenessGesture,
      liveness_passive_enabled: verificationFields.staticFaceMatch,
      address_verification_enabled: userDataFields.address,
      document_verification_enabled: Object.values(governmentDataFields).some(field => field),
      face_match_enabled: verificationFields.livenessGesture || verificationFields.staticFaceMatch,
      email_verification_enabled: verificationFields.email,
      phone_verification_enabled: verificationFields.phone,
      // Store field-level configurations
      user_data_fields: userDataFields,
      government_data_fields: governmentDataFields,
      verification_fields: verificationFields,
      application_settings: applicationSettings
    };
  };

  const buildRequiredDocuments = () => {
    const documents = [];
    if (governmentDataFields.bvn) documents.push('bvn');
    if (governmentDataFields.nin) documents.push('nin');
    if (governmentDataFields.passport) documents.push('passport');
    if (governmentDataFields.driversLicense) documents.push('driversLicense');
    return documents;
  };

  const saveConfiguration = async (status: 'draft' | 'published') => {
    if (!configFormData.name.trim()) {
      setError('Configuration name is required');
      return;
    }

    if (authLoading || !isAuthenticated) {
      setError('Authentication required to save configuration');
      return;
    }

    if (status === 'draft') {
      setDraftLoading(true);
    } else {
      setPublishLoading(true);
    }
    setError(null);

    try {
      const configurationData = {
        name: configFormData.name,
        description: configFormData.description,
        verification_steps: buildVerificationSteps(),
        required_documents: buildRequiredDocuments(),
        optional_documents: [],
        liveness_required: verificationFields.livenessGesture || verificationFields.staticFaceMatch,
        liveness_type: verificationFields.livenessGesture ? 'active' : 'passive',
        face_match_required: verificationFields.livenessGesture || verificationFields.staticFaceMatch,
        face_match_threshold: 0.85,
        document_verification_enabled: Object.values(governmentDataFields).some(field => field),
        ocr_enabled: true,
        manual_review_required: false,
        min_document_quality: 0.7,
        min_face_quality: 0.7,
        session_timeout_minutes: 30,
        max_retry_attempts: 3,
        retry_delay_seconds: 5,
        notification_events: ['session_started', 'session_completed', 'verification_failed'],
        data_retention_days: 90,
        encryption_required: true,
        compliance_level: 'standard',
        status
      };

      console.log(`Saving configuration with status: "${status}"`);
      console.log('Configuration data being sent:', { ...configurationData, status });
      
      let result;
      
      if (isEditing && editConfigId) {
        result = await put(`/api/configurations/${editConfigId}`, configurationData);
      } else {
        result = await post('/api/configurations', configurationData);
      }

      if (result.error) {
        throw new Error(result.error);
      }

      const action = isEditing ? 'updated' : (status === 'draft' ? 'saved as draft' : 'published and is now live');
      setSuccessMessage(`Configuration ${action} successfully!`);
      
      // Clear localStorage after successful save
      localStorage.removeItem('userDataFields');
      localStorage.removeItem('governmentDataFields');
      localStorage.removeItem('verificationFields');
      localStorage.removeItem('applicationSettings');
      
      // Redirect to configurations page after a short delay
      setTimeout(() => {
        router.push('/configurations');
      }, 2000);

    } catch (err) {
      console.error('Error saving configuration:', err);
      setError(err instanceof Error ? err.message : `Failed to ${isEditing ? 'update' : 'save'} configuration`);
    } finally {
      if (status === 'draft') {
        setDraftLoading(false);
      } else {
        setPublishLoading(false);
      }
    }
  };

  const handleSaveAsDraft = () => {
    console.log('Saving as DRAFT - configuration will not be live');
    setConfigFormData(prev => ({ ...prev, status: 'draft' }));
    saveConfiguration('draft');
  };

  const handlePublish = () => {
    console.log('PUBLISHING - configuration will be live immediately');
    setConfigFormData(prev => ({ ...prev, status: 'published' }));
    saveConfiguration('published');
  };

  // Load templates on component mount
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchTemplates();
    }
  }, [authLoading, isAuthenticated]);

  const fetchTemplates = async () => {
    if (authLoading || !isAuthenticated) {
      console.log('Skipping templates fetch - auth loading:', authLoading, 'authenticated:', isAuthenticated);
      return;
    }

    setTemplatesLoading(true);
    try {
      console.log('Fetching templates with auth...');
      const { data, error: apiError } = await get<{ templates: any[] }>('/api/configurations/templates');
      
      if (apiError) {
        console.error('Error fetching templates:', apiError);
      } else {
        setTemplates(data.templates || []);
      }
    } catch (err) {
      console.error('Error fetching templates:', err);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const applyTemplate = (template: Template) => {
    setSelectedTemplate(template.id);
    const config = template.template_config;
    
    // Apply template configuration to form fields
    if (config.user_data_fields) {
      setUserDataFields(config.user_data_fields);
    }
    if (config.government_data_fields) {
      setGovernmentDataFields(config.government_data_fields);
    }
    if (config.verification_fields) {
      setVerificationFields(config.verification_fields);
    }
    if (config.application_settings) {
      setApplicationSettings(config.application_settings);
    }
    
    // Update form data with template info
    setConfigFormData(prev => ({
      ...prev,
      name: `${template.name} Configuration`,
      description: template.description || ''
    }));
  };

  return (
    <Box sx={{
      width: '100%',
      p: { xs: 2, sm: 2, md: 3 },
      mt: { xs: '64px', md: 0 }
    }}>
      {/* Header */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 3 
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton onClick={handleBack} sx={{ color: 'text.primary' }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 600,
              color: 'text.primary',
              opacity: 1
            }}
          >
            {isEditing ? 'Edit Verification Configuration' : 'Create Verification Configuration'}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            onClick={handleSaveAsDraft}
            disabled={draftLoading}
            sx={{
              color: '#6366F1',
              borderColor: '#6366F1',
              '&:hover': {
                borderColor: '#4F46E5',
                bgcolor: 'rgba(99, 102, 241, 0.04)'
              },
              textTransform: 'none',
              borderRadius: '8px'
            }}
            title="Save as draft - configuration will not be publicly available"
          >
            {draftLoading ? <CircularProgress size={20} /> : 'Save as Draft'}
          </Button>
          <Button
            variant="contained"
            onClick={handlePublish}
            disabled={publishLoading}
            sx={{
              bgcolor: '#22C55E',
              '&:hover': {
                bgcolor: '#16A34A'
              },
              textTransform: 'none',
              borderRadius: '8px'
            }}
            title="Publish configuration - will be live and publicly accessible immediately"
          >
            {publishLoading ? <CircularProgress size={20} color="inherit" /> : 'Publish Live'}
          </Button>
        </Box>
      </Box>

      {/* Configuration Details Section */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Configuration Details
        </Typography>
        {isEditing && editConfigId && (
          <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'grey.200' }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Configuration ID: <Typography component="span" sx={{ fontFamily: 'monospace', fontWeight: 600, color: 'text.primary' }}>{editConfigId}</Typography>
            </Typography>
          </Box>
        )}
        <Box sx={{ display: 'flex', gap: 3 }}>
          <TextField
            label="Configuration Name"
            placeholder="Enter a descriptive name for this configuration"
            required
            value={configFormData.name}
            onChange={(e) => setConfigFormData(prev => ({ ...prev, name: e.target.value }))}
            sx={{
              flex: 1,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'background.paper',
                '&:hover fieldset': {
                  borderColor: '#6366F1',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366F1',
                },
              },
            }}
          />
          <TextField
            label="Description"
            placeholder="Describe the purpose and use case for this configuration"
            multiline
            rows={1}
            value={configFormData.description}
            onChange={(e) => setConfigFormData(prev => ({ ...prev, description: e.target.value }))}
            sx={{
              flex: 2,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'background.paper',
                '&:hover fieldset': {
                  borderColor: '#6366F1',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366F1',
                },
              },
            }}
          />
        </Box>
      </Paper>

      {/* Templates Section */}
      {templates.length > 0 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            Quick Start Templates
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Choose from pre-built configurations to get started quickly
          </Typography>
          {templatesLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={24} />
            </Box>
          ) : (
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {templates.map((template) => (
                <Paper
                  key={template.id}
                  variant="outlined"
                  sx={{
                    p: 2,
                    cursor: 'pointer',
                    minWidth: 200,
                    border: selectedTemplate === template.id ? '2px solid #6366F1' : '1px solid',
                    borderColor: selectedTemplate === template.id ? '#6366F1' : 'divider',
                    '&:hover': {
                      borderColor: '#6366F1',
                      bgcolor: 'rgba(99, 102, 241, 0.04)'
                    }
                  }}
                  onClick={() => applyTemplate(template)}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    {template.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                    {template.category} • {template.industry}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                    {template.description}
                  </Typography>
                  {template.usage_count && (
                    <Typography variant="caption" color="primary" sx={{ mt: 1, display: 'block' }}>
                      Used {template.usage_count} times
                    </Typography>
                  )}
                </Paper>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {/* Error and Success Messages */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <Snackbar
        open={!!successMessage}
        autoHideDuration={6000}
        onClose={() => setSuccessMessage(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="success" onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      </Snackbar>

      {/* Main Content */}
      <Box sx={{ display: 'flex', gap: 3 }}>
        {/* Left Side - Configuration */}
        <Box sx={{ flex: '0 0 300px' }}>
          
          <Stack spacing={3}>
            {/* User Data Section */}
            <Paper 
              sx={{ 
                p: 2, 
                borderRadius: 2,
                border: '2px solid',
                borderColor: selectedSection === 'userData' ? '#6366F1' : 'transparent',
                transition: 'border-color 0.2s ease',
                cursor: 'pointer'
              }}
              onClick={() => handleSectionSelect('userData')}
            >
              <Box 
                sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  cursor: 'pointer',
                  '&:hover': {
                    opacity: 0.8
                  }
                }}
                onClick={handleUserDataExpand}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      px: 2,
                      py: 1,
                      borderRadius: 2,
                      bgcolor: selectedSection === 'userData' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(0, 0, 0, 0.04)',
                      border: '1px solid',
                      borderColor: selectedSection === 'userData' ? '#6366F1' : 'divider',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: 'rgba(99, 102, 241, 0.1)',
                        borderColor: '#6366F1',
                        transform: 'translateY(-1px)',
                        boxShadow: '0 2px 8px rgba(99, 102, 241, 0.15)'
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSectionSelect('userData');
                    }}
                  >
                    <Checkbox 
                      checked={selectedSection === 'userData'}
                      onChange={() => handleSectionSelect('userData')}
                      onClick={(e) => e.stopPropagation()}
                      sx={{
                        color: '#6366F1',
                        '&.Mui-checked': {
                          color: '#6366F1',
                        },
                        p: 0,
                        mr: 0.5
                      }}
                    />
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: 500,
                        color: selectedSection === 'userData' ? '#6366F1' : 'text.secondary',
                        fontSize: '0.875rem'
                      }}
                    >
                      Preview
                    </Typography>
                  </Box>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    User Data
                  </Typography>
                  </Box>
                </Box>
                <IconButton 
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleUserDataExpand(e);
                  }}
                  sx={{ color: '#6366F1' }}
                >
                  {userDataExpanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                </IconButton>
              </Box>
              
              <Collapse in={userDataExpanded}>
                <Box sx={{ mt: 2 }}>
                  <Stack spacing={1}>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={userDataFields.firstname}
                            onChange={(e) => handleUserDataFieldChange('firstname', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">First name</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={userDataFields.middlename}
                            onChange={(e) => handleUserDataFieldChange('middlename', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Middle name</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={userDataFields.lastname}
                            onChange={(e) => handleUserDataFieldChange('lastname', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Last name</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={userDataFields.email}
                            onChange={(e) => handleUserDataFieldChange('email', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Email</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={userDataFields.dateOfBirth}
                            onChange={(e) => handleUserDataFieldChange('dateOfBirth', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Date of birth</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={userDataFields.address}
                            onChange={(e) => handleUserDataFieldChange('address', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Address</Typography>
                        }
                      />
                    </Box>
                  </Stack>
                </Box>
              </Collapse>
            </Paper>

            {/* Government Data Section */}
            <Paper 
              sx={{ 
                p: 2, 
                borderRadius: 2,
                border: '2px solid',
                borderColor: selectedSection === 'governmentData' ? '#6366F1' : 'transparent',
                transition: 'border-color 0.2s ease',
                cursor: 'pointer'
              }}
              onClick={() => handleSectionSelect('governmentData')}
            >
              <Box 
                sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  cursor: 'pointer',
                  '&:hover': {
                    opacity: 0.8
                  }
                }}
                onClick={handleGovernmentDataExpand}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box
                      sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      px: 2,
                      py: 1,
                      borderRadius: 2,
                      bgcolor: selectedSection === 'governmentData' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(0, 0, 0, 0.04)',
                        border: '1px solid',
                      borderColor: selectedSection === 'governmentData' ? '#6366F1' : 'divider',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      opacity: !Object.values(governmentDataFields).some(field => field) ? 0.5 : 1,
                        '&:hover': {
                        bgcolor: Object.values(governmentDataFields).some(field => field) ? 'rgba(99, 102, 241, 0.1)' : 'rgba(0, 0, 0, 0.04)',
                        borderColor: Object.values(governmentDataFields).some(field => field) ? '#6366F1' : 'divider',
                        transform: Object.values(governmentDataFields).some(field => field) ? 'translateY(-1px)' : 'none',
                        boxShadow: Object.values(governmentDataFields).some(field => field) ? '0 2px 8px rgba(99, 102, 241, 0.15)' : 'none'
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (Object.values(governmentDataFields).some(field => field)) {
                        handleSectionSelect('governmentData');
                      }
                    }}
                  >
                          <Checkbox 
                            checked={selectedSection === 'governmentData'}
                            onChange={() => handleSectionSelect('governmentData')}
                            onClick={(e) => e.stopPropagation()}
                            disabled={!Object.values(governmentDataFields).some(field => field)}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                              '&.Mui-disabled': {
                                color: 'rgba(0, 0, 0, 0.26)',
                              },
                        p: 0,
                        mr: 0.5
                            }}
                          />
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              fontWeight: 500,
                        color: !Object.values(governmentDataFields).some(field => field) 
                          ? 'text.disabled' 
                          : selectedSection === 'governmentData' 
                            ? '#6366F1' 
                            : 'text.secondary',
                        fontSize: '0.875rem'
                      }}
                    >
                      Preview
                          </Typography>
                    </Box>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      Government
                    </Typography>
                   
                  </Box>
                </Box>
                <IconButton 
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleGovernmentDataExpand(e);
                  }}
                  sx={{ color: '#6366F1' }}
                >
                  {governmentDataExpanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                </IconButton>
              </Box>
              
              <Collapse in={governmentDataExpanded}>
                <Box sx={{ mt: 2 }}>
                  <Stack spacing={1}>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={governmentDataFields.bvn}
                            onChange={(e) => handleGovernmentDataFieldChange('bvn', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">BVN</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={governmentDataFields.nin}
                            onChange={(e) => handleGovernmentDataFieldChange('nin', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">NIN</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={governmentDataFields.passport}
                            onChange={(e) => handleGovernmentDataFieldChange('passport', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Passport</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={governmentDataFields.driversLicense}
                            onChange={(e) => handleGovernmentDataFieldChange('driversLicense', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Drivers License</Typography>
                        }
                      />
                    </Box>
                  </Stack>
                </Box>
              </Collapse>
            </Paper>

            {/* Verification Section */}
            <Paper 
              sx={{ 
                p: 2, 
                borderRadius: 2,
                border: '2px solid',
                borderColor: selectedSection === 'verification' ? '#6366F1' : 'transparent',
                transition: 'border-color 0.2s ease',
                cursor: 'pointer'
              }}
              onClick={() => handleSectionSelect('verification')}
            >
              <Box 
                sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  cursor: 'pointer',
                  '&:hover': {
                    opacity: 0.8
                  }
                }}
                onClick={handleVerificationExpand}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      px: 2,
                      py: 1,
                      borderRadius: 2,
                      bgcolor: selectedSection === 'verification' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(0, 0, 0, 0.04)',
                      border: '1px solid',
                      borderColor: selectedSection === 'verification' ? '#6366F1' : 'divider',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: 'rgba(99, 102, 241, 0.1)',
                        borderColor: '#6366F1',
                        transform: 'translateY(-1px)',
                        boxShadow: '0 2px 8px rgba(99, 102, 241, 0.15)'
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSectionSelect('verification');
                    }}
                  >
                    <Checkbox 
                      checked={selectedSection === 'verification'}
                      onChange={() => handleSectionSelect('verification')}
                      onClick={(e) => e.stopPropagation()}
                      sx={{
                        color: '#6366F1',
                        '&.Mui-checked': {
                          color: '#6366F1',
                        },
                        p: 0,
                        mr: 0.5
                      }}
                    />
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: 500,
                        color: selectedSection === 'verification' ? '#6366F1' : 'text.secondary',
                        fontSize: '0.875rem'
                      }}
                    >
                      Preview
                    </Typography>
                  </Box>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Verification
                  </Typography>
                    
                  </Box>
                </Box>
                <IconButton 
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleVerificationExpand(e);
                  }}
                  sx={{ color: '#6366F1' }}
                >
                  {verificationExpanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                </IconButton>
              </Box>
              
              <Collapse in={verificationExpanded}>
                <Box sx={{ mt: 2 }}>
                  <Stack spacing={1}>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={verificationFields.email}
                            onChange={() => handleVerificationFieldChange('email')}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1'
                              }
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Email</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={verificationFields.phone}
                            onChange={() => handleVerificationFieldChange('phone')}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1'
                              }
                            }}
                          />
                        }
                        onClick={(e) => e.stopPropagation()}
                        label={
                          <Typography variant="body2">Phone</Typography>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={verificationFields.livenessGesture}
                            onChange={() => handleVerificationFieldChange('livenessGesture')}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1'
                              }
                            }}
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2">
                              Liveness (Gesture)
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Verify user presence with head movements
                            </Typography>
                          </Box>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={verificationFields.staticFaceMatch}
                            onChange={() => handleVerificationFieldChange('staticFaceMatch')}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1'
                              }
                            }}
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2">
                              Static Face Match
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Simple face photo verification
                            </Typography>
                          </Box>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={verificationFields.utilityBills}
                            onChange={() => handleVerificationFieldChange('utilityBills')}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1'
                              }
                            }}
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2">
                              Utility Bills
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Upload utility bills for address verification
                            </Typography>
                          </Box>
                        }
                      />
                    </Box>
                  </Stack>
                </Box>
              </Collapse>
            </Paper>

            {/* Application Section */}
            <Paper 
              sx={{ 
                p: 2, 
                borderRadius: 2,
                border: '2px solid',
                borderColor: selectedSection === 'application' ? '#6366F1' : 'transparent',
                transition: 'border-color 0.2s ease',
                cursor: 'pointer'
              }}
              onClick={() => handleSectionSelect('application')}
            >
              <Box 
                sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  cursor: 'pointer',
                  '&:hover': {
                    opacity: 0.8
                  }
                }}
                onClick={handleApplicationExpand}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      px: 2,
                      py: 1,
                      borderRadius: 2,
                      bgcolor: selectedSection === 'application' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(0, 0, 0, 0.04)',
                      border: '1px solid',
                      borderColor: selectedSection === 'application' ? '#6366F1' : 'divider',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: 'rgba(99, 102, 241, 0.1)',
                        borderColor: '#6366F1',
                        transform: 'translateY(-1px)',
                        boxShadow: '0 2px 8px rgba(99, 102, 241, 0.15)'
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSectionSelect('application');
                    }}
                  >
                    <Checkbox 
                      checked={selectedSection === 'application'}
                      onChange={() => handleSectionSelect('application')}
                      onClick={(e) => e.stopPropagation()}
                      sx={{
                        color: '#6366F1',
                        '&.Mui-checked': {
                          color: '#6366F1',
                        },
                        p: 0,
                        mr: 0.5
                      }}
                    />
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: 500,
                        color: selectedSection === 'application' ? '#6366F1' : 'text.secondary',
                        fontSize: '0.875rem'
                      }}
                    >
                      Preview
                    </Typography>
                  </Box>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Application
                  </Typography>
                    
                  </Box>
                </Box>
                <IconButton 
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApplicationExpand(e);
                  }}
                  sx={{ color: '#6366F1' }}
                >
                  {applicationExpanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                </IconButton>
              </Box>
              
              <Collapse in={applicationExpanded}>
                <Box sx={{ mt: 2 }}>
                  <Stack spacing={1}>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={applicationSettings.showTopBarColor}
                            onChange={(e) => handleApplicationFieldChange('showTopBarColor', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        label={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2">Top Bar Color</Typography>
                            {applicationSettings.showTopBarColor && (
                              <Box
                                onClick={(e) => handleColorPickerClick(e, 'topBar')}
                                sx={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: 1,
                                  bgcolor: applicationSettings.topBarColor,
                                  border: '2px solid white',
                                  boxShadow: '0 0 0 1px rgba(0,0,0,0.1)',
                                  cursor: 'pointer'
                                }}
                              />
                            )}
                          </Box>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={applicationSettings.showButtonColor}
                            onChange={(e) => handleApplicationFieldChange('showButtonColor', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        label={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2">Button Color</Typography>
                            {applicationSettings.showButtonColor && (
                              <Box
                                onClick={(e) => handleColorPickerClick(e, 'button')}
                                sx={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: 1,
                                  bgcolor: applicationSettings.buttonColor,
                                  border: '2px solid white',
                                  boxShadow: '0 0 0 1px rgba(0,0,0,0.1)',
                                  cursor: 'pointer'
                                }}
                              />
                            )}
                          </Box>
                        }
                      />
                    </Box>
                    <Box
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        p: 1.5,
                        '&:hover': {
                          borderColor: '#6366F1',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={applicationSettings.showCustomMessage}
                            onChange={(e) => handleApplicationFieldChange('showCustomMessage', e as unknown as React.MouseEvent)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{
                              color: '#6366F1',
                              '&.Mui-checked': {
                                color: '#6366F1',
                              },
                            }}
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2">Custom Message</Typography>
                          </Box>
                        }
                      />
                      {applicationSettings.showCustomMessage && (
                        <TextField
                          fullWidth
                          size="small"
                          value={applicationSettings.customMessage}
                          onChange={(e) => setApplicationSettings(prev => ({
                            ...prev,
                            customMessage: e.target.value
                          }))}
                          onClick={(e) => e.stopPropagation()}
                          sx={{ mt: 1 }}
                        />
                      )}
                    </Box>
                  </Stack>
                </Box>
              </Collapse>

              <Popover
                open={!!colorPickerAnchor.element}
                anchorEl={colorPickerAnchor.element}
                onClose={handleColorPickerClose}
                onClick={(e) => e.stopPropagation()}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'left',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'left',
                }}
                sx={{
                  '& .chrome-picker': {
                    boxShadow: 'none !important',
                    border: '1px solid',
                    borderColor: 'divider',
                  }
                }}
              >
                <Box onClick={(e) => e.stopPropagation()}>
                  <ChromePicker
                    color={colorPickerAnchor.type === 'topBar' ? applicationSettings.topBarColor : applicationSettings.buttonColor}
                    onChange={(color) => handleColorChange(color, colorPickerAnchor.type!)}
                  />
                </Box>
              </Popover>
            </Paper>
          </Stack>
        </Box>

        {/* Right Side - Preview */}
        <Box sx={{ 
          flex: 1, 
          bgcolor: 'background.default', 
          borderRadius: 2, 
          p: 3,
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(99, 102, 241, 0.02) 100%)',
        }}>
          <Box sx={{ 
            bgcolor: 'background.paper', 
            borderRadius: 2, 
            p: 4, 
            height: '600px',
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            position: 'relative',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: applicationSettings.showTopBarColor 
                ? applicationSettings.topBarColor 
                : 'linear-gradient(90deg, #6366F1 0%, #4F46E5 100%)',
              borderTopLeftRadius: '8px',
              borderTopRightRadius: '8px',
            }
          }}>
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              mb: 4,
              gap: 2
            }}>
              <Typography variant="h6" sx={{ 
                fontWeight: 600,
                background: 'linear-gradient(90deg, #6366F1 0%, #4F46E5 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
                Preview
              </Typography>
              <Box sx={{ 
                height: '6px', 
                width: '6px', 
                borderRadius: '50%', 
                bgcolor: '#10B981',
                boxShadow: '0 0 12px rgba(16, 185, 129, 0.4)'
              }} />
            </Box>
            <Box sx={{ 
              maxWidth: 600, 
              mx: 'auto',
              height: 'calc(100% - 60px)',
              overflowY: 'auto',
              '&::-webkit-scrollbar': {
                width: '8px',
              },
              '&::-webkit-scrollbar-track': {
                background: 'transparent',
              },
              '&::-webkit-scrollbar-thumb': {
                background: '#D1D5DB',
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb:hover': {
                background: '#9CA3AF',
              },
              display: 'flex',
              flexDirection: 'column',
              position: 'relative'
            }}>
              <Box sx={{ 
                flex: 1,
                position: 'relative',
                '&::after': !selectedSection ? {
                  content: '""',
                  position: 'absolute',
                  inset: '-20px',
                  border: '2px dashed',
                  borderColor: 'divider',
                  borderRadius: '8px',
                  opacity: 0.5,
                  pointerEvents: 'none'
                } : {}
              }}>
                {selectedSection === 'userData' && (
                  <UserDataPreview fields={userDataFields} />
                )}
                {selectedSection === 'governmentData' && (
                  <GovernmentDataPreview 
                    fields={governmentDataFields} 
                    currentIndex={currentDocIndex}
                  />
                )}
                {selectedSection === 'verification' && (
                  <VerificationPreview 
                    fields={verificationFields} 
                    verificationState={verificationState}
                    setVerificationState={setVerificationState}
                  />
                )}
                {selectedSection === 'application' && (
                  <Box>
                    {/* Welcome message at the top */}
                    <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500, mb: 4 }}>
                      {applicationSettings.showCustomMessage ? applicationSettings.customMessage : 'Welcome to our verification system'}
                    </Typography>
                    
                    <ApplicationPreview 
                      userDataFields={userDataFields}
                      governmentDataFields={governmentDataFields}
                      verificationFields={verificationFields}
                      verificationState={verificationState}
                      setVerificationState={setVerificationState}
                      currentDocIndex={currentDocIndex}
                    />

                    {/* Apply custom colors to buttons */}
                    <Box
                      component="style"
                      dangerouslySetInnerHTML={{
                        __html: `
                          .MuiButton-contained {
                            background-color: ${applicationSettings.showButtonColor ? applicationSettings.buttonColor : '#6366F1'} !important;
                            color: ${applicationSettings.showButtonColor ? 
                              getContrastTextColor(applicationSettings.buttonColor) : 
                              '#FFFFFF'} !important;
                          }
                          .MuiButton-contained:hover {
                            background-color: ${applicationSettings.showButtonColor ? 
                              adjustColorBrightness(applicationSettings.buttonColor, -10) : 
                              '#4F46E5'} !important;
                          }
                          .MuiButton-contained.Mui-disabled {
                            background-color: ${applicationSettings.showButtonColor ? 
                              adjustColorBrightness(applicationSettings.buttonColor, 40) : 
                              'rgba(99, 102, 241, 0.12)'} !important;
                            color: ${applicationSettings.showButtonColor ? 
                              adjustColorBrightness(getContrastTextColor(applicationSettings.buttonColor), 40) : 
                              'rgba(99, 102, 241, 0.5)'} !important;
                          }
                        `
                      }}
                    />
                  </Box>
                )}
                {!selectedSection && (
                  <Typography 
                    color="text.secondary" 
                    textAlign="center" 
                    variant="h6"
                    sx={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: '100%',
                      opacity: 0.8
                    }}
                  >
                    Select a section to see its preview
                  </Typography>
                )}
              </Box>
              <Box sx={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                mt: 3,
                pt: 2,
                borderTop: '1px solid',
                borderColor: 'divider'
              }}>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  {selectedSection === 'governmentData' && currentDocIndex > 0 && (
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setCurrentDocIndex(currentDocIndex - 1);
                      }}
                      sx={{
                        color: '#6366F1',
                        borderColor: '#6366F1',
                        textTransform: 'none',
                        borderRadius: '8px',
                        px: 4,
                        '&:hover': {
                          borderColor: '#4F46E5',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      Back
                    </Button>
                  )}
                  {selectedSection === 'verification' && verificationState.currentStep > 0 && (
                    <Button
                      variant="outlined"
                      onClick={() => {
                        const activeSteps = Object.entries(verificationFields)
                          .filter(([, isActive]) => isActive)
                          .map(([field]) => field);
                        
                        const prevStep = activeSteps[verificationState.currentStep - 1];
                        setVerificationState(prev => ({
                          ...prev,
                          currentStep: prev.currentStep - 1,
                          emailStep: prevStep === 'email' ? 'input' : prev.emailStep,
                          phoneStep: prevStep === 'phone' ? 'input' : prev.phoneStep,
                          livenessStep: prevStep === 'livenessGesture' ? 'center' : prev.livenessStep
                        }));
                      }}
                      sx={{
                        color: '#6366F1',
                        borderColor: '#6366F1',
                        textTransform: 'none',
                        borderRadius: '8px',
                        px: 4,
                        '&:hover': {
                          borderColor: '#4F46E5',
                          bgcolor: 'rgba(99, 102, 241, 0.04)'
                        }
                      }}
                    >
                      Back
                    </Button>
                  )}
                </Box>
                {selectedSection && selectedSection !== 'application' && (
                  <Button
                    id={`next-${selectedSection}`}
                    variant="contained"
                    onClick={() => {
                      if (selectedSection === 'verification') {
                        const activeSteps = Object.entries(verificationFields)
                          .filter(([, isActive]) => isActive)
                          .map(([field]) => field);
                        
                        const currentStepIndex = verificationState.currentStep;
                        
                        if (currentStepIndex < activeSteps.length - 1) {
                          // Move to the next verification method
                          const nextStep = activeSteps[currentStepIndex + 1];
                          setVerificationState(prev => ({
                            ...prev,
                            currentStep: prev.currentStep + 1,
                            // Reset states based on the next step
                            emailStep: nextStep === 'email' ? 'input' : prev.emailStep,
                            phoneStep: nextStep === 'phone' ? 'input' : prev.phoneStep,
                            livenessStep: nextStep === 'livenessGesture' ? 'center' : prev.livenessStep
                          }));
                        }
                      } else {
                        handleNextSection();
                      }
                    }}
                    sx={{
                      bgcolor: '#6366F1',
                      textTransform: 'none',
                      borderRadius: '8px',
                      px: 4,
                      boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: '#4F46E5',
                        transform: 'translateY(-1px)',
                        boxShadow: '0 6px 16px rgba(99, 102, 241, 0.3)',
                      }
                    }}
                  >
                    Next
                  </Button>
                )}
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
} 

// Add this component near other preview components
const ApplicationPreview = ({
  userDataFields,
  governmentDataFields,
  verificationFields,
  verificationState,
  setVerificationState,
  currentDocIndex
}: {
  userDataFields: UserDataFields;
  governmentDataFields: GovernmentDataFields;
  verificationFields: VerificationFields;
  verificationState: VerificationState;
  setVerificationState: React.Dispatch<React.SetStateAction<VerificationState>>;
  currentDocIndex: number;
}) => {
  const [currentPage, setCurrentPage] = useState(0);
  
  // Build the sequence of pages
  const pages: PageConfig[] = [];
  
  // Add User Data if configured
  if (Object.values(userDataFields).some(field => field)) {
    pages.push({ type: 'userData', fields: userDataFields });
  }
  
  // Add Government Data if configured
  if (Object.values(governmentDataFields).some(field => field)) {
    pages.push({ type: 'governmentData', fields: governmentDataFields });
  }
  
  // Add Verification steps if configured
  if (Object.values(verificationFields).some(field => field)) {
    pages.push({ type: 'verification', fields: verificationFields });
  }

  if (pages.length === 0) {
    return (
      <Typography 
        color="text.secondary" 
        textAlign="center" 
        variant="h6"
        sx={{ opacity: 0.8 }}
      >
        Configure verification steps to preview
      </Typography>
    );
  }

  const page = pages[currentPage];

  const handleNext = () => {
    if (currentPage < pages.length - 1) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1);
    }
  };
  
  return (
    <>
      {/* Render current page */}
      {page.type === 'userData' && (
        <UserDataPreview fields={page.fields as UserDataFields} />
      )}
      {page.type === 'governmentData' && (
        <GovernmentDataPreview 
          fields={page.fields as GovernmentDataFields}
          currentIndex={currentDocIndex}
        />
      )}
      {page.type === 'verification' && (
        <VerificationPreview 
          fields={page.fields as VerificationFields}
          verificationState={verificationState}
          setVerificationState={setVerificationState}
        />
      )}

      {/* Navigation buttons */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        mt: 3,
        pt: 2,
        borderTop: '1px solid',
        borderColor: 'divider'
      }}>
        {currentPage > 0 && (
          <Button
            variant="outlined"
            onClick={handleBack}
            sx={{
              color: '#6366F1',
              borderColor: '#6366F1',
              textTransform: 'none',
              borderRadius: '8px',
              px: 4,
              '&:hover': {
                borderColor: '#4F46E5',
                bgcolor: 'rgba(99, 102, 241, 0.04)'
              }
            }}
          >
            Back
          </Button>
        )}
        {currentPage < pages.length - 1 && (
          <Button
            variant="contained"
            onClick={handleNext}
            sx={{
              bgcolor: '#6366F1',
              textTransform: 'none',
              borderRadius: '8px',
              px: 4,
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)',
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: '#4F46E5',
                transform: 'translateY(-1px)',
                boxShadow: '0 6px 16px rgba(99, 102, 241, 0.3)',
              }
            }}
          >
            Next
          </Button>
        )}
      </Box>

      {/* Progress indicator */}
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'center',
        mt: 3,
        gap: 1
      }}>
        {pages.map((_, index) => (
          <Box
            key={index}
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: index === currentPage ? '#6366F1' : '#E5E7EB',
              transition: 'all 0.2s ease'
            }}
          />
        ))}
      </Box>
    </>
  );
};