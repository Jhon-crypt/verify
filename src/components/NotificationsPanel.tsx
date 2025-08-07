'use client';

import {
  Box,
  Typography,
  Avatar,
  useTheme,
  useMediaQuery,
  CircularProgress,
  Chip,
  Paper,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import FaceIcon from '@mui/icons-material/Face';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { useState, useEffect } from 'react';
import { useApiClient } from '@/hooks/useApiClient';
import { useAuth } from '@/lib/auth';

interface VerificationLog {
  id: string;
  action: string;
  actor_name: string;
  resource_id: string;
  resource_type: string;
  title: string;
  description: string;
  context: Record<string, unknown>;
  created_at: string;
}

interface LogsResponse {
  success: boolean;
  logs: VerificationLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

const getActivityIcon = (action: string) => {
  const iconProps = { fontSize: 20 };
  
  switch (action) {
    case 'personal_info_completed':
      return <PersonIcon sx={{ color: '#3B82F6', ...iconProps }} />;
    case 'government_documents_completed':
      return <DocumentScannerIcon sx={{ color: '#10B981', ...iconProps }} />;
    case 'verification_fields_completed':
      return <VerifiedUserIcon sx={{ color: '#8B5CF6', ...iconProps }} />;
    case 'liveness_check_completed':
      return <FaceIcon sx={{ color: '#F59E0B', ...iconProps }} />;
    default:
      return <CheckCircleIcon sx={{ color: '#6366F1', ...iconProps }} />;
  }
};

const getActivityColor = (action: string) => {
  switch (action) {
    case 'personal_info_completed':
      return { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.2)' };
    case 'government_documents_completed':
      return { bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.2)' };
    case 'verification_fields_completed':
      return { bg: 'rgba(139, 92, 246, 0.1)', border: 'rgba(139, 92, 246, 0.2)' };
    case 'liveness_check_completed':
      return { bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.2)' };
    default:
      return { bg: 'rgba(99, 102, 241, 0.1)', border: 'rgba(99, 102, 241, 0.2)' };
  }
};

const getActionChip = (action: string) => {
  const chipProps = { size: 'small' as const, variant: 'outlined' as const };
  
  switch (action) {
    case 'personal_info_completed':
      return <Chip label="Personal Info" sx={{ bgcolor: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', borderColor: '#3B82F6' }} {...chipProps} />;
    case 'government_documents_completed':
      return <Chip label="Documents" sx={{ bgcolor: 'rgba(16, 185, 129, 0.1)', color: '#10B981', borderColor: '#10B981' }} {...chipProps} />;
    case 'verification_fields_completed':
      return <Chip label="Verification" sx={{ bgcolor: 'rgba(139, 92, 246, 0.1)', color: '#8B5CF6', borderColor: '#8B5CF6' }} {...chipProps} />;
    case 'liveness_check_completed':
      return <Chip label="Liveness" sx={{ bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', borderColor: '#F59E0B' }} {...chipProps} />;
    default:
      return <Chip label="Activity" sx={{ bgcolor: 'rgba(99, 102, 241, 0.1)', color: '#6366F1', borderColor: '#6366F1' }} {...chipProps} />;
  }
};

const formatTimeAgo = (timestamp: string) => {
  const now = new Date();
  const time = new Date(timestamp);
  const diff = now.getTime() - time.getTime();
  
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  
  return time.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: time.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
};

export default function NotificationsPanel() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { get } = useApiClient();
  const { isLoading: authLoading } = useAuth();
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVerificationLogs = async () => {
      if (authLoading) return;
      
      try {
        setLoading(true);
        const params = new URLSearchParams({
          page: '1',
          limit: '10',
          category: 'verification',
          resource_type: 'customer_verification'
        });

        const { data, error } = await get<LogsResponse>(`/api/logs/activity?${params}`);
        
        if (error) {
          console.error('Error fetching verification logs:', error);
          return;
        }
        
        if (data.success) {
          setLogs(data.logs || []);
        }
      } catch (error) {
        console.error('Error fetching verification logs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVerificationLogs();
  }, [get, authLoading]);

  if (isMobile) {
    return null;
  }

  return (
    <Box
      sx={{
        width: 340,
        backgroundColor: 'background.paper',
        height: '100vh',
        position: 'fixed',
        right: 0,
        top: 0,
        borderLeft: '1px solid',
        borderColor: 'divider',
        overflowY: 'auto',
        display: { xs: 'none', md: 'block' },
        backgroundImage: 'linear-gradient(to bottom, rgba(99, 102, 241, 0.02), transparent)',
      }}
    >
      {/* Header */}
      <Box sx={{ 
        p: 3, 
        pb: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05), rgba(139, 92, 246, 0.05))'
      }}>
         <br /><br /><br />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <Box sx={{
            width: 32,
            height: 32,
            borderRadius: '8px',
            bgcolor: 'rgba(99, 102, 241, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <NotificationsActiveIcon sx={{ color: '#6366F1', fontSize: 18 }} />
          </Box>
          <Typography variant="h6" sx={{ 
            fontWeight: 700,
            fontSize: '1.1rem',
            color: 'text.primary',
            letterSpacing: '-0.01em'
          }}>
            Activity Center
          </Typography>
        </Box>
       
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
            fontSize: '0.875rem',
            ml: 0.5,
            mt: 1
          }}
        >
          Recent Verifications
        </Typography>
      </Box>

      {/* Content */}
      <Box sx={{ p: 2 }}>
        {loading ? (
          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column',
            justifyContent: 'center', 
            alignItems: 'center', 
            py: 6,
            gap: 2
          }}>
            <CircularProgress size={28} sx={{ color: '#6366F1' }} />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Loading activities...
            </Typography>
          </Box>
        ) : (
          <Box>
            {logs.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {logs.map((log) => {
                  const colors = getActivityColor(log.action);
                  return (
                    <Paper
                      key={log.id}
                      elevation={0}
                      sx={{
                        p: 2,
                        borderRadius: '12px',
                        border: '1px solid',
                        borderColor: colors.border,
                        backgroundColor: colors.bg,
                        transition: 'all 0.2s ease-in-out',
                        cursor: 'pointer',
                        '&:hover': {
                          transform: 'translateY(-1px)',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                          borderColor: colors.border.replace('0.2', '0.3'),
                        }
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: 'background.paper',
                            border: '2px solid',
                            borderColor: colors.border,
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                          }}
                        >
                          {getActivityIcon(log.action)}
                        </Avatar>
                        
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            {getActionChip(log.action)}
                          </Box>
                          
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              color: 'text.primary',
                              fontWeight: 500,
                              fontSize: '0.875rem',
                              lineHeight: 1.4,
                              mb: 0.5
                            }}
                          >
                            {log.title}
                          </Typography>
                          
                          <Typography
                            variant="caption"
                            sx={{ 
                              color: 'text.secondary',
                              fontSize: '0.75rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.5
                            }}
                          >
                            <Box
                              component="span"
                              sx={{
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                bgcolor: 'text.secondary',
                                opacity: 0.6
                              }}
                            />
                            {formatTimeAgo(log.created_at)}
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>
                  );
                })}
              </Box>
            ) : (
              <Box sx={{ 
                textAlign: 'center', 
                py: 8,
                px: 3
              }}>
                <Box sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '20px',
                  background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.1))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                  border: '1px solid',
                  borderColor: 'rgba(99, 102, 241, 0.2)'
                }}>
                  <VerifiedUserIcon sx={{ 
                    fontSize: 36, 
                    color: '#6366F1',
                    opacity: 0.8
                  }} />
                </Box>
                
                <Typography variant="h6" sx={{ 
                  color: 'text.primary',
                  fontWeight: 600,
                  mb: 1.5,
                  fontSize: '1.1rem',
                  letterSpacing: '-0.01em'
                }}>
                  No verification activities yet
                </Typography>
                
                <Typography variant="body2" sx={{
                  color: 'text.secondary',
                  lineHeight: 1.6,
                  maxWidth: 260,
                  mx: 'auto',
                  fontSize: '0.875rem'
                }}>
                  Customer verification activities will appear here when users complete verification steps like uploading documents or filling personal information.
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
} 