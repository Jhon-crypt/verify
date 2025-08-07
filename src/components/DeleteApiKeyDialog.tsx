import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress
} from '@mui/material';
import { useState } from 'react';
import { ApiKey } from '@/types/api';

interface DeleteApiKeyDialogProps {
  open: boolean;
  onClose: () => void;
  apiKey: ApiKey | null;
  onApiKeyDeleted?: () => void;
}

export default function DeleteApiKeyDialog({ 
  open, 
  onClose, 
  apiKey, 
  onApiKeyDeleted 
}: DeleteApiKeyDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (!apiKey) return null;

  const handleDelete = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/api-keys/${apiKey.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete API key');
      }

      if (onApiKeyDeleted) {
        onApiKeyDeleted();
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete API key');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setError('');
    setIsLoading(false);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)'
        }
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Typography variant="h6" fontWeight={600}>
          Delete API Key
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Are you sure you want to delete this API key?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This action cannot be undone. The API key will be immediately revoked and any applications using it will no longer have access.
          </Typography>
          <Box sx={{ 
            mt: 2, 
            p: 2, 
            bgcolor: 'action.hover',
            borderRadius: 1.5
          }}>
            <Typography variant="body2" fontWeight={500}>
              {apiKey.name}
            </Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                fontFamily: 'monospace',
                color: 'text.secondary',
                mt: 0.5
              }}
            >
              {apiKey.key.slice(0, 12)}•••••••••••
            </Typography>
          </Box>
          
          {error && (
            <Typography variant="body2" color="error" sx={{ mt: 2 }}>
              {error}
            </Typography>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2.5, pt: 1.5 }}>
        <Button
          onClick={handleClose}
          disabled={isLoading}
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
          onClick={handleDelete}
          disabled={isLoading}
          sx={{
            borderRadius: '12px',
            textTransform: 'none'
          }}
        >
          {isLoading ? (
            <>
              <CircularProgress size={16} sx={{ mr: 1, color: 'white' }} />
              Deleting...
            </>
          ) : (
            'Delete Key'
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
} 