'use client';

import {
  Box,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  TextField,
  useTheme,
  Alert,
  InputAdornment,
  TablePagination,
  Snackbar,
  CircularProgress,
} from '@mui/material';
import { useState, useEffect } from 'react';
import KeyIcon from '@mui/icons-material/Key';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import DeleteIcon from '@mui/icons-material/Delete';
import GenerateApiKeyDialog from '@/components/GenerateApiKeyDialog';
import DeleteApiKeyDialog from '@/components/DeleteApiKeyDialog';
import { ApiKey } from '@/types/api';
import { useApiClient } from '@/hooks/useApiClient';
import { useActivityLogger } from '@/hooks/useActivityLogger';

export default function ApiKeys() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { get } = useApiClient();
  const activityLogger = useActivityLogger();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [searchQuery, setSearchQuery] = useState('');
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedApiKey, setSelectedApiKey] = useState<ApiKey | null>(null);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');
  
  // New state for API integration
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState('');

  // Log page view when component mounts
  useEffect(() => {
    if (activityLogger) {
      activityLogger.logPageView('api-keys', {
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
      });
    }
  }, [activityLogger]);

  // Fetch API keys from the server
  const fetchApiKeys = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        ...(searchQuery && { search: searchQuery }),
      });

      const { data, error: apiError } = await get<{
        apiKeys: ApiKey[];
        totalCount: number;
        error?: string;
      }>(`/api/api-keys?${params}`);

      if (apiError) {
        throw new Error(apiError);
      }

      setApiKeys(data.apiKeys || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch API keys');
      setApiKeys([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  // Load API keys on component mount and when dependencies change
  useEffect(() => {
    fetchApiKeys();
  }, [page, rowsPerPage, searchQuery, get]);

  const handleGenerateKey = () => {
    setShowGenerateDialog(true);
    
    // Log generate API key button click
    if (activityLogger) {
      activityLogger.logButtonClick('api-keys', 'generate-api-key-button', {
        action: 'open_generate_dialog'
      });
    }
  };

  const handleApiKeyGenerated = () => {
    fetchApiKeys(); // Refresh the list
    setSnackbarMessage('API key generated successfully');
    setSnackbarSeverity('success');
    setShowSnackbar(true);
    
    // Log successful API key creation
    if (activityLogger) {
      activityLogger.logApiKeyCreate('New API Key', ['read', 'write']); // Default permissions
    }
  };

  const handleDeleteKey = (apiKey: ApiKey) => {
    setSelectedApiKey(apiKey);
    setShowDeleteDialog(true);
    
    // Log delete API key button click
    if (activityLogger) {
      activityLogger.logButtonClick('api-keys', 'delete-api-key-button', {
        apiKeyId: apiKey.id,
        apiKeyName: apiKey.name,
        action: 'open_delete_dialog'
      });
    }
  };

  const handleApiKeyDeleted = () => {
    if (selectedApiKey && activityLogger) {
      activityLogger.logApiKeyDelete(selectedApiKey.id, selectedApiKey.name);
    }
    
    fetchApiKeys(); // Refresh the list
    setSnackbarMessage('API key deleted successfully');
    setSnackbarSeverity('success');
    setShowSnackbar(true);
  };

  const handleCopyKey = (key: string, apiKeyName?: string) => {
    navigator.clipboard.writeText(key);
    setSnackbarMessage('API key copied to clipboard');
    setSnackbarSeverity('success');
    setShowSnackbar(true);
    
    // Log API key copy action
    if (activityLogger) {
      activityLogger.logApiKeyCopy(apiKeyName || 'API Key');
    }
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
    
    // Log pagination activity
    if (activityLogger) {
      activityLogger.logButtonClick('api-keys', 'pagination-change', {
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
      activityLogger.logButtonClick('api-keys', 'rows-per-page-change', {
        oldRowsPerPage: rowsPerPage,
        newRowsPerPage,
        totalApiKeys: totalCount
      });
    }
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString || dateString === '-') return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return { bgcolor: 'rgba(34, 197, 94, 0.1)', color: '#22C55E' };
      case 'inactive':
        return { bgcolor: 'rgba(156, 163, 175, 0.1)', color: '#6B7280' };
      case 'revoked':
        return { bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444' };
      case 'expired':
        return { bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B' };
      default:
        return { bgcolor: 'rgba(156, 163, 175, 0.1)', color: '#6B7280' };
    }
  };

  return (
    <Box sx={{ 
      width: '100%',
      p: { xs: 2, sm: 2, md: 3 },
      mt: { xs: '64px', md: 0 },
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 2, sm: 2, md: 3 }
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
          bgcolor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.08)',
          width: 'fit-content'
        }}>
          <KeyIcon sx={{ 
            color: '#6366F1',
            mr: 1,
            fontSize: { xs: '1.1rem', sm: '1.25rem' }
          }} />
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 600,
              color: '#6366F1',
              fontSize: { xs: '1.1rem', sm: '1.25rem' }
            }}
          >
            API Keys
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search API keys"
            value={searchQuery}
            onChange={(e) => {
              const value = e.target.value;
              setSearchQuery(value);
              
              // Log search interaction
              if (activityLogger) {
                activityLogger.logButtonClick('api-keys', 'search-input', {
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
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleGenerateKey}
            sx={{
              bgcolor: '#6366F1',
              '&:hover': { bgcolor: '#4F46E5' },
              borderRadius: '12px',
              textTransform: 'none'
            }}
          >
            Generate API Key
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ 
        p: { xs: 1.5, sm: 2, md: 3 }, 
        borderRadius: 2,
        boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.05)',
        bgcolor: 'background.paper',
        width: '100%',
        overflow: 'hidden'
      }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>API Key</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Last Used</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {apiKeys.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          {searchQuery ? 'No API keys found matching your search.' : 'No API keys created yet.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    apiKeys.map((apiKey) => (
                      <TableRow
                        key={apiKey.id}
                        sx={{
                          '&:last-child td, &:last-child th': { border: 0 }
                        }}
                      >
                        <TableCell>
                          <Typography variant="body2">{apiKey.name}</Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                fontFamily: 'monospace',
                                color: 'text.secondary'
                              }}
                            >
                              {apiKey.key}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() => handleCopyKey(apiKey.keyPrefix || apiKey.key)}
                              sx={{ color: 'primary.main' }}
                            >
                              <ContentCopyIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {formatDate(apiKey.createdAt)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {formatDate(apiKey.lastUsed)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={apiKey.status}
                            size="small"
                            sx={{
                              ...getStatusColor(apiKey.status),
                              borderRadius: '16px',
                              fontWeight: 500,
                            }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            onClick={() => handleDeleteKey(apiKey)}
                            sx={{ color: 'error.main' }}
                            disabled={apiKey.status === 'revoked'}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={totalCount}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              rowsPerPageOptions={[5, 10, 25]}
              sx={{
                borderTop: '1px solid',
                borderColor: 'divider',
                color: 'text.secondary',
                '& .MuiTablePagination-select': {
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                },
              }}
            />
          </>
        )}
      </Paper>

      {/* Generate API Key Dialog */}
      <GenerateApiKeyDialog
        open={showGenerateDialog}
        onClose={() => setShowGenerateDialog(false)}
        onApiKeyGenerated={handleApiKeyGenerated}
      />

      {/* Delete API Key Dialog */}
      <DeleteApiKeyDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        apiKey={selectedApiKey}
        onApiKeyDeleted={handleApiKeyDeleted}
      />

      {/* Snackbar for notifications */}
      <Snackbar
        open={showSnackbar}
        autoHideDuration={3000}
        onClose={() => setShowSnackbar(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setShowSnackbar(false)}
          severity={snackbarSeverity}
          sx={{ width: '100%' }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
} 