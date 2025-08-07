'use client';

import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Logo from '@/components/Logo';
import Link from 'next/link';

export default function VerifyEmail() {
  const [verificationStatus, setVerificationStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const searchParams = useSearchParams();

  useEffect(() => {
    const verifyEmail = async () => {
      const token = searchParams.get('token');
      const type = searchParams.get('type');

      if (!token) {
        setVerificationStatus('error');
        setMessage('Invalid verification link. Please try again or contact support.');
        return;
      }

      try {
        const response = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token, type }),
        });

        const result = await response.json();

        if (result.success) {
          setVerificationStatus('success');
          setMessage('Your email has been verified successfully! You can now sign in to your account.');
        } else {
          setVerificationStatus('error');
          setMessage(result.error || 'Email verification failed. Please try again.');
        }
      } catch (error) {
        console.error('Verification error:', error);
        setVerificationStatus('error');
        setMessage('An error occurred during verification. Please try again.');
      }
    };

    verifyEmail();
  }, [searchParams]);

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
          
          {verificationStatus === 'loading' && (
            <>
              <CircularProgress sx={{ mb: 4, color: '#6366F1' }} />
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
                Verifying your email...
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Please wait while we verify your email address.
              </Typography>
            </>
          )}

          {verificationStatus === 'success' && (
            <>
              <Typography variant="h4" sx={{ fontWeight: 600, mb: 2, color: '#10B981' }}>
                Email Verified!
              </Typography>
              <Alert severity="success" sx={{ mb: 4 }}>
                {message}
              </Alert>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Your AutoVerify account is now active. You can start setting up your verification system.
              </Typography>
              <Button
                component={Link}
                href="/login"
                variant="contained"
                sx={{
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  borderRadius: '12px',
                  textTransform: 'none',
                  px: 4,
                  py: 1.5,
                }}
              >
                Sign In to Your Account
              </Button>
            </>
          )}

          {verificationStatus === 'error' && (
            <>
              <Typography variant="h4" sx={{ fontWeight: 600, mb: 2, color: '#EF4444' }}>
                Verification Failed
              </Typography>
              <Alert severity="error" sx={{ mb: 4 }}>
                {message}
              </Alert>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
                If you continue to have issues, please contact our support team.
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
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
} 