'use client';

import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  InputAdornment,
  CircularProgress,
  Alert,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useState, useEffect } from 'react';
import { useApiClient } from '@/hooks/useApiClient';
import { useAuth } from '@/lib/auth';
import AssessmentIcon from '@mui/icons-material/Assessment';


interface Log {
  id: string;
  type: string;
  action?: string;
  actor?: string;
  actorEmail?: string;
  level: string;
  message: string;
  details: string;
  timestamp: string;
  status?: string;
  severity?: string;
  event_type?: string;
  resource_type?: string;
  ip_address?: string;
}

interface LogsResponse {
  success: boolean;
  logs: Log[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  filters: {
    type: string;
    search: string;
    severity: string;
    category: string;
    userId: string;
    startDate: string;
    endDate: string;
    resourceType: string;
    action: string;
  };
  message?: string;
}

export default function LogsPage() {
  const { get } = useApiClient();
  const { isLoading: authLoading } = useAuth();
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [logType, setLogType] = useState('all');
  const [totalCount, setTotalCount] = useState(0);

  const fetchLogs = async () => {
    // Don't fetch if auth is still loading
    if (authLoading) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // Map grouped filter types to API parameters
      const getApiParams = () => {
        const baseParams = {
        page: String(page + 1), // API uses 1-based pagination
        limit: String(rowsPerPage),
          ...(searchQuery && { search: searchQuery })
        };

        if (logType === 'all') {
          return { ...baseParams, type: 'all' };
        } else if (logType === 'customer_logs') {
          return { ...baseParams, type: 'activity', resource_type: 'customer,customer_verification' };
        } else if (logType === 'activity_logs') {
          return { ...baseParams, type: 'activity', resource_type: 'api_key,billing,dashboard_stats,logs,verification_configuration' };
        }
        
        return baseParams;
      };

      const params = new URLSearchParams(getApiParams());

      const { data, error: apiError } = await get<LogsResponse>(`/api/logs?${params}`);
      
      if (apiError) {
        setError(apiError);
        return;
      }
      
      if (data.success) {
        setLogs(data.logs);
        setTotalCount(data.pagination.total);
      } else {
        setError(data.message || 'Failed to fetch logs');
      }
    } catch (e) {
      setError('An error occurred while loading logs');
      console.error('Error fetching logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      fetchLogs();
    }
  }, [page, rowsPerPage, logType, authLoading, get]);



  // Debounced search
  useEffect(() => {
    if (authLoading) return;
    
    const timeoutId = setTimeout(() => {
      if (page === 0) {
        fetchLogs();
      } else {
        setPage(0); // Reset to first page, will trigger fetchLogs
      }
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, authLoading]);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleLogTypeChange = (event: { target: { value: string } }) => {
    setLogType(event.target.value);
    setPage(0);
  };



  const getStatusColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'error':
        return {
          color: '#DC2626',
          bgcolor: 'rgba(220, 38, 38, 0.08)',
        };
      case 'warning':
        return {
          color: '#D97706',
          bgcolor: 'rgba(217, 119, 6, 0.08)',
        };
      case 'info':
        return {
          color: '#2563EB',
          bgcolor: 'rgba(37, 99, 235, 0.08)',
        };
      case 'success':
      case 'completed':
        return {
          color: '#16A34A',
          bgcolor: 'rgba(22, 163, 74, 0.08)',
        };
      case 'debug':
        return {
          color: '#64748B',
          bgcolor: 'rgba(100, 116, 139, 0.08)',
        };
      default:
        return {
          color: '#64748B',
          bgcolor: 'rgba(100, 116, 139, 0.08)',
        };
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level.toLowerCase()) {
      case 'error':
        return <ErrorIcon sx={{ fontSize: 16 }} />;
      case 'warning':
        return <WarningIcon sx={{ fontSize: 16 }} />;
      case 'success':
      case 'completed':
        return <CheckCircleIcon sx={{ fontSize: 16 }} />;
      default:
        return <InfoIcon sx={{ fontSize: 16 }} />;
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  const getActionDisplay = (log: Log) => {
    // For verification logs, use human-readable descriptions
    if (log.type === 'verification' && log.action) {
      const actionMappings: Record<string, string> = {
        'personal_info_completed': 'Completed personal information',
        'government_documents_completed': 'Uploaded government documents',
        'verification_fields_completed': 'Completed verification fields',
        'liveness_check_completed': 'Passed liveness verification',
        'face_verification_completed': 'Completed face verification',
        'utility_bills_uploaded': 'Uploaded utility bills',
        'bvn_verification_completed': 'Verified BVN details',
        'nin_verification_completed': 'Verified NIN details',
        'passport_verification_completed': 'Verified passport details',
        'verification_started': 'Started identity verification',
        'verification_completed': 'Successfully completed verification',
        'verification_failed': 'Verification attempt failed',
        'document_analysis_completed': 'Document analysis completed',
        'face_match_completed': 'Face matching completed',
        'address_verification_completed': 'Address verification completed'
      };
      
      return actionMappings[log.action] || log.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    
    // For other log types, try to make them user-friendly too
    if (log.action) {
      return log.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    
    if (log.event_type) {
      return log.event_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    
    // Add type prefix when showing all logs
    const typePrefix = logType === 'all' ? `[${log.type?.toUpperCase()}] ` : '';
    return typePrefix + (log.message || 'System Event');
  };

  const getUserDisplay = (log: Log) => {
    if (log.actor && log.actorEmail) {
      return (
        <Tooltip title={log.actorEmail}>
          <span>{log.actor}</span>
        </Tooltip>
      );
    }
    return log.actor || log.actorEmail || 'System';
  };

  if (authLoading) {
    return (
      <Box sx={{ 
        p: { xs: 2, sm: 3 }, 
        mt: { xs: '64px', md: 0 },
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '200px'
      }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: { xs: 2, sm: 3 }, mt: { xs: '64px', md: 0 } }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, mt: { xs: '64px', md: 0 } }}>
      <Box sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 3,
        flexWrap: 'wrap',
        gap: 2
      }}>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          p: { xs: 1, sm: 1.5 },
          borderRadius: 2,
          bgcolor: 'rgba(99, 102, 241, 0.08)',
          width: 'fit-content'
        }}>
          <AssessmentIcon sx={{
            color: '#6366F1',
            mr: 1,
            fontSize: { xs: '1.1rem', sm: '1.25rem' }
          }} />
          <Typography variant="h5" sx={{
            fontWeight: 600,
            color: '#6366F1',
            fontSize: { xs: '1.1rem', sm: '1.25rem' }
          }}>
            Logs
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Type</InputLabel>
            <Select
              value={logType}
              label="Type"
              onChange={handleLogTypeChange}
              sx={{
                borderRadius: '12px',
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'divider',
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#6366F1',
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#6366F1',
                },
              }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="customer_logs">Customer Logs</MenuItem>
              <MenuItem value="activity_logs">Activity Logs</MenuItem>
            </Select>
          </FormControl>



          <TextField
            size="small"
            placeholder="Search logs"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{
              width: '300px',
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                bgcolor: 'background.paper',
                '& fieldset': {
                  borderColor: 'divider',
                },
                '&:hover fieldset': {
                  borderColor: '#6366F1',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366F1',
                },
              },
              '& .MuiOutlinedInput-input': {
                '&::placeholder': {
                  color: 'text.secondary',
                  opacity: 0.7,
                },
              },
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              )
            }}
          />
        </Box>
      </Box>

      <Paper sx={{ width: '100%', mb: 2, borderRadius: 2 }}>
        <TableContainer>
          <Table sx={{ minWidth: 750 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>Event</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>User</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>Description</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>Date & Time</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} sx={{ textAlign: 'center', py: 4 }}>
                    <CircularProgress size={24} />
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Loading logs...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No logs found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow
                    key={log.id}
                    sx={{
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      transition: 'background 0.2s',
                      cursor: 'pointer',
                      '&:hover': {
                        backgroundColor: 'action.hover',
                      },
                    }}
                  >
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }}>
                        {getActionDisplay(log)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {getUserDisplay(log)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={getLevelIcon(log.level)}
                        label={log.level}
                        size="small"
                        sx={{
                          height: '24px',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          textTransform: 'capitalize',
                          ...getStatusColor(log.level)
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Tooltip title={log.type === 'verification' ? log.message : log.details}>
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            maxWidth: '350px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            color: 'text.secondary'
                          }}
                        >
                          {log.type === 'verification' ? log.message : log.details}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {formatDate(log.timestamp)} at {formatTime(log.timestamp)}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </Paper>
    </Box>
  );
} 