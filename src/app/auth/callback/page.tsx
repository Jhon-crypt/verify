'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Box, Typography, CircularProgress } from '@mui/material';
import Logo from '@/components/Logo';

export default function AuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Check URL fragment for tokens (common with email verification)
        const fragment = window.location.hash.substring(1);
        const params = new URLSearchParams(fragment);
        
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        const type = params.get('type');
        const errorParam = params.get('error');
        const errorDescription = params.get('error_description');

        // Also check query parameters for code-based flow
        const code = searchParams.get('code');
        const next = searchParams.get('next') || '/overview';

        // Check for additional confirmation parameters
        const tokenHash = searchParams.get('token_hash') || params.get('token_hash');
        const confirmationToken = searchParams.get('confirmation_token');
        const recoveryToken = searchParams.get('recovery_token');

        // More comprehensive debugging
        console.log('=== AUTH CALLBACK DEBUG ===');
        console.log('Full URL:', window.location.href);
        console.log('Fragment:', fragment);
        console.log('Search params:', window.location.search);
        console.log('Auth callback debug:', {
          hasFragment: !!fragment,
          hasAccessToken: !!accessToken,
          hasRefreshToken: !!refreshToken,
          hasCode: !!code,
          hasTokenHash: !!tokenHash,
          hasConfirmationToken: !!confirmationToken,
          hasRecoveryToken: !!recoveryToken,
          type,
          errorParam,
          errorDescription,
          allFragmentParams: Object.fromEntries(params),
          allSearchParams: Object.fromEntries(searchParams)
        });

        // Check for errors in URL
        if (errorParam) {
          console.error('Auth error in URL:', errorParam, errorDescription);
          throw new Error(errorDescription || errorParam);
        }

        let authResult = null;

        if (accessToken && refreshToken) {
          // Handle token-based verification (email links)
          console.log('Processing token-based verification...');
          authResult = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          console.log('Token auth result:', authResult);
        } else if (code) {
          // Handle code-based verification
          console.log('Processing code-based verification...');
          authResult = await supabase.auth.exchangeCodeForSession(code);
          console.log('Code auth result:', authResult);
        } else {
          // Try using the verifyOtp method for email verification
          console.log('Trying verifyOtp method...');
          if (tokenHash && type) {
            console.log('Verifying OTP with:', { tokenHash, type });
            authResult = await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type: type as 'signup' | 'email_change' | 'email'
            });
            console.log('OTP auth result:', authResult);
          } else if (confirmationToken) {
            // Handle direct confirmation token
            console.log('Verifying confirmation token...');
            authResult = await supabase.auth.verifyOtp({
              token_hash: confirmationToken,
              type: 'signup'
            });
            console.log('Confirmation token result:', authResult);
          } else if (recoveryToken) {
            // Handle password recovery token
            console.log('Verifying recovery token...');
            authResult = await supabase.auth.verifyOtp({
              token_hash: recoveryToken,
              type: 'recovery'
            });
            console.log('Recovery token result:', authResult);
          } else {
            // Try to get the current session (user might already be logged in)
            console.log('Checking current session...');
            const sessionResult = await supabase.auth.getSession();
            console.log('Current session result:', sessionResult);
            
            if (!sessionResult?.data?.session?.user) {
            console.error('No valid authentication parameters found');
            console.log('Available fragment params:', Object.fromEntries(params));
              console.log('Available search params:', Object.fromEntries(searchParams));
            throw new Error('No authentication data found in URL');
            }
            
            authResult = sessionResult;
          }
        }

        if (authResult?.error) {
          console.error('Supabase auth error:', authResult.error);
          throw authResult.error;
        }

        if (authResult?.data?.user || authResult?.data?.session?.user) {
          const user = authResult.data.user || authResult.data.session?.user;
          console.log('User authenticated successfully:', user);
          
          // Update user status in our custom tables after successful email verification
          try {
            console.log('Calling update verification status API...');
            const updateResponse = await fetch('/api/auth/update-verification-status', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                userId: user.id,
                email: user.email
              })
            });
            
            console.log('Update response status:', updateResponse.status);
            const updateResult = await updateResponse.text();
            console.log('Update response body:', updateResult);
            
            if (!updateResponse.ok) {
              console.error('Failed to update user verification status:', updateResult);
            } else {
              console.log('User verification status updated successfully');
            }
          } catch (updateError) {
            console.error('Error updating user verification status:', updateError);
            // Don't block the flow for this error
          }
          
          setStatus('success');
          setMessage('Email verified successfully! Redirecting...');
          
          // Clear the URL fragment
          window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
          
          // Redirect after a short delay
          setTimeout(() => {
            router.push(`${next}?verified=true`);
          }, 1500);
        } else {
          console.error('No user data in auth result:', authResult);
          throw new Error('No user data received');
        }

      } catch (error) {
        console.error('Auth callback error:', error);
        
        // Enhanced error logging for debugging
        console.error('=== DETAILED ERROR INFO ===');
        console.error('Error type:', typeof error);
        console.error('Error message:', error instanceof Error ? error.message : 'Unknown error');
        console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
        console.error('Current URL:', window.location.href);
        console.error('Fragment params:', Object.fromEntries(new URLSearchParams(window.location.hash.substring(1))));
        console.error('Search params:', Object.fromEntries(searchParams));
        
        setStatus('error');
        
        // More specific error messages based on error type
        let errorMessage = 'Email verification failed';
        
        if (error instanceof Error) {
          if (error.message.includes('session_not_found')) {
            errorMessage = 'Email verification session not found or expired';
          } else if (error.message.includes('signup_disabled')) {
            errorMessage = 'Email verification is currently disabled';
          } else if (error.message.includes('email_already_confirmed')) {
            errorMessage = 'Email has already been verified';
          } else if (error.message.includes('token_hash_not_found')) {
            errorMessage = 'Invalid verification link';
          } else if (error.message.includes('expired')) {
            errorMessage = 'Verification link has expired';
          } else {
            errorMessage = `Email verification failed: ${error.message}`;
          }
        }
        
        setMessage(errorMessage);
        
        // Redirect to error page after delay
        setTimeout(() => {
          router.push(`/auth/auth-error?error=${encodeURIComponent(errorMessage)}`);
        }, 2000);
      }
    };

    handleAuthCallback();
  }, [router, searchParams]);

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      bgcolor: 'background.default',
      p: 4,
    }}>
      <Box sx={{ 
        textAlign: 'center',
        maxWidth: 400,
        p: 4
      }}>
        <Box sx={{ mb: 4 }}>
          <Logo />
        </Box>
        
        <CircularProgress 
          sx={{ 
            mb: 3,
            color: status === 'success' ? 'success.main' : status === 'error' ? 'error.main' : 'primary.main'
          }} 
        />
        
        <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
          {status === 'loading' && 'Verifying Email...'}
          {status === 'success' && 'Email Verified!'}
          {status === 'error' && 'Verification Failed'}
        </Typography>
        
        <Typography variant="body2" color="text.secondary">
          {message}
        </Typography>
      </Box>
    </Box>
  );
} 