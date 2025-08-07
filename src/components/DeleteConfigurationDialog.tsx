import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Chip
} from '@mui/material';
import { useState, useEffect } from 'react';
import WarningIcon from '@mui/icons-material/Warning';
import DeleteIcon from '@mui/icons-material/Delete';
import { useApiClient } from '@/hooks/useApiClient';

interface Session {
  id: string;
  external_reference: string;
  status: string;
  created_at: string;
}

interface DeleteConfigurationDialogProps {
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
  configurationId: string;
  configurationName: string;
}

export default function DeleteConfigurationDialog({ 
  open, 
  onClose, 
  onDeleted, 
  configurationId, 
  configurationName 
}: DeleteConfigurationDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionCount, setSessionCount] = useState(0);
  const { get, delete: deleteRequest } = useApiClient();

  // Fetch sessions when dialog opens
  useEffect(() => {
    if (open && configurationId) {
      fetchSessions();
    }
  }, [open, configurationId]);

  const fetchSessions = async () => {
    setIsLoading(true);
    setError('');

    try {
      const { data, error: apiError } = await get<{
        sessions: Session[];
        totalCount: number;
      }>(`/api/configurations/${configurationId}/sessions`);

      if (apiError) {
        throw new Error(apiError);
      }

      setSessions(data.sessions || []);
      setSessionCount(data.totalCount || 0);
    } catch (err) {
      console.error('Error fetching sessions:', err);
      setError('Failed to check for related sessions');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setError('');

    try {
      const { error: apiError } = await deleteRequest(`/api/configurations/${configurationId}?forceCascade=true`);

      if (apiError) {
        throw new Error(apiError);
      }

      onDeleted();
      onClose();
    } catch (err) {
      console.error('Error deleting configuration:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete configuration');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    if (!isDeleting) {
      setError('');
      setSessions([]);
      setSessionCount(0);
      onClose();
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'success';
      case 'failed':
        return 'error';
      case 'pending':
      case 'in_progress':
        return 'warning';
      default:
        return 'default';
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)'
        }
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <WarningIcon color="warning" />
          <Typography variant="h6" fontWeight={600}>
            Delete Configuration
          </Typography>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Are you sure you want to delete the configuration <strong>&quot;{configurationName}&quot;</strong>?
            </Typography>

            {sessionCount > 0 && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Warning:</strong> This configuration has {sessionCount} related verification session{sessionCount > 1 ? 's' : ''}.
                </Typography>
                <Typography variant="body2">
                  Deleting this configuration will also permanently delete all related sessions and their data.
                </Typography>
              </Alert>
            )}

            {sessions.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                  Related Sessions {sessionCount > 5 && `(showing first 5 of ${sessionCount})`}:
                </Typography>
                <List dense sx={{ bgcolor: 'grey.50', borderRadius: 1, maxHeight: 200, overflow: 'auto' }}>
                  {sessions.slice(0, 5).map((session) => (
                    <ListItem key={session.id} divider>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'space-between' }}>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                              {session.external_reference || session.id.substring(0, 8) + '...'}
                            </Typography>
                            <Chip
                              label={session.status}
                              size="small"
                              color={getStatusColor(session.status)}
                              sx={{ fontSize: '0.7rem', height: 20 }}
                            />
                          </Box>
                        }
                        secondary={`Created: ${formatDate(session.created_at)}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}

            <Alert severity="error" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>This action cannot be undone.</strong> All configuration data{sessionCount > 0 ? ' and related sessions' : ''} will be permanently deleted.
              </Typography>
            </Alert>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
          </Box>
        )}
      </DialogContent>
      
      <DialogActions sx={{ p: 2.5, pt: 1.5 }}>
        <Button 
          onClick={handleClose}
          disabled={isDeleting}
          sx={{ 
            color: 'text.secondary',
            '&:hover': {
              bgcolor: 'action.hover'
            }
          }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          startIcon={isDeleting ? <CircularProgress size={16} /> : <DeleteIcon />}
          onClick={handleDelete}
          disabled={isLoading || isDeleting}
          sx={{
            bgcolor: 'error.main',
            '&:hover': { bgcolor: 'error.dark' },
            borderRadius: '8px',
            textTransform: 'none'
          }}
        >
          {isDeleting ? 'Deleting...' : `Delete Configuration${sessionCount > 0 ? ` & ${sessionCount} Session${sessionCount > 1 ? 's' : ''}` : ''}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
} 