import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Paper,
  IconButton,
  Alert,
  CircularProgress
} from '@mui/material';
import { useState } from 'react';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { useApiClient } from '@/hooks/useApiClient';

interface GenerateApiKeyDialogProps {
  open: boolean;
  onClose: () => void;
  onApiKeyGenerated?: () => void;
}

export default function GenerateApiKeyDialog({ open, onClose, onApiKeyGenerated }: GenerateApiKeyDialogProps) {
  const [keyName, setKeyName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copiedToClipboard, setCopiedToClipboard] = useState(false);
  const { post } = useApiClient();

  const handleSubmit = async () => {
    if (!keyName.trim()) {
      setError('Please enter a name for your API key');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const { data, error: apiError } = await post<{
        success: boolean;
        apiKey: {
          key: string;
        };
        error?: string;
      }>('/api/api-keys', {
        name: keyName.trim(),
      });

      if (apiError) {
        throw new Error(apiError);
      }

      if (!data.success) {
        throw new Error(data.error || 'Failed to generate API key');
      }

      setGeneratedKey(data.apiKey.key);
      if (onApiKeyGenerated) {
        onApiKeyGenerated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate API key');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyKey = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopiedToClipboard(true);
      setTimeout(() => setCopiedToClipboard(false), 2000);
    }
  };

  const handleClose = () => {
    setKeyName('');
    setError('');
    setGeneratedKey(null);
    setCopiedToClipboard(false);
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
          {generatedKey ? 'API Key Generated' : 'Generate New API Key'}
        </Typography>
      </DialogTitle>
      <DialogContent>
        {!generatedKey ? (
          <Box sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Give your API key a name to help you identify it later.
            </Typography>
            <TextField
              autoFocus
              label="API Key Name"
              fullWidth
              value={keyName}
              onChange={(e) => {
                setKeyName(e.target.value);
                setError('');
              }}
              error={!!error}
              helperText={error}
              disabled={isLoading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 1.5
                }
              }}
            />
          </Box>
        ) : (
          <Box sx={{ mt: 1 }}>
            <Alert severity="success" sx={{ mb: 2 }}>
              Your API key has been generated successfully!
            </Alert>
            
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              <strong>Important:</strong> This is the only time you&apos;ll see the full API key. 
              Make sure to copy it and store it securely.
            </Typography>
            
            <Typography variant="body2" fontWeight={500} sx={{ mb: 1 }}>
              API Key:
            </Typography>
            
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                bgcolor: 'grey.50',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontFamily: 'monospace',
                fontSize: '0.875rem',
                wordBreak: 'break-all'
              }}
            >
              <Typography
                sx={{
                  fontFamily: 'monospace',
                  fontSize: '0.875rem',
                  flex: 1,
                  mr: 1
                }}
              >
                {generatedKey}
              </Typography>
              <IconButton
                size="small"
                onClick={handleCopyKey}
                sx={{ 
                  color: copiedToClipboard ? 'success.main' : 'primary.main'
                }}
              >
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </Paper>
            
            {copiedToClipboard && (
              <Typography 
                variant="caption" 
                color="success.main" 
                sx={{ mt: 1, display: 'block' }}
              >
                ✓ Copied to clipboard
              </Typography>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2.5, pt: 1.5 }}>
        <Button 
          onClick={handleClose}
          sx={{ 
            color: 'text.secondary',
            '&:hover': {
              bgcolor: 'action.hover'
            }
          }}
        >
          {generatedKey ? 'Done' : 'Cancel'}
        </Button>
        {!generatedKey && (
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={isLoading}
            sx={{
              bgcolor: '#6366F1',
              '&:hover': { bgcolor: '#4F46E5' },
              borderRadius: '12px',
              textTransform: 'none'
            }}
          >
            {isLoading ? (
              <>
                <CircularProgress size={16} sx={{ mr: 1 }} />
                Generating...
              </>
            ) : (
              'Generate Key'
            )}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
} 