'use client';

import { Box, Paper, Typography, Alert } from '@mui/material';
import { useAuth } from '@/lib/auth';

export default function AuthDebug() {
  const { user, organization, token, isLoading, isAuthenticated } = useAuth();

  return (
    <Paper sx={{ p: 2, mb: 2, bgcolor: 'background.paper' }}>
      <Typography variant="h6" gutterBottom>
        Authentication Debug Info
      </Typography>
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>Is Loading:</strong> {isLoading ? 'Yes' : 'No'}
        </Typography>
      </Box>
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>Is Authenticated:</strong> {isAuthenticated ? 'Yes' : 'No'}
        </Typography>
      </Box>
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>Has Token:</strong> {token ? 'Yes' : 'No'}
        </Typography>
      </Box>
      
      {token && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="body2">
            <strong>Token Preview:</strong> {token.substring(0, 20)}...
          </Typography>
        </Box>
      )}
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>User:</strong> {user ? `${user.full_name} (${user.email})` : 'None'}
        </Typography>
      </Box>
      
      <Box sx={{ mb: 1 }}>
        <Typography variant="body2">
          <strong>Organization:</strong> {organization ? `${organization.business_name} (${organization.id})` : 'None'}
        </Typography>
      </Box>
      
      {!isAuthenticated && !isLoading && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          User appears to be logged out. Check localStorage for auth data.
        </Alert>
      )}
    </Paper>
  );
} 