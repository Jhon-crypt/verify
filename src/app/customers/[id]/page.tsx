'use client';

import { Box, Paper, Typography, Avatar, Chip, IconButton, Button, Card, CardMedia, Stack, CircularProgress, Alert, Grid } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import MapIcon from '@mui/icons-material/Map';
import VerifiedIcon from '@mui/icons-material/Verified';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useApiClient } from '@/hooks/useApiClient';
import { useAuth } from '@/lib/auth';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';

// Add types at the top of the file
type LivenessPosition = 'left' | 'center' | 'right';

interface LivenessCheck {
  status: string;
  verifiedAt: string;
  activeCheck: {
    positions?: Record<LivenessPosition, string>;
    status: string;
    score: number;
    qualityScore?: number;
  };
  passiveCheck: {
    image?: string;
    status: string;
    score: number;
    qualityScore?: number;
  };
  checks?: any[];
  files?: Array<{
    file_type: string;
    file_path: string;
  }>;
}

interface CustomerDetails {
  id: string;
  name: string;
  avatar?: string;
  joinedDate: string;
  status: string;
  phone: string;
  primaryEmail: string;
  dateOfBirth?: string;
  gender?: string;
  nationality?: string;
  language: string;
  timezone: string;
  verificationLevel?: string;
  overallScore?: number;
  verifiedAt?: string;
  externalId?: string;
  metadata?: Record<string, unknown>;
  bvnData?: {
    bvn: string;
    first_name: string;
    last_name: string;
    middle_name?: string;
    gender: string;
    date_of_birth: string;
    phone_number1: string;
    verification_provider: string;
    verification_timestamp: string;
    verified_at: string;
    status: string;
    verification_score: number;
  };
  governmentData: Array<{
    id: string;
    type: string;
    documentNumber: string;
    uploadDate: string;
    status: string;
    image: string;
    backImage?: string;
    issueDate: string;
    expiryDate: string;
    issuingAuthority: string;
    documentType: string;
    additionalDetails: Record<string, unknown>;
    verificationScore?: number;
    extractedData?: Record<string, unknown>;
    qualityChecks?: Record<string, unknown>;
    securityChecks?: Record<string, unknown>;
    sessionId?: string;
  }>;
  addresses: Array<{
    id: string;
    type: string;
    address: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    area?: string;
    isVerified?: boolean;
    verificationMethod?: string;
    verifiedAt?: string;
  }>;
  verificationSessions?: Array<{
    id: string;
    token: string;
    externalReference?: string;
    status: string;
    method?: string;
    score?: number;
    startedAt: string;
    completedAt?: string;
    expiresAt?: string;
    resultData?: Record<string, unknown>;
  }>;
  livenessCheck: LivenessCheck;
  faceMatches?: Array<{
    id: string;
    type: string;
    status: string;
    confidenceScore?: number;
    similarityScore?: number;
    result?: Record<string, unknown>;
    processedAt?: string;
    createdAt: string;
  }>;
  verificationHistory?: Array<{
    id: string;
    type: string;
    status: string;
    score?: number;
    method?: string;
    provider?: string;
    referenceId?: string;
    resultData?: Record<string, unknown>;
    failureReasons?: string[];
    notes?: string;
    createdAt: string;
  }>;
  verificationResult?: {
    overall_score?: number;
    matches?: {
      face_match?: {
        score?: number;
        status?: string;
      };
      document_match?: {
        score?: number;
        status?: string;
      };
      liveness_check?: {
        score?: number;
        status?: string;
      };
      personal_info?: {
        score?: number;
        status?: string;
      };
    };
  };
}

// Fix the any type
interface MetadataValue {
  key: string;
  value: string | number | boolean | null | Record<string, unknown>;
}

const getStatusChipStyles = (status: string) => {
  switch (status) {
    case 'verified':
      return {
        bgcolor: 'rgba(34, 197, 94, 0.1)',
        color: '#22C55E',
        borderRadius: '16px',
        border: '1px solid rgba(34, 197, 94, 0.2)',
        textTransform: 'capitalize',
        height: '28px',
        '& .MuiChip-icon': {
          color: '#22C55E',
          fontSize: '16px'
        }
      };
    case 'failed':
      return {
        bgcolor: 'rgba(239, 68, 68, 0.1)',
        color: '#EF4444',
        borderRadius: '16px',
        border: '1px solid rgba(239, 68, 68, 0.2)',
        textTransform: 'capitalize',
        height: '28px',
        '& .MuiChip-icon': {
          color: '#EF4444',
          fontSize: '16px'
        }
      };
    case 'pending':
      return {
        bgcolor: 'rgba(234, 179, 8, 0.1)',
        color: '#EAB308',
        borderRadius: '16px',
        border: '1px solid rgba(234, 179, 8, 0.2)',
        textTransform: 'capitalize',
        height: '28px',
        '& .MuiChip-icon': {
          color: '#EAB308',
          fontSize: '16px'
        }
      };
    default:
      return {};
  }
};

const AddressMap = dynamic(() => import('@/components/AddressMap'), {
  ssr: false,
  loading: () => (
    <Box sx={{ 
      height: '200px',
      width: '100%',
      bgcolor: '#f8fafc',
      borderRadius: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      mt: 2
    }}>
      <Typography color="text.secondary">Loading map...</Typography>
    </Box>
  )
});

// Helper function to get color based on score
const getScoreColor = (score: number) => {
  if (score === 100) return '#22C55E'; // Green for 100%
  if (score === 0) return '#EF4444'; // Red for 0%
  return '#EAB308'; // Yellow/amber for partial scores
};

// Helper function to get background color based on score
const getScoreBgColor = (score: number) => {
  if (score === 100) return '#F6FEF9'; // Green background
  if (score === 0) return '#FEF2F2'; // Red background
  return '#FFFBEB'; // Yellow background for partial scores
};

// Helper function to get chip background color based on score
const getChipBgColor = (score: number) => {
  if (score === 100) return 'rgba(34, 197, 94, 0.1)'; // Green chip background
  if (score === 0) return 'rgba(239, 68, 68, 0.1)'; // Red chip background
  return 'rgba(234, 179, 8, 0.1)'; // Yellow chip background for partial scores
};

export default function CustomerDetails() {
  const router = useRouter();
  const params = useParams();
  const { get } = useApiClient();
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated && params.id) {
      fetchCustomerDetails();
    }
  }, [params.id, authLoading, isAuthenticated, get]);

  const fetchCustomerDetails = async () => {
    if (authLoading || !isAuthenticated) {
      console.log('Skipping fetch - auth loading:', authLoading, 'authenticated:', isAuthenticated);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching customer details with auth...');
      const { data, error: apiError } = await get<{
        success: boolean;
        customer: CustomerDetails;
        message?: string;
      }>(`/api/customers/${params.id}`);
      
      if (apiError) {
        setError(apiError);
        return;
      }
      
      if (data.success && data.customer) {
        console.log('Customer Details:', JSON.stringify(data.customer, null, 2));
        console.log('BVN Data:', JSON.stringify(data.customer.bvnData, null, 2));
        
        // Also fetch liveness check files
        const { data: livenessFiles, error: livenessError } = await get<{
          success: boolean;
          files: Array<{
            file_type: string;
            file_path: string;
          }>;
        }>(`/api/customers/${params.id}/liveness-files`);

        if (!livenessError && livenessFiles?.files) {
          data.customer.livenessCheck.files = livenessFiles.files;
        }

        setCustomerDetails(data.customer);
      } else {
        setError(data.message || 'Failed to fetch customer details');
      }
    } catch (e) {
      setError('An error occurred while loading customer details');
      console.error('Error fetching customer details:', e);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (authLoading) {
    return (
      <Box sx={{ 
        width: '100%',
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 },
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading authentication...</Typography>
      </Box>
    );
  }

  if (!isAuthenticated) {
    return (
      <Box sx={{ 
        width: '100%',
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 },
      }}>
        <Alert severity="warning">Authentication required. Please log in to view customer details.</Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ 
        width: '100%',
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 },
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading customer details...</Typography>
      </Box>
    );
  }

  if (error || !customerDetails) {
    return (
      <Box sx={{ 
        width: '100%',
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 },
      }}>
        <Alert severity="error">{error || 'Customer details not found'}</Alert>
      </Box>
    );
  }

  const metadataItems = Object.entries(customerDetails.metadata || {}).map(([key, value]): MetadataValue => ({
    key,
    value
  }));

  return (
    <Box sx={{ 
      width: '100%',
      p: { xs: 2, sm: 2, md: 3 },
      mt: { xs: '64px', md: 0 },
    }}>
      {/* Header with back button */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <IconButton 
          onClick={() => router.back()}
          sx={{ 
            bgcolor: 'background.paper',
            '&:hover': { bgcolor: 'action.hover' }
          }}
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" sx={{ 
          fontWeight: 600,
          color: 'text.primary',
          opacity: 1
        }}>
          Customer Details
        </Typography>
      </Box>

      {/* Profile Section */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Typography variant="h6">Your profile</Typography>
          <Typography variant="body2" color="text.secondary">
            Joined {customerDetails.joinedDate}
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Profile Header */}
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 3 }}>
              <Avatar 
              src={customerDetails.avatar || 
                customerDetails?.livenessCheck?.files?.find(f => 
                  f.file_type === 'center_pose' || 
                  f.file_type === 'face_center_view'
                )?.file_path ||
                customerDetails?.livenessCheck?.files?.find(f => 
                  f.file_type === 'right_pose'
                )?.file_path ||
                customerDetails?.livenessCheck?.files?.find(f => 
                  f.file_type === 'left_pose'
                )?.file_path
              }
                alt={customerDetails.name}
                sx={{ 
                width: 100, 
                height: 100,
                  border: '4px solid #fff',
                  boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)'
                }}
            >
              {customerDetails.name?.charAt(0).toUpperCase()}
            </Avatar>

            <Box sx={{ flex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>{customerDetails.name}</Typography>
                {customerDetails.status === 'verified' && (
                  <Chip
                    icon={<CheckCircleIcon />}
                    label="verified"
                    size="small"
                    sx={getStatusChipStyles('verified')}
                  />
                )}
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <LocationOnIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  <Typography color="text.secondary">
                    {customerDetails.addresses && customerDetails.addresses.length > 0 
                      ? customerDetails.addresses[0].address 
                      : 'No address provided'
                    }
                  </Typography>
                </Box>

              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 2,
                  maxWidth: '600px',
                  lineHeight: 1.6
                }}
              >
                Customer verification status: {customerDetails.status}
                {customerDetails.verificationLevel && ` • Verification Level: ${customerDetails.verificationLevel}`}
              </Typography>

              {/* Stats Row */}
              <Box sx={{ 
                display: 'flex', 
                gap: 4,
                pt: 2,
                borderTop: '1px solid',
                borderColor: 'divider'
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <EmailIcon sx={{ fontSize: 20, color: 'primary.main' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">Email</Typography>
                    <Typography variant="body1">{customerDetails.primaryEmail}</Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PhoneIcon sx={{ fontSize: 20, color: 'primary.main' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">Phone</Typography>
                    <Typography variant="body1">{customerDetails.phone || 'Not provided'}</Typography>
                  </Box>
                </Box>

                {customerDetails.dateOfBirth && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CalendarTodayIcon sx={{ fontSize: 20, color: 'primary.main' }} />
                    <Box>
                      <Typography variant="body2" color="text.secondary">Date of Birth</Typography>
                      <Typography variant="body1">{new Date(customerDetails.dateOfBirth).toLocaleDateString()}</Typography>
                    </Box>
                  </Box>
                )}
              </Box>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Verification Results Section */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>Verification Results</Typography>
        
        <Box sx={{ 
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(6, 1fr)' },
          gap: 2
        }}>
          {/* Overall Score */}
          <Box sx={{ 
            p: 3,
            borderRadius: 2,
            bgcolor: '#F8F7FF',
            display: 'flex',
            flexDirection: 'column',
            gap: 1
          }}>
            <Box sx={{ 
              width: '100%',
              height: 4,
              bgcolor: '#6366F1',
              borderRadius: 2,
              mb: 1
            }} />
            <Typography variant="h6" sx={{ color: '#1E293B' }}>Overall Score</Typography>
            <Typography variant="h4" sx={{ color: '#6366F1', fontWeight: 600 }}>
              {customerDetails.verificationResult?.overall_score || 0}%
            </Typography>
            <Chip 
              label={customerDetails.verificationResult?.overall_score === 100 ? 'verified' : 'pending'}
              size="small"
              sx={{ 
                bgcolor: 'rgba(99, 102, 241, 0.1)',
                color: '#6366F1',
                alignSelf: 'flex-start',
                mt: 1
              }}
            />
          </Box>

          {/* Face Match */}
          <Box sx={{ 
            p: 3,
            borderRadius: 2,
            bgcolor: getScoreBgColor(customerDetails.verificationResult?.matches?.face_match?.score || 0),
            display: 'flex',
            flexDirection: 'column',
            gap: 1
          }}>
            <Box sx={{ 
              width: '100%',
              height: 4,
              bgcolor: getScoreColor(customerDetails.verificationResult?.matches?.face_match?.score || 0),
              borderRadius: 2,
              mb: 1
            }} />
            <Typography variant="h6" sx={{ color: '#1E293B' }}>Face Match</Typography>
            <Typography variant="h4" sx={{ color: getScoreColor(customerDetails.verificationResult?.matches?.face_match?.score || 0), fontWeight: 600 }}>
              {customerDetails.verificationResult?.matches?.face_match?.score || 0}%
            </Typography>
            <Chip 
              label={customerDetails.verificationResult?.matches?.face_match?.status || 'pending'}
              size="small"
            sx={{ 
                bgcolor: getChipBgColor(customerDetails.verificationResult?.matches?.face_match?.score || 0),
                color: getScoreColor(customerDetails.verificationResult?.matches?.face_match?.score || 0),
                alignSelf: 'flex-start',
                mt: 1
              }}
            />
          </Box>

          {/* Document Match */}
          <Box sx={{ 
            p: 3,
            borderRadius: 2,
            bgcolor: getScoreBgColor(customerDetails.verificationResult?.matches?.document_match?.score || 0),
              display: 'flex',
            flexDirection: 'column',
            gap: 1
          }}>
            <Box sx={{ 
              width: '100%',
              height: 4,
              bgcolor: getScoreColor(customerDetails.verificationResult?.matches?.document_match?.score || 0),
              borderRadius: 2,
              mb: 1
            }} />
            <Typography variant="h6" sx={{ color: '#1E293B' }}>Document Match</Typography>
            <Typography variant="h4" sx={{ color: getScoreColor(customerDetails.verificationResult?.matches?.document_match?.score || 0), fontWeight: 600 }}>
              {customerDetails.verificationResult?.matches?.document_match?.score || 0}%
            </Typography>
            <Chip 
              label={customerDetails.verificationResult?.matches?.document_match?.status || 'pending'}
              size="small"
              sx={{ 
                bgcolor: getChipBgColor(customerDetails.verificationResult?.matches?.document_match?.score || 0),
                color: getScoreColor(customerDetails.verificationResult?.matches?.document_match?.score || 0),
                alignSelf: 'flex-start',
                mt: 1
              }}
            />
          </Box>

          {/* Liveness Check */}
            <Box sx={{ 
            p: 3,
            borderRadius: 2,
            bgcolor: getScoreBgColor(customerDetails.verificationResult?.matches?.liveness_check?.score || 0),
              display: 'flex',
            flexDirection: 'column',
            gap: 1
          }}>
            <Box sx={{ 
              width: '100%',
              height: 4,
              bgcolor: getScoreColor(customerDetails.verificationResult?.matches?.liveness_check?.score || 0),
              borderRadius: 2,
              mb: 1
            }} />
            <Typography variant="h6" sx={{ color: '#1E293B' }}>Liveness Check</Typography>
            <Typography variant="h4" sx={{ color: getScoreColor(customerDetails.verificationResult?.matches?.liveness_check?.score || 0), fontWeight: 600 }}>
              {customerDetails.verificationResult?.matches?.liveness_check?.score || 0}%
                </Typography>
                  <Chip
              label={customerDetails.verificationResult?.matches?.liveness_check?.status || 'pending'}
                    size="small"
              sx={{ 
                bgcolor: getChipBgColor(customerDetails.verificationResult?.matches?.liveness_check?.score || 0),
                color: getScoreColor(customerDetails.verificationResult?.matches?.liveness_check?.score || 0),
                alignSelf: 'flex-start',
                mt: 1
              }}
                  />
                </Box>

          {/* Personal Info */}
          <Box sx={{ 
            p: 3,
            borderRadius: 2,
            bgcolor: getScoreBgColor(customerDetails.verificationResult?.matches?.personal_info?.score || 0),
            display: 'flex',
            flexDirection: 'column',
            gap: 1
          }}>
            <Box sx={{ 
              width: '100%',
              height: 4,
              bgcolor: getScoreColor(customerDetails.verificationResult?.matches?.personal_info?.score || 0),
              borderRadius: 2,
              mb: 1
            }} />
            <Typography variant="h6" sx={{ color: '#1E293B' }}>Personal Info</Typography>
            <Typography variant="h4" sx={{ color: getScoreColor(customerDetails.verificationResult?.matches?.personal_info?.score || 0), fontWeight: 600 }}>
              {customerDetails.verificationResult?.matches?.personal_info?.score || 0}%
                </Typography>
            <Chip 
              label={customerDetails.verificationResult?.matches?.personal_info?.status || 'pending'}
              size="small"
              sx={{ 
                bgcolor: getChipBgColor(customerDetails.verificationResult?.matches?.personal_info?.score || 0),
                color: getScoreColor(customerDetails.verificationResult?.matches?.personal_info?.score || 0),
                alignSelf: 'flex-start',
                mt: 1
              }}
            />
              </Box>

          {/* Address Check */}
          <Box sx={{ 
            p: 3,
            borderRadius: 2,
            bgcolor: getScoreBgColor(customerDetails.verificationResult?.matches?.address_check?.score || 0),
            display: 'flex',
            flexDirection: 'column',
            gap: 1
          }}>
            <Box sx={{ 
              width: '100%',
              height: 4,
              bgcolor: getScoreColor(customerDetails.verificationResult?.matches?.address_check?.score || 0),
              borderRadius: 2,
              mb: 1
            }} />
            <Typography variant="h6" sx={{ color: '#1E293B' }}>Address Check</Typography>
            <Typography variant="h4" sx={{ color: getScoreColor(customerDetails.verificationResult?.matches?.address_check?.score || 0), fontWeight: 600 }}>
              {customerDetails.verificationResult?.matches?.address_check?.score || 0}%
            </Typography>
            <Chip 
              label={customerDetails.verificationResult?.matches?.address_check?.status || 'pending'}
              size="small"
              sx={{ 
                bgcolor: getChipBgColor(customerDetails.verificationResult?.matches?.address_check?.score || 0),
                color: getScoreColor(customerDetails.verificationResult?.matches?.address_check?.score || 0),
                alignSelf: 'flex-start',
                mt: 1
              }}
            />
          </Box>
        </Box>
      </Paper>

      {/* Government Documents Section */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>Government Documents</Typography>
        
        {/* BVN Details */}
        {customerDetails.bvnData && (
          <Box sx={{ mb: 3 }}>
            <Box sx={{ 
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2,
              p: 2,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.default'
            }}>
              <Box>
                <Box sx={{ 
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  mb: 2
                }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    BVN Details
                </Typography>
                  <Chip
                    label={customerDetails.bvnData.status}
                    size="small"
                    sx={{
                      bgcolor: 'rgba(34, 197, 94, 0.1)',
                      color: '#22C55E',
                      borderRadius: '16px',
                      border: '1px solid rgba(34, 197, 94, 0.2)',
                      textTransform: 'capitalize',
                      height: '28px'
                    }}
                  />
              </Box>

              <Box sx={{ 
                display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                gap: 2
              }}>
                <Box>
                    <Typography variant="body2" color="text.secondary">BVN Number</Typography>
                    <Typography variant="body1">{customerDetails.bvnData.bvn || 'Not provided'}</Typography>
                </Box>
                <Box>
                    <Typography variant="body2" color="text.secondary">Full Name</Typography>
                    <Typography variant="body1">
                      {`${customerDetails.bvnData.first_name} ${customerDetails.bvnData.middle_name || ''} ${customerDetails.bvnData.last_name}`.trim() || 'Not provided'}
                  </Typography>
                </Box>
                <Box>
                    <Typography variant="body2" color="text.secondary">Date of Birth</Typography>
                    <Typography variant="body1">{customerDetails.bvnData.date_of_birth || 'Not provided'}</Typography>
                </Box>
                <Box>
                    <Typography variant="body2" color="text.secondary">Phone Number</Typography>
                    <Typography variant="body1">{customerDetails.bvnData.phone_number1 || 'Not provided'}</Typography>
                </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Gender</Typography>
                    <Typography variant="body1">{customerDetails.bvnData.gender || 'Not provided'}</Typography>
              </Box>
            </Box>
              </Box>
            </Box>
          </Box>
        )}

        {customerDetails.governmentData && customerDetails.governmentData.length > 0 ? (
          customerDetails.governmentData.map((doc, index) => (
            <Card 
            key={doc.id} 
              sx={{ 
                display: 'flex',
                borderRadius: 2,
                overflow: 'hidden',
                bgcolor: 'background.default',
                boxShadow: 'none',
                border: '1px solid',
                borderColor: 'divider',
              mb: index < customerDetails.governmentData.length - 1 ? 2 : 0
              }}
            >
              <Box sx={{ 
                width: '45%',
                p: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: '#f8fafc',
                position: 'relative',
                '&::after': {
                  content: '""',
                  display: 'block',
                  paddingBottom: '50%', // 2:1 aspect ratio (300x150)
                }
              }}>
                <CardMedia
                  component="img"
                  sx={{ 
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '85%',
                    height: '70%',
                    objectFit: 'contain',
                    borderRadius: '8px',
                  }}
                  image={doc.image}
                  alt={doc.type}
                />
              </Box>
              <Box sx={{ 
                flex: 1,
                p: 3,
                bgcolor: '#fff',
                display: 'flex',
                flexDirection: 'column',
                gap: 2
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Chip 
                    label={doc.type}
                    size="small"
                    sx={{ 
                      bgcolor: 'rgba(99, 102, 241, 0.08)',
                      color: '#6366F1',
                      borderRadius: '16px',
                      fontSize: '0.875rem',
                    }}
                  />
                  {doc.status === 'verified' && (
                    <Chip
                      icon={<CheckCircleIcon />}
                      label="verified"
                      size="small"
                      sx={{
                        bgcolor: 'rgba(34, 197, 94, 0.1)',
                        color: '#22C55E',
                        borderRadius: '16px',
                        fontSize: '0.875rem',
                        '& .MuiChip-icon': { 
                          color: '#22C55E',
                          fontSize: '16px'
                        }
                      }}
                    />
                  )}
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                  <UploadFileIcon sx={{ 
                    color: '#6366F1',
                    opacity: 0.8,
                    fontSize: 24,
                    mt: 0.5
                  }} />
                  <Box>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 600,
                        color: '#1e2f8d',
                        fontSize: '1.25rem',
                        mb: 0.5
                      }}
                    >
                      {doc.documentNumber}
                    </Typography>
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        color: '#64748b',
                        fontSize: '0.875rem'
                      }}
                    >
                      Uploaded on {formatDate(doc.uploadDate)}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ 
                  mt: 1,
                  pt: 2,
                  borderTop: '1px solid',
                  borderColor: 'divider',
                }}>
                  <Typography 
                    variant="subtitle2" 
                    sx={{ 
                      color: '#1e2f8d',
                      mb: 1.5,
                      fontWeight: 600
                    }}
                  >
                    Document Details
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        Document Type
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {doc.documentType}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        Issuing Authority
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {doc.issuingAuthority}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        Issue Date
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatDate(doc.issueDate)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        Expiry Date
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatDate(doc.expiryDate)}
                      </Typography>
                    </Box>
                    {doc.additionalDetails && Object.entries(doc.additionalDetails).map(([key, value]) => (
                      <Box key={key}>
                        <Typography variant="caption" sx={{ color: '#64748b' }}>
                          {key.split(/(?=[A-Z])/).join(' ')}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {typeof value === 'string' ? value : JSON.stringify(value)}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            </Card>
          ))
        ) : (
          <Typography color="text.secondary">
            No government documents uploaded yet
          </Typography>
        )}
      </Paper>

      {/* Address Section */}
      {customerDetails.addresses && customerDetails.addresses.length > 0 && (
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>Address</Typography>
          {customerDetails.addresses.map((address) => {
            // Construct full address string
            const addressParts = [
              address.address,
              address.city,
              address.state,
              address.country
            ].filter(Boolean);
            const fullAddress = addressParts.join(', ');

            return (
              <Box key={address.id}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {address.type}
                  </Typography>
                  {address.isVerified && (
                <Chip 
                      label="Verified"
                  size="small"
                  sx={{ 
                  bgcolor: 'rgba(34, 197, 94, 0.1)',
                  color: '#22C55E',
                        borderRadius: '16px',
                        border: '1px solid rgba(34, 197, 94, 0.2)',
                        textTransform: 'capitalize',
                        height: '28px'
                      }}
                    />
                  )}
                </Box>
                <Typography variant="body1" sx={{ mb: 2 }}>
                    {address.address}
                  {address.addressLine2 && (
                    <>
                      <br />
                      {address.addressLine2}
                    </>
                  )}
                  {address.city && `, ${address.city}`}
                  {address.state && `, ${address.state}`}
                  {address.postalCode && ` ${address.postalCode}`}
                  {address.country && `, ${address.country}`}
                  </Typography>
                <AddressMap address={fullAddress} />
                </Box>
            );
          })}
      </Paper>
      )}

      {/* Liveness Check Section */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CameraAltIcon /> Liveness Check
          </Typography>
          
        </Box>

        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
          {/* Face center view */}
          <Card sx={{ width: 300 }}>
            <CardMedia
              component="img"
              height="200"
              image={customerDetails?.livenessCheck?.files?.find(f => 
                f.file_type === 'center_pose' || 
                f.file_type === 'face_center_view'
              )?.file_path || '/placeholder.png'}
              alt="Face center view"
              sx={{ objectFit: 'cover' }}
            />
            <Box sx={{ p: 2 }}>
              <Typography variant="subtitle1">Face center view</Typography>
            </Box>
          </Card>

          {/* Face right view */}
          <Card sx={{ width: 300 }}>
            <CardMedia
              component="img"
              height="200"
              image={customerDetails?.livenessCheck?.files?.find(f => 
                f.file_type === 'right_pose' || 
                f.file_type === 'face_right_view'
              )?.file_path || '/placeholder.png'}
              alt="Face right view"
              sx={{ objectFit: 'cover' }}
            />
            <Box sx={{ p: 2 }}>
              <Typography variant="subtitle1">Face right view</Typography>
            </Box>
          </Card>

          {/* Face left view */}
          <Card sx={{ width: 300 }}>
            <CardMedia
              component="img"
              height="200"
              image={customerDetails?.livenessCheck?.files?.find(f => 
                f.file_type === 'left_pose' || 
                f.file_type === 'face_left_view'
              )?.file_path || '/placeholder.png'}
              alt="Face left view"
              sx={{ objectFit: 'cover' }}
            />
            <Box sx={{ p: 2 }}>
              <Typography variant="subtitle1">Face left view</Typography>
            </Box>
          </Card>
        </Box>

        
      </Paper>
    </Box>
  );
} 