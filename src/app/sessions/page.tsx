'use client';

import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Link,
  TablePagination,
  TextField,
  InputAdornment,
  CircularProgress,
  Alert
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { useApiClient } from '@/hooks/useApiClient';
import { useActivityLogger } from '@/hooks/useActivityLogger';

// Types
interface Session {
  id: string;
  sessionId: string;
  customerName: string;
  emailOrUserId?: string;
  status: 'passed' | 'failed' | 'pending' | 'expired' | 'initiated' | 'in_progress' | 'cancelled';
  method: string;
  timestamp: string;
  documentType?: string;
  country: string;
  livenessCheck: 'passed' | 'failed' | 'not_run';
  score: number;
  startedAt?: string;
  completedAt?: string;
  expiresAt?: string;
  externalReference?: string;
  customer?: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
}

// Separate icon mapping
const getStatusIcon = (status: Session['status']) => {
  const icons = {
    passed: <CheckCircleIcon fontSize="small" />,
    failed: <CancelIcon fontSize="small" />,
    pending: <CheckCircleIcon fontSize="small" />,
    expired: <AccessTimeIcon fontSize="small" />,
    initiated: <AccessTimeIcon fontSize="small" />,
    in_progress: <CheckCircleIcon fontSize="small" />,
    cancelled: <CancelIcon fontSize="small" />
  };
  return icons[status] || <AccessTimeIcon fontSize="small" />;
};

const getLivenessIcon = (status: Session['livenessCheck']) => {
  const icons = {
    passed: <CheckCircleIcon fontSize="small" />,
    failed: <CancelIcon fontSize="small" />,
    not_run: <AccessTimeIcon fontSize="small" />
  };
  return icons[status];
};

const getStatusChipStyles = (status: Session['status']) => {
  const styles = {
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
    expired: {
      bgcolor: 'rgba(148, 163, 184, 0.1)',
      color: '#64748B',
      borderColor: 'rgba(148, 163, 184, 0.2)',
      '& .MuiChip-icon': { color: '#64748B' }
    },
    initiated: {
      bgcolor: 'rgba(99, 102, 241, 0.1)',
      color: '#6366F1',
      borderColor: 'rgba(99, 102, 241, 0.2)',
      '& .MuiChip-icon': { color: '#6366F1' }
    },
    in_progress: {
      bgcolor: 'rgba(234, 179, 8, 0.1)',
      color: '#EAB308',
      borderColor: 'rgba(234, 179, 8, 0.2)',
      '& .MuiChip-icon': { color: '#EAB308' }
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
    height: '24px',
    fontSize: '0.75rem',
    borderRadius: '16px',
    '& .MuiChip-icon': {
      fontSize: '16px'
    }
  };
};

const getLivenessChipStyles = (status: Session['livenessCheck']) => {
  const styles = {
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
    not_run: {
      bgcolor: 'rgba(148, 163, 184, 0.1)',
      color: '#64748B',
      borderColor: 'rgba(148, 163, 184, 0.2)',
      '& .MuiChip-icon': { color: '#64748B' }
    }
  };

  return {
    ...styles[status],
    height: '24px',
    fontSize: '0.75rem',
    borderRadius: '16px'
  };
};

export default function Sessions() {
  const router = useRouter();
  const { get } = useApiClient();
  const activityLogger = useActivityLogger();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [searchQuery, setSearchQuery] = useState('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

  // Log page view when component mounts
  useEffect(() => {
    if (activityLogger) {
      activityLogger.logPageView('sessions', {
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
      });
    }
  }, [activityLogger]);

  // Debounced search logging
  const debouncedSearchLog = useCallback((searchTerm: string, resultCount: number) => {
    if (activityLogger && searchTerm.trim()) {
      activityLogger.logSessionSearch(searchTerm, resultCount);
    }
  }, [activityLogger]);

  // Log search results when sessions change
  useEffect(() => {
    if (searchQuery.trim() && activityLogger && !loading) {
      debouncedSearchLog(searchQuery, sessions.length);
    }
  }, [sessions.length, searchQuery, activityLogger, loading, debouncedSearchLog]);

  // Fetch sessions data
  useEffect(() => {
    const fetchSessions = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const queryParams = new URLSearchParams({
          page: (page + 1).toString(),
          limit: rowsPerPage.toString(),
        });

        if (searchQuery) {
          queryParams.append('search', searchQuery);
        }

        const { data, error: apiError } = await get<{
          success: boolean;
          sessions: Session[];
          pagination: { total: number };
          error?: string;
        }>(`/api/sessions?${queryParams}`);
        
        if (apiError) {
          setError(apiError);
          return;
        }
        
        if (data.success) {
          setSessions(data.sessions || []);
          setTotalCount(data.pagination?.total || 0);
        } else {
          setError(data.error || 'Failed to fetch sessions');
        }
      } catch (e) {
        setError('An error occurred while loading sessions');
        console.error('Error fetching sessions:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [page, rowsPerPage, searchQuery, get]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
    
    // Log pagination activity
    if (activityLogger) {
      activityLogger.logButtonClick('sessions', 'pagination-change', {
        newPage: newPage + 1,
        totalPages: Math.ceil(totalCount / rowsPerPage),
        itemsPerPage: rowsPerPage
      });
    }
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    
    // Log rows per page change activity
    if (activityLogger) {
      activityLogger.logButtonClick('sessions', 'rows-per-page-change', {
        oldRowsPerPage: rowsPerPage,
        newRowsPerPage,
        totalSessions: totalCount
      });
    }
  };

  const handleSessionClick = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    
    // Log session view activity
    if (activityLogger && session) {
      activityLogger.logSessionView(sessionId, session.customerName);
    }
    
    router.push(`/sessions/${sessionId}`);
  };

  if (loading) {
    return (
      <Box sx={{
        width: '100%',
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 },
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '400px'
      }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{
        width: '100%',
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 }
      }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{
      width: '100%',
      p: { xs: 2, sm: 2, md: 3 },
      mt: { xs: '64px', md: 0 }
    }}>

      <Box sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 3
      }}>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          p: { xs: 1, sm: 1.5 },
          borderRadius: 2,
          bgcolor: 'rgba(99, 102, 241, 0.08)',
          width: 'fit-content'
        }}>
          <AccessTimeIcon sx={{
            color: '#6366F1',
            mr: 1,
            fontSize: { xs: '1.1rem', sm: '1.25rem' }
          }} />
          <Typography variant="h5"
            sx={{
              fontWeight: 600,
              color: '#6366F1',
              fontSize: { xs: '1.1rem', sm: '1.25rem' }
            }}>
            Sessions
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search sessions"
            value={searchQuery}
            onChange={(e) => {
              const value = e.target.value;
              setSearchQuery(value);
              
              // Log search interaction
              if (activityLogger) {
                activityLogger.logButtonClick('sessions', 'search-input', {
                  searchTerm: value,
                  inputLength: value.length
                });
              }
            }}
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
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ 
                  color: 'text.secondary',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper'
                }}>Customer</TableCell>
                <TableCell sx={{ 
                  color: 'text.secondary',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper'
                }}>Email/User ID</TableCell>
                <TableCell sx={{ 
                  color: 'text.secondary',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper'
                }}>Status</TableCell>
                <TableCell sx={{ 
                  color: 'text.secondary',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper'
                }}>Country</TableCell>
                <TableCell sx={{ 
                  color: 'text.secondary',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper'
                }}>Score</TableCell>
                <TableCell sx={{ 
                  color: 'text.secondary',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper'
                }}>Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sessions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography color="text.secondary" sx={{ py: 4 }}>
                      No sessions found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                sessions.map((session) => (
                  <TableRow
                    key={session.id}
                    hover
                    sx={{
                      '&:last-child td, &:last-child th': { border: 0 },
                      cursor: 'pointer',
                      '& td': {
                        py: 2,
                        px: 3,
                        fontSize: '0.875rem',
                        color: 'text.secondary'
                      },
                      '&:hover': {
                        bgcolor: 'action.hover',
                      },
                    }}
                    onClick={() => handleSessionClick(session.id)}
                  >
                    <TableCell>
                      <Link
                        component="button"
                        underline="hover"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSessionClick(session.id);
                        }}
                        sx={{
                          fontWeight: 500,
                          color: '#6366F1',
                          fontSize: '0.875rem',
                          '&:hover': {
                            color: '#4F46E5',
                          },
                        }}
                      >
                        {session.customerName}
                      </Link>
                    </TableCell>
                    <TableCell>{session.emailOrUserId || '—'}</TableCell>
                    <TableCell>
                      <Chip
                        icon={getStatusIcon(session.status)}
                        label={session.status === 'passed' ? 'Verified' : session.status}
                        sx={{
                          ...getStatusChipStyles(session.status),
                          textTransform: 'capitalize',
                          '& .MuiChip-icon': {
                            color: 'inherit',
                            bgcolor: 'inherit'
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell>{session.country}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 500 }}>
                      {session.score > 0 ? `${(session.score * 100).toFixed(1)}%` : '—'}
                    </TableCell>
                    <TableCell>{formatDate(session.timestamp)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          sx={{
            borderTop: '1px solid',
            borderColor: 'divider',
            '& .MuiTablePagination-toolbar': {
              px: 3
            },
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
              color: 'text.secondary',
              fontSize: '0.875rem'
            }
          }}
        />
      </Paper>
    </Box>
  );
} 