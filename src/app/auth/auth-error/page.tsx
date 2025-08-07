'use client';

import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
} from '@mui/material';
import { useSearchParams } from 'next/navigation';
import Logo from '@/components/Logo';
import Link from 'next/link';

export default function AuthError() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error') || 'An authentication error occurred';

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      bgcolor: 'background.default',
      p: 4,
    }}>
      <Card sx={{ maxWidth: 500, textAlign: 'center' }}>
        <CardContent sx={{ p: 6 }}>
          <Box sx={{ mb: 4 }}>
            <Logo />
          </Box>
          
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 2, color: '#EF4444' }}>
            Authentication Failed
          </Typography>
          
          <Alert severity="error" sx={{ mb: 4 }}>
            {error}
          </Alert>
          
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            We couldn&apos;t verify your email address. This might be because:
          </Typography>
          
          <Box sx={{ textAlign: 'left', mb: 4 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              • The verification link has expired
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              • The link has already been used
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              • There was a technical issue
            </Typography>
          </Box>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            Please try signing up again or contact our support team if the issue persists.
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button
              component={Link}
              href="/signup"
              variant="outlined"
              sx={{
                borderColor: '#6366F1',
                color: '#6366F1',
                '&:hover': { 
                  borderColor: '#4F46E5',
                  bgcolor: '#6366F1',
                  color: 'white'
                },
                borderRadius: '12px',
                textTransform: 'none',
                px: 3,
              }}
            >
              Try Again
            </Button>
            <Button
              component={Link}
              href="/login"
              variant="contained"
              sx={{
                bgcolor: '#6366F1',
                '&:hover': { bgcolor: '#4F46E5' },
                borderRadius: '12px',
                textTransform: 'none',
                px: 3,
              }}
            >
              Sign In
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
} 