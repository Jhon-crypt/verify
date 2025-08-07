'use client';

import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Avatar,
  Chip,
  IconButton,
  Button,
  Card,
  CardContent,
  Stack,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import EmailIcon from '@mui/icons-material/Email';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import VerifiedIcon from '@mui/icons-material/Verified';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import FaceIcon from '@mui/icons-material/Face';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import WebhookIcon from '@mui/icons-material/Webhook';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useApiClient } from '@/hooks/useApiClient';

// Types
interface SessionDetails {
  id: string;
  sessionId: string;
  externalReference?: string;
  configurationId?: string;
  status: string;
  verificationMethod?: string;
  requiredChecks: string[];
  completedChecks: string[];
  overallScore?: number;
  confidenceScore?: number;
  riskScore?: number;
  faceMatchScore?: number;
  documentType?: string;
  documentCountry?: string;
  documentNumber?: string;
  livenessCheckStatus?: string;
  deviceInfo?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  geolocation?: Record<string, unknown>;
  startedAt?: string;
  completedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
  failureReasons: string[];
  warnings: string[];
  resultData?: Record<string, unknown>;
  webhookSentAt?: string;
  webhookResponse?: Record<string, unknown>;
  customer?: {
    id: string;
    externalId?: string;
    name: string;
    email: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    nationality?: string;
    language?: string;
    timezone?: string;
    avatarUrl?: string;
    status?: string;
    verificationLevel?: string;
    overallScore?: number;
    joinedDate?: string;
  };
  steps: Array<{
    id: string;
    type: string;
    name: string;
    status: string;
    score?: number;
    inputData?: Record<string, unknown>;
    outputData?: Record<string, unknown>;
    processingTimeMs?: number;
    retryCount?: number;
    startedAt?: string;
    completedAt?: string;
    errorCode?: string;
    errorMessage?: string;
    createdAt: string;
  }>;
  files: Array<{
    id: string;
    type: string;
    name?: string;
    size?: number;
    mimeType?: string;
    path?: string;
    uploadStatus: string;
    processingStatus: string;
    extractedData?: Record<string, unknown>;
    qualityScore?: number;
    qualityChecks?: Record<string, unknown>;
    createdAt: string;
  }>;
  webhooks: Array<{
    id: string;
    url: string;
    eventType: string;
    payload?: Record<string, unknown>;
    deliveryStatus: string;
    httpStatusCode?: number;
    responseBody?: string;
    retryCount?: number;
    createdAt: string;
    deliveredAt?: string;
  }>;
}

interface CustomerDetails {
  verificationResult?: {
    overall_score?: number;
    matches?: {
      face_match?: { score?: number; status?: string };
      document_match?: { score?: number; status?: string };
      liveness_check?: { score?: number; status?: string };
      personal_info?: { score?: number; status?: string };
    };
  };
}

const getStatusChipStyles = (status: string) => {
  const styles: { [key: string]: object } = {
    passed: {
      bgcolor: 'rgba(34, 197, 94, 0.1)',
      color: '#22C55E',
      borderColor: 'rgba(34, 197, 94, 0.2)',
      '& .MuiChip-icon': { color: '#22C55E' }
    },
    failed: {
      bgcolor: 'rgba(239, 68, 68, 0.1)',
      color: '#EF4444',
      borderColor: 'rgba(239, 68, 68, 0.2)',
      '& .MuiChip-icon': { color: '#EF4444' }
    },
    pending: {
      bgcolor: 'rgba(234, 179, 8, 0.1)',
      color: '#EAB308',
      borderColor: 'rgba(234, 179, 8, 0.2)',
      '& .MuiChip-icon': { color: '#EAB308' }
    },
    in_progress: {
      bgcolor: 'rgba(99, 102, 241, 0.1)',
      color: '#6366F1',
      borderColor: 'rgba(99, 102, 241, 0.2)',
      '& .MuiChip-icon': { color: '#6366F1' }
    },
    initiated: {
      bgcolor: 'rgba(99, 102, 241, 0.1)',
      color: '#6366F1',
      borderColor: 'rgba(99, 102, 241, 0.2)',
      '& .MuiChip-icon': { color: '#6366F1' }
    },
    expired: {
      bgcolor: 'rgba(148, 163, 184, 0.1)',
      color: '#64748B',
      borderColor: 'rgba(148, 163, 184, 0.2)',
      '& .MuiChip-icon': { color: '#64748B' }
    },
    cancelled: {
      bgcolor: 'rgba(148, 163, 184, 0.1)',
      color: '#64748B',
      borderColor: 'rgba(148, 163, 184, 0.2)',
      '& .MuiChip-icon': { color: '#64748B' }
    }
  };

  return {
    ...(styles[status] || styles.pending),
    height: '28px',
    fontSize: '0.875rem',
    borderRadius: '16px',
    textTransform: 'capitalize'
  };
};

const getStatusIcon = (status: string) => {
  const icons: { [key: string]: React.ReactElement } = {
    passed: <CheckCircleIcon fontSize="small" />,
    failed: <CancelIcon fontSize="small" />,
    pending: <AccessTimeIcon fontSize="small" />,
    in_progress: <AccessTimeIcon fontSize="small" />,
    initiated: <AccessTimeIcon fontSize="small" />,
    expired: <AccessTimeIcon fontSize="small" />,
    cancelled: <CancelIcon fontSize="small" />
  };
  return icons[status] || <AccessTimeIcon fontSize="small" />;
};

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

export default function SessionDetails() {
  const router = useRouter();
  const params = useParams();
  const { get } = useApiClient();
  const [sessionDetails, setSessionDetails] = useState<SessionDetails | null>(null);
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomerDetails = async (customerId: string) => {
    try {
      const { data, error } = await get<{
        success: boolean;
        customer: CustomerDetails;
        message?: string;
      }>(`/api/customers/${customerId}`);
      
      if (error || !data.success) {
        console.error('Failed to fetch customer details:', error || data.message);
        return;
      }

      setCustomerDetails(data.customer);
    } catch (err) {
      console.error('Error fetching customer details:', err);
    }
  };

    const fetchSessionDetails = async () => {
      try {
        setLoading(true);
      const { data, error } = await get<{ session: SessionDetails }>(`/api/sessions/${params.id}`);
        
      if (error) {
        setError(error);
        return;
      }

      setSessionDetails(data.session);
      
      // Fetch customer details if available
      if (data.session.customer?.id) {
        await fetchCustomerDetails(data.session.customer.id);
      }
      
      setError(null);
    } catch {
      setError('Failed to fetch session details');
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
      fetchSessionDetails();
  }, [params.id, get]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

    return (
    <Box sx={{ width: '100%', p: 3 }}>
      <Box sx={{ 
        display: 'flex',
        alignItems: 'center',
        mb: 3,
        bgcolor: 'background.paper',
        borderRadius: 1,
        p: 2
      }}>
        <IconButton 
          onClick={() => router.back()}
          sx={{ 
            mr: 2,
            color: 'text.primary'
          }}
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography 
          variant="h4" 
          component="h1" 
          sx={{ 
            flexGrow: 1, 
            fontWeight: 600,
            color: 'text.primary',
            fontSize: { xs: '1.5rem', sm: '1.75rem' }
          }}
        >
          Session Details
        </Typography>
        {sessionDetails?.status && (
        <Chip
            label={sessionDetails.status.replace('_', ' ')}
            icon={getStatusIcon(sessionDetails.status)}
            sx={getStatusChipStyles(sessionDetails.status)}
        />
        )}
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ mb: 3, width: '100%' }}>
          {error}
        </Alert>
      ) : sessionDetails ? (
        <Stack spacing={3} sx={{ width: '100%' }}>
          <Paper sx={{ p: 3, width: '100%' }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Session Overview
            </Typography>
            <List sx={{ width: '100%' }}>
              <ListItem>
                <ListItemText
                  primary="Session Token"
                  secondary={sessionDetails.sessionId}
                  primaryTypographyProps={{ color: 'text.secondary' }}
                  secondaryTypographyProps={{ 
                    sx: { 
                      color: 'text.primary',
                      wordBreak: 'break-all'
                    }
                  }}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="IP Address"
                  secondary={sessionDetails.ipAddress || 'Unknown'}
                  primaryTypographyProps={{ color: 'text.secondary' }}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Started At"
                  secondary={sessionDetails.startedAt ? formatDate(sessionDetails.startedAt) : 'Not started'}
                  primaryTypographyProps={{ color: 'text.secondary' }}
                />
              </ListItem>
            </List>
          </Paper>

          {sessionDetails.customer && (
            <Paper sx={{ p: 3, width: '100%' }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Customer Information
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar 
                  src={sessionDetails.customer.avatarUrl}
                  sx={{ width: 64, height: 64, mr: 2 }}
                >
                  {sessionDetails.customer.name.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h6">{sessionDetails.customer.name}</Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                      <EmailIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                      {sessionDetails.customer.email}
                        </Typography>
                  </Stack>
                </Box>
              </Box>
              <Button
                variant="outlined"
                onClick={() => router.push(`/customers/${sessionDetails.customer?.id}`)}
                sx={{ mt: 2 }}
              >
                View Customer Profile
              </Button>
            </Paper>
          )}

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
                  {customerDetails?.verificationResult?.overall_score 
                    ? `${Math.round(customerDetails.verificationResult.overall_score)}%` 
                    : '0%'}
                </Typography>
                <Chip 
                  label={customerDetails?.verificationResult?.overall_score === 100 ? 'verified' : 'pending'}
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
                bgcolor: getScoreBgColor(customerDetails?.verificationResult?.matches?.face_match?.score || 0),
                display: 'flex',
                flexDirection: 'column',
                gap: 1
              }}>
                <Box sx={{ 
                  width: '100%',
                  height: 4,
                  bgcolor: getScoreColor(customerDetails?.verificationResult?.matches?.face_match?.score || 0),
                  borderRadius: 2,
                  mb: 1
                }} />
                <Typography variant="h6" sx={{ color: '#1E293B' }}>Face Match</Typography>
                <Typography variant="h4" sx={{ color: getScoreColor(customerDetails?.verificationResult?.matches?.face_match?.score || 0), fontWeight: 600 }}>
                  {customerDetails?.verificationResult?.matches?.face_match?.score 
                    ? `${Math.round(customerDetails.verificationResult.matches.face_match.score)}%` 
                    : '0%'}
                </Typography>
                <Chip 
                  label={customerDetails?.verificationResult?.matches?.face_match?.status || 'pending'}
                  size="small"
                  sx={{ 
                    bgcolor: getChipBgColor(customerDetails?.verificationResult?.matches?.face_match?.score || 0),
                    color: getScoreColor(customerDetails?.verificationResult?.matches?.face_match?.score || 0),
                    alignSelf: 'flex-start',
                    mt: 1
                  }}
                />
              </Box>

              {/* Document Match */}
              <Box sx={{ 
                p: 3,
                borderRadius: 2,
                bgcolor: getScoreBgColor(customerDetails?.verificationResult?.matches?.document_match?.score || 0),
                display: 'flex',
                flexDirection: 'column',
                gap: 1
              }}>
                <Box sx={{ 
                  width: '100%',
                  height: 4,
                  bgcolor: getScoreColor(customerDetails?.verificationResult?.matches?.document_match?.score || 0),
                  borderRadius: 2,
                  mb: 1
                }} />
                <Typography variant="h6" sx={{ color: '#1E293B' }}>Document Match</Typography>
                <Typography variant="h4" sx={{ color: getScoreColor(customerDetails?.verificationResult?.matches?.document_match?.score || 0), fontWeight: 600 }}>
                  {customerDetails?.verificationResult?.matches?.document_match?.score 
                    ? `${Math.round(customerDetails.verificationResult.matches.document_match.score)}%` 
                    : '0%'}
                </Typography>
                <Chip 
                  label={customerDetails?.verificationResult?.matches?.document_match?.status || 'pending'}
                  size="small"
                  sx={{ 
                    bgcolor: getChipBgColor(customerDetails?.verificationResult?.matches?.document_match?.score || 0),
                    color: getScoreColor(customerDetails?.verificationResult?.matches?.document_match?.score || 0),
                    alignSelf: 'flex-start',
                    mt: 1
                  }}
                />
              </Box>

              {/* Liveness Check */}
              <Box sx={{ 
                p: 3,
                borderRadius: 2,
                bgcolor: getScoreBgColor(customerDetails?.verificationResult?.matches?.liveness_check?.score || 0),
                display: 'flex',
                flexDirection: 'column',
                gap: 1
              }}>
                <Box sx={{ 
                  width: '100%',
                  height: 4,
                  bgcolor: getScoreColor(customerDetails?.verificationResult?.matches?.liveness_check?.score || 0),
                  borderRadius: 2,
                  mb: 1
                }} />
                <Typography variant="h6" sx={{ color: '#1E293B' }}>Liveness Check</Typography>
                <Typography variant="h4" sx={{ color: getScoreColor(customerDetails?.verificationResult?.matches?.liveness_check?.score || 0), fontWeight: 600 }}>
                  {customerDetails?.verificationResult?.matches?.liveness_check?.score 
                    ? `${Math.round(customerDetails.verificationResult.matches.liveness_check.score)}%` 
                    : '0%'}
                </Typography>
                <Chip 
                  label={customerDetails?.verificationResult?.matches?.liveness_check?.status || 'pending'}
                  size="small"
                  sx={{ 
                    bgcolor: getChipBgColor(customerDetails?.verificationResult?.matches?.liveness_check?.score || 0),
                    color: getScoreColor(customerDetails?.verificationResult?.matches?.liveness_check?.score || 0),
                    alignSelf: 'flex-start',
                    mt: 1
                  }}
                />
              </Box>

              {/* Personal Info */}
              <Box sx={{ 
                p: 3,
                borderRadius: 2,
                bgcolor: getScoreBgColor(customerDetails?.verificationResult?.matches?.personal_info?.score || 0),
                display: 'flex',
                flexDirection: 'column',
                gap: 1
              }}>
                <Box sx={{ 
                  width: '100%',
                  height: 4,
                  bgcolor: getScoreColor(customerDetails?.verificationResult?.matches?.personal_info?.score || 0),
                  borderRadius: 2,
                  mb: 1
                }} />
                <Typography variant="h6" sx={{ color: '#1E293B' }}>Personal Info</Typography>
                <Typography variant="h4" sx={{ color: getScoreColor(customerDetails?.verificationResult?.matches?.personal_info?.score || 0), fontWeight: 600 }}>
                  {customerDetails?.verificationResult?.matches?.personal_info?.score 
                    ? `${Math.round(customerDetails.verificationResult.matches.personal_info.score)}%` 
                    : '0%'}
                </Typography>
                <Chip 
                  label={customerDetails?.verificationResult?.matches?.personal_info?.status || 'pending'}
                  size="small"
                  sx={{ 
                    bgcolor: getChipBgColor(customerDetails?.verificationResult?.matches?.personal_info?.score || 0),
                    color: getScoreColor(customerDetails?.verificationResult?.matches?.personal_info?.score || 0),
                    alignSelf: 'flex-start',
                    mt: 1
                  }}
                />
              </Box>

              {/* Address Check */}
              <Box sx={{ 
                p: 3,
                borderRadius: 2,
                bgcolor: getScoreBgColor(customerDetails?.verificationResult?.matches?.address_check?.score || 0),
                display: 'flex',
                flexDirection: 'column',
                gap: 1
              }}>
                <Box sx={{ 
                  width: '100%',
                  height: 4,
                  bgcolor: getScoreColor(customerDetails?.verificationResult?.matches?.address_check?.score || 0),
                  borderRadius: 2,
                  mb: 1
                }} />
                <Typography variant="h6" sx={{ color: '#1E293B' }}>Address Check</Typography>
                <Typography variant="h4" sx={{ color: getScoreColor(customerDetails?.verificationResult?.matches?.address_check?.score || 0), fontWeight: 600 }}>
                  {customerDetails?.verificationResult?.matches?.address_check?.score 
                    ? `${Math.round(customerDetails.verificationResult.matches.address_check.score)}%` 
                    : '0%'}
                </Typography>
                <Chip 
                  label={customerDetails?.verificationResult?.matches?.address_check?.status || 'pending'}
                  size="small"
                  sx={{ 
                    bgcolor: getChipBgColor(customerDetails?.verificationResult?.matches?.address_check?.score || 0),
                    color: getScoreColor(customerDetails?.verificationResult?.matches?.address_check?.score || 0),
                    alignSelf: 'flex-start',
                    mt: 1
                  }}
                />
              </Box>
            </Box>
          </Paper>

          {/* Session Timeline */}
          {sessionDetails.steps.length > 0 && (
            <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 3, color: '#1e2f8d', fontWeight: 600 }}>
                Verification Timeline
              </Typography>
              <List dense>
                {sessionDetails.steps.map((step) => (
                  <ListItem key={step.id}>
                    <ListItemIcon>
                      <CheckCircleIcon color={step.status === 'completed' ? 'success' : 'error'} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={step.name}
                      secondary={`${step.type} • ${formatDate(step.createdAt)}`}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          )}

          {/* Document Information */}
          {(sessionDetails.documentType || sessionDetails.documentCountry) && (
            <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#1e2f8d', fontWeight: 600 }}>
                Document Information
              </Typography>
              <List dense>
                {sessionDetails.documentType && (
                  <ListItem>
                    <ListItemIcon>
                      <DocumentScannerIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Document Type"
                      secondary={sessionDetails.documentType}
                    />
                  </ListItem>
                )}
                {sessionDetails.documentCountry && (
                  <ListItem>
                    <ListItemIcon>
                      <LocationOnIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Country"
                      secondary={sessionDetails.documentCountry}
                    />
                  </ListItem>
                )}
                {sessionDetails.documentNumber && (
                  <ListItem>
                    <ListItemIcon>
                      <VerifiedIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Document Number"
                      secondary={sessionDetails.documentNumber}
                    />
                  </ListItem>
                )}
              </List>
            </Paper>
          )}

          {/* Liveness Check */}
          {sessionDetails.livenessCheckStatus && (
            <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#1e2f8d', fontWeight: 600 }}>
                Liveness Check
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <FaceIcon color="primary" />
                <Box>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {sessionDetails.livenessCheckStatus}
                  </Typography>
                  <Chip
                    size="small"
                    label={sessionDetails.livenessCheckStatus}
                    sx={getStatusChipStyles(sessionDetails.livenessCheckStatus)}
                  />
                </Box>
              </Box>
            </Paper>
          )}

          {/* Files Uploaded */}
          {sessionDetails.files.length > 0 && (
            <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#1e2f8d', fontWeight: 600 }}>
                Files Uploaded
              </Typography>
              <List dense>
                {sessionDetails.files.map((file) => (
                  <ListItem key={file.id}>
                    <ListItemIcon>
                      <CloudUploadIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary={file.name || file.type}
                      secondary={`${file.uploadStatus} • ${file.mimeType}`}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          )}

          {/* Errors and Warnings */}
          {(sessionDetails.failureReasons.length > 0 || sessionDetails.warnings.length > 0) && (
            <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#1e2f8d', fontWeight: 600 }}>
                Issues & Warnings
              </Typography>
              {sessionDetails.failureReasons.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ color: '#EF4444', mb: 1 }}>
                    Failure Reasons
                  </Typography>
                  {sessionDetails.failureReasons.map((reason, index) => (
                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <ErrorIcon sx={{ fontSize: 16, color: '#EF4444' }} />
                      <Typography variant="body2">{reason}</Typography>
                    </Box>
                  ))}
                </Box>
              )}
              {sessionDetails.warnings.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" sx={{ color: '#EAB308', mb: 1 }}>
                    Warnings
                  </Typography>
                  {sessionDetails.warnings.map((warning, index) => (
                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <WarningIcon sx={{ fontSize: 16, color: '#EAB308' }} />
                      <Typography variant="body2">{warning}</Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Paper>
          )}

          {/* Webhooks */}
          {sessionDetails.webhooks.length > 0 && (
            <Paper sx={{ p: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#1e2f8d', fontWeight: 600 }}>
                Webhooks
              </Typography>
              {sessionDetails.webhooks.map((webhook) => (
                <Card key={webhook.id} sx={{ mb: 2, border: '1px solid', borderColor: 'divider' }}>
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <WebhookIcon fontSize="small" color="primary" />
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {webhook.eventType}
                      </Typography>
                      <Chip
                        size="small"
                        label={webhook.deliveryStatus}
                        sx={getStatusChipStyles(webhook.deliveryStatus)}
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                      {webhook.url}
                    </Typography>
                    {webhook.httpStatusCode && (
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                        HTTP {webhook.httpStatusCode}
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Paper>
          )}

      {/* Technical Details */}
      <Accordion sx={{ mb: 3 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="h6" sx={{ color: '#1e2f8d', fontWeight: 600 }}>
            Technical Details
          </Typography>
          </AccordionSummary>
        <AccordionDetails sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {sessionDetails.deviceInfo && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Device Information</Typography>
                  <Box sx={{ 
                    p: 2, 
                bgcolor: 'rgba(0, 0, 0, 0.03)',
                    borderRadius: 1,
                    overflow: 'auto'
                  }}>
                    <pre>{JSON.stringify(sessionDetails.deviceInfo, null, 2)}</pre>
                  </Box>
                </Box>
              )}
              {sessionDetails.resultData && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Result Data</Typography>
                  <Box sx={{ 
                    p: 2, 
                bgcolor: 'rgba(0, 0, 0, 0.03)',
                    borderRadius: 1,
                maxHeight: '300px',
                overflow: 'auto'
                  }}>
                    <pre>{JSON.stringify(sessionDetails.resultData, null, 2)}</pre>
                  </Box>
                </Box>
              )}
          </AccordionDetails>
        </Accordion>
        </Stack>
      ) : null}
    </Box>
  );
} 