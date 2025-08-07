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
  TextField,
  InputAdornment,
  Stack,
  Button,
  Chip,
  TablePagination,
  CircularProgress,
  Alert,
  IconButton,
  Menu,
  MenuItem,
  Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import SettingsIcon from '@mui/icons-material/Settings';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PublishIcon from '@mui/icons-material/Publish';
import UnpublishedIcon from '@mui/icons-material/Unpublished';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DeleteConfigurationDialog from '@/components/DeleteConfigurationDialog';
import { useApiClient } from '@/hooks/useApiClient';
import { useAuth } from '@/lib/auth';
import { useActivityLogger } from '@/hooks/useActivityLogger';

interface Configuration {
  id: string;
  name: string;
  description?: string;
  status: string;
  isDefault: boolean;
  services: string[];
  livenessType: string;
  usageCount: number;
  successRate: number;
  avgCompletionTime: number;
  createdBy: string;
  created: string;
  updated: string;
  publicUrl?: string;
}

interface ConfigurationsResponse {
  configurations: Configuration[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ConfigurationDetailsResponse {
  configuration: Configuration;
}

export default function ConfigurationsPage() {
  const router = useRouter();
  const { get, patch } = useApiClient();
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const activityLogger = useActivityLogger();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [searchQuery, setSearchQuery] = useState('');
  const [configurations, setConfigurations] = useState<Configuration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [actionMenuAnchor, setActionMenuAnchor] = useState<{ element: HTMLElement; configId: string; configName: string } | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    configId: string;
    configName: string;
  }>({
    open: false,
    configId: '',
    configName: ''
  });

  // Log page view when component mounts
  useEffect(() => {
    if (activityLogger) {
      activityLogger.logPageView('configurations', {
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
      });
    }
  }, [activityLogger]);

  const fetchConfigurations = async () => {
    if (authLoading || !isAuthenticated) {
      console.log('Skipping fetch - auth loading:', authLoading, 'authenticated:', isAuthenticated);
      return;
    }

    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
      });

      console.log('Fetching configurations with auth...');
      const { data, error: apiError } = await get<ConfigurationsResponse>(`/api/configurations?${params}`);
      
      if (apiError) {
        throw new Error(apiError);
      }
      
      setConfigurations(data.configurations);
      setTotalCount(data.totalCount);
      setError(null);
    } catch (err) {
      console.error('Error fetching configurations:', err);
      setError('Failed to load configurations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      fetchConfigurations();
    }
  }, [page, rowsPerPage, searchQuery, authLoading, isAuthenticated]);

  const handleCreatePage = () => {
    // Log create configuration button click
    if (activityLogger) {
      activityLogger.logButtonClick('configurations', 'create-configuration', {
        totalConfigurations: totalCount
      });
    }
    router.push('/configurations/create');
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
    
    // Log pagination activity
    if (activityLogger) {
      activityLogger.logButtonClick('configurations', 'pagination-change', {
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
      activityLogger.logButtonClick('configurations', 'rows-per-page-change', {
        oldRowsPerPage: rowsPerPage,
        newRowsPerPage,
        totalConfigurations: totalCount
      });
    }
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setSearchQuery(value);
    setPage(0); // Reset to first page when searching
    
    // Log search interaction
    if (activityLogger) {
      activityLogger.logButtonClick('configurations', 'search-input', {
        searchTerm: value,
        inputLength: value.length
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'published':
        return { bgcolor: 'rgba(34, 197, 94, 0.1)', color: '#22C55E' };
      case 'draft':
        return { bgcolor: 'rgba(234, 179, 8, 0.1)', color: '#EAB308' };
      case 'archived':
        return { bgcolor: 'rgba(107, 114, 128, 0.1)', color: '#6B7280' };
      default:
        return { bgcolor: 'rgba(99, 102, 241, 0.1)', color: '#6366F1' };
    }
  };

  const handleActionMenu = (event: React.MouseEvent<HTMLElement>, configId: string, configName: string) => {
    event.stopPropagation();
    setActionMenuAnchor({ element: event.currentTarget, configId, configName });
  };

  const handleCloseActionMenu = () => {
    setActionMenuAnchor(null);
  };

  const handleEditConfiguration = (configId: string) => {
    const config = configurations.find(c => c.id === configId);
    
    // Log configuration edit action
    if (activityLogger && config) {
      activityLogger.logConfigurationEdit(configId, config.name);
    }
    
    handleCloseActionMenu();
    router.push(`/configurations/${configId}/edit`);
  };

  const handleViewConfiguration = (configId: string) => {
    const config = configurations.find(c => c.id === configId);
    
    // Log configuration view action
    if (activityLogger && config) {
      activityLogger.logButtonClick('configurations', 'view-configuration', {
        configId,
        configName: config.name,
        configStatus: config.status
      });
    }
    
    handleCloseActionMenu();
    router.push(`/configurations/${configId}`);
  };

  const handleDuplicateConfiguration = async (configId: string) => {
    const config = configurations.find(c => c.id === configId);
    
    handleCloseActionMenu();
    try {
      const { data, error: apiError } = await get<ConfigurationDetailsResponse>(`/api/configurations/${configId}`);
      
      if (apiError) {
        throw new Error(apiError);
      }
      
      // Log configuration clone action
      if (activityLogger && config) {
        activityLogger.logConfigurationClone(config.name, `${config.name} (Copy)`);
      }
      
      // Store configuration data for duplication
      localStorage.setItem('duplicateConfig', JSON.stringify(data.configuration));
      router.push('/configurations/create?duplicate=true');
    } catch (err) {
      console.error('Error duplicating configuration:', err);
      setError('Failed to duplicate configuration');
    }
  };

  const handleToggleStatus = async (configId: string, currentStatus: string) => {
    const config = configurations.find(c => c.id === configId);
    
    handleCloseActionMenu();
    try {
      const newAction = currentStatus === 'published' ? 'unpublish' : 'publish';
      const { error: apiError } = await patch(`/api/configurations/${configId}`, { action: newAction });

      if (apiError) {
        throw new Error(apiError);
      }

      // Log configuration status toggle action
      if (activityLogger && config) {
        if (newAction === 'publish') {
          activityLogger.logConfigurationPublish(configId, config.name);
        } else {
          activityLogger.logConfigurationUnpublish(configId, config.name);
        }
      }

      fetchConfigurations(); // Refresh the list
    } catch (err) {
      console.error('Error updating status:', err);
      setError('Failed to update configuration status');
    }
  };

  const handleDeleteConfiguration = (configId: string, configName: string) => {
    // Log delete configuration dialog open
    if (activityLogger) {
      activityLogger.logButtonClick('configurations', 'delete-configuration-dialog', {
        configId,
        configName,
        action: 'open_delete_dialog'
      });
    }
    
    handleCloseActionMenu();
    setDeleteDialog({
      open: true,
      configId,
      configName
    });
  };

  const handleDeleteDialogClose = () => {
    setDeleteDialog({
      open: false,
      configId: '',
      configName: ''
    });
  };

  const handleDeleteConfirmed = () => {
    // Log configuration deletion confirmed
    if (activityLogger && deleteDialog.configId) {
      activityLogger.logConfigurationDelete(deleteDialog.configId, deleteDialog.configName);
    }
    
    fetchConfigurations(); // Refresh the list
    setDeleteDialog({
      open: false,
      configId: '',
      configName: ''
    });
  };

  return (
    <Box sx={{
      width: '100%',
      p: { xs: 2, sm: 2, md: 3 },
      mt: { xs: '64px', md: 0 }
    }}>
      {authLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2, ml: 2 }}>
            Loading authentication...
          </Typography>
        </Box>
      ) : (
        <>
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
              <SettingsIcon sx={{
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
                Configurations
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <TextField
                size="small"
                placeholder="Search configurations"
                value={searchQuery}
                onChange={handleSearchChange}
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
                onClick={handleCreatePage}
                sx={{
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  borderRadius: '12px',
                  textTransform: 'none'
                }}
              >
                Create Configuration
              </Button>
            </Box>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Paper sx={{ width: '100%', mb: 2, borderRadius: 2 }}>
            <TableContainer>
              <Table sx={{ minWidth: 750 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Services</TableCell>
                    <TableCell>Usage</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} sx={{ textAlign: 'center', py: 4 }}>
                        <CircularProgress size={40} />
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                          Loading configurations...
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : configurations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} sx={{ textAlign: 'center', py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No configurations found. Create your first configuration to get started.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    configurations.map((config) => (
                      <TableRow 
                        key={config.id}
                        onClick={() => router.push(`/configurations/create?edit=${config.id}`)}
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
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                              {config.name}
                            </Typography>
                            {config.description && (
                              <Typography variant="caption" color="text.secondary">
                                {config.description}
                              </Typography>
                            )}
                            {config.isDefault && (
                              <Chip 
                                label="Default" 
                                size="small" 
                                sx={{ 
                                  ml: 1, 
                                  bgcolor: 'rgba(99, 102, 241, 0.1)', 
                                  color: '#6366F1',
                                  height: 20,
                                  fontSize: '0.7rem'
                                }} 
                              />
                            )}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={config.status.charAt(0).toUpperCase() + config.status.slice(1)}
                            size="small"
                            sx={{
                              ...getStatusColor(config.status),
                              borderRadius: '16px',
                              fontWeight: 500,
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                            {config.services.slice(0, 3).map((service, index) => (
                              <Chip
                                key={index}
                                label={service}
                                size="small"
                                sx={{
                                  bgcolor: 'rgba(99, 102, 241, 0.1)',
                                  color: '#6366F1',
                                  borderRadius: '16px',
                                  fontWeight: 500,
                                  fontSize: '0.7rem',
                                  height: 20
                                }}
                              />
                            ))}
                            {config.services.length > 3 && (
                              <Chip
                                label={`+${config.services.length - 3}`}
                                size="small"
                                sx={{
                                  bgcolor: 'rgba(107, 114, 128, 0.1)',
                                  color: '#6B7280',
                                  borderRadius: '16px',
                                  fontWeight: 500,
                                  fontSize: '0.7rem',
                                  height: 20
                                }}
                              />
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {config.usageCount.toLocaleString()}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            sessions
                          </Typography>
                        </TableCell>
                       
                        <TableCell>
                          <Typography variant="body2">
                            {config.created}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            by {config.createdBy}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                            {config.status === 'published' && (
                              <Button
                                variant="outlined"
                                size="small"
                                startIcon={<VisibilityIcon />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const publicUrl = config.publicUrl;
                                  if (publicUrl) {
                                    window.open(publicUrl, '_blank');
                                  } else {
                                    window.open(`/verify/${config.id.substring(0, 8)}`, '_blank');
                                  }
                                }}
                                sx={{
                                  color: '#6366F1',
                                  borderColor: '#6366F1',
                                  textTransform: 'none',
                                  minWidth: 'auto',
                                  px: 1,
                                  '&:hover': {
                                    borderColor: '#4F46E5',
                                    bgcolor: 'rgba(99, 102, 241, 0.04)'
                                  }
                                }}
                              >
                                View
                              </Button>
                            )}
                            
                            <IconButton
                              size="small"
                              onClick={(e) => handleActionMenu(e, config.id, config.name)}
                              sx={{
                                color: 'text.secondary',
                                '&:hover': {
                                  bgcolor: 'action.hover'
                                }
                              }}
                            >
                              <MoreVertIcon />
                            </IconButton>
                          </Box>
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
          </Paper>

          {/* Action Menu */}
          <Menu
            anchorEl={actionMenuAnchor?.element}
            open={!!actionMenuAnchor}
            onClose={handleCloseActionMenu}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'right',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
          >
            <MenuItem onClick={() => actionMenuAnchor && handleViewConfiguration(actionMenuAnchor.configId)}>
              <VisibilityIcon sx={{ mr: 1, fontSize: '1.2rem' }} />
              View Details
            </MenuItem>
            
            <MenuItem onClick={() => actionMenuAnchor && handleEditConfiguration(actionMenuAnchor.configId)}>
              <EditIcon sx={{ mr: 1, fontSize: '1.2rem' }} />
              Edit Configuration
            </MenuItem>
            
            <MenuItem onClick={() => actionMenuAnchor && handleDuplicateConfiguration(actionMenuAnchor.configId)}>
              <ContentCopyIcon sx={{ mr: 1, fontSize: '1.2rem' }} />
              Duplicate
            </MenuItem>
            
            <Divider />
            
            <MenuItem 
              onClick={() => {
                if (actionMenuAnchor) {
                  const config = configurations.find(c => c.id === actionMenuAnchor.configId);
                  if (config) {
                    handleToggleStatus(actionMenuAnchor.configId, config.status);
                  }
                }
              }}
            >
              {actionMenuAnchor && (() => {
                const config = configurations.find(c => c.id === actionMenuAnchor.configId);
                const isPublished = config?.status === 'published';
                return (
                  <>
                    {isPublished ? (
                      <UnpublishedIcon sx={{ mr: 1, fontSize: '1.2rem' }} />
                    ) : (
                      <PublishIcon sx={{ mr: 1, fontSize: '1.2rem' }} />
                    )}
                    {isPublished ? 'Unpublish' : 'Publish'}
                  </>
                );
              })()}
            </MenuItem>
            
            <Divider />
            
            <MenuItem 
              onClick={() => actionMenuAnchor && handleDeleteConfiguration(actionMenuAnchor.configId, actionMenuAnchor.configName)}
              sx={{ color: 'error.main' }}
            >
              <DeleteIcon sx={{ mr: 1, fontSize: '1.2rem' }} />
              Delete
            </MenuItem>
          </Menu>

          <DeleteConfigurationDialog
            open={deleteDialog.open}
            onClose={handleDeleteDialogClose}
            onDeleted={handleDeleteConfirmed}
            configurationId={deleteDialog.configId}
            configurationName={deleteDialog.configName}
          />
        </>
      )}
    </Box>
  );
} 