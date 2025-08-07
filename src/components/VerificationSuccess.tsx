'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Container,
  useTheme,
  alpha,
  CircularProgress,
  Stack,
  Alert
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  Email as EmailIcon,
  Security as SecurityIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import Logo from './Logo';

interface VerificationSuccessProps {
  buttonColor?: string;
  verificationId?: string;
}

interface VerificationResult {
  overall_score: number;
  matches: {
    face_match: {
      score: number;
      status: string;
    };
    document_match: {
      score: number;
      status: string;
    };
    liveness_check: {
      score: number;
      status: string;
    };
    personal_info: {
      score: number;
      status: string;
    };
    address_check: {
      score: number;
      status: string;
    };
  };
}

const VerificationSuccess: React.FC<VerificationSuccessProps> = ({ buttonColor = '#6366F1', verificationId }) => {
  const theme = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [loadingStep, setLoadingStep] = useState(0);
  const [verificationResults, setVerificationResults] = useState<VerificationResult>({
    overall_score: 0,
    matches: {
      face_match: {
        score: 0,
        status: 'pending'
      },
      document_match: {
        score: 0,
        status: 'pending'
      },
      liveness_check: {
        score: 0,
        status: 'pending'
      },
      personal_info: {
        score: 0,
        status: 'pending'
      },
      address_check: {
        score: 0,
        status: 'pending'
      }
    }
  });

  useEffect(() => {
    let isMounted = true;
    let stepInterval: ReturnType<typeof setInterval> | null = null;

    const fetchVerificationResults = async () => {
      try {
        if (!verificationId) {
          console.log('No verification ID provided');
          throw new Error('Verification ID not provided');
        }

        console.log('Verification ID:', verificationId);

        // Get customer ID from local storage
        const customerId = localStorage.getItem(`verification_${verificationId}_customerId`);
        if (!customerId) {
          console.log('No customer ID found in localStorage');
          console.log('Available localStorage keys:', Object.keys(localStorage));
          throw new Error('Unable to retrieve verification results. Please try starting the verification process again.');
        }

        console.log('Customer ID:', customerId);

        // First, trigger the verification process
        console.log('Starting verification process...');
        const verifyResponse = await fetch(`/api/verify/${verificationId}/complete`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ customerId })
        });

        if (!verifyResponse.ok) {
          const errorData = await verifyResponse.json();
          console.error('Verification process failed:', errorData);
          throw new Error(errorData.message || 'Failed to process verification. Please try again.');
        }

        console.log('Verification process started successfully');

        // Then fetch the verification results
        console.log('Fetching verification results...');
        const response = await fetch(`/api/verify/${verificationId}/complete?customerId=${customerId}`);
        if (!response.ok) {
          const errorData = await response.json();
          console.error('Failed to fetch results:', errorData);
          throw new Error(errorData.message || 'Failed to retrieve verification results. Please try again.');
        }

        const data = await response.json();
        console.log('Verification results:', data);
        
        if (isMounted) {
          setVerificationResults(data);
          // Only stop loading after we have the results
          setIsLoading(false);
          if (stepInterval) {
            clearInterval(stepInterval);
          }
        }
      } catch (err) {
        console.error('Error in verification process:', err);
        if (isMounted) {
          // Stop loading on error
          setIsLoading(false);
          if (stepInterval) {
            clearInterval(stepInterval);
          }
        }
      }
    };

    // Start loading animation
    stepInterval = setInterval(() => {
      setLoadingStep((prev) => (prev < 4 ? prev + 1 : prev));
    }, 1000);

    // Fetch results immediately
    console.log('Starting verification process in VerificationSuccess component');
    fetchVerificationResults();

    return () => {
      isMounted = false;
      if (stepInterval) {
        clearInterval(stepInterval);
      }
    };
  }, [verificationId]);

  const getScoreColor = (score: number) => {
    if (score === 100) return '#22C55E'; // Green for 100%
    if (score === 0) return '#EF4444'; // Red for 0%
    return '#EAB308'; // Yellow/amber for partial scores
  };

  const loadingSteps = [
    'Analyzing documents...',
    'Verifying face match...',
    'Checking liveness...',
    'Validating personal info...',
    'Finalizing verification...'
  ];

  if (isLoading) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 1, md: 2 }
      }}>
        <Paper elevation={24} sx={{
          p: { xs: 3, md: 4 },
          borderRadius: 2,
          textAlign: 'center',
          background: '#ffffff',
          maxWidth: 400,
          width: '100%'
        }}>
          <Box sx={{ position: 'relative', mb: 3 }}>
            <CircularProgress
              size={60}
              thickness={4}
              sx={{
                color: buttonColor,
                opacity: 0.2
              }}
            />
            <CircularProgress
              size={60}
              thickness={4}
              sx={{
                color: buttonColor,
                position: 'absolute',
                left: 'calc(50% - 30px)',
                animation: 'none',
                transform: `rotate(-90deg)`,
              }}
              variant="determinate"
              value={(loadingStep + 1) * 20}
            />
          </Box>
          
          <Typography variant="h6" sx={{ mb: 1, color: buttonColor }}>
            Auto Verifying
          </Typography>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Please wait while we verify your identity
          </Typography>

          <Box sx={{ textAlign: 'left' }}>
            {loadingSteps.map((step, index) => (
              <Box
                key={step}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  mb: 1,
                  color: index <= loadingStep ? 'text.primary' : 'text.disabled'
                }}
              >
                {index <= loadingStep ? (
                  <CheckIcon fontSize="small" sx={{ color: theme.palette.success.main }} />
                ) : (
                  <CircularProgress size={16} sx={{ color: 'inherit' }} />
                )}
                <Typography variant="body2">
                  {step}
                </Typography>
              </Box>
            ))}
          </Box>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      p: { xs: 1, md: 2 }
    }}>
      <Container maxWidth="sm">
        <Paper elevation={24} sx={{
          p: { xs: 3, md: 4 },
          borderRadius: 2,
          background: '#ffffff',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Success Animation Circle */}
          <Box sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '500px',
            height: '500px',
            borderRadius: '50%',
            background: `${alpha(theme.palette.success.light, 0.1)}`,
            animation: 'pulse 2s infinite',
            '@keyframes pulse': {
              '0%': {
                transform: 'translate(-50%, -50%) scale(0.95)',
                opacity: 0.5
              },
              '70%': {
                transform: 'translate(-50%, -50%) scale(1)',
                opacity: 0.3
              },
              '100%': {
                transform: 'translate(-50%, -50%) scale(0.95)',
                opacity: 0.5
              }
            },
            zIndex: 0
          }} />

          <Box sx={{ position: 'relative', zIndex: 1 }}>
            {/* Overall Score */}
            <Box sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              bgcolor: alpha(getScoreColor(verificationResults.overall_score), 0.1),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
              mb: 2,
              border: `3px solid ${getScoreColor(verificationResults.overall_score)}`
            }}>
              <Typography variant="h4" sx={{
                fontWeight: 700,
                color: getScoreColor(verificationResults.overall_score)
              }}>
                {verificationResults.overall_score}%
              </Typography>
            </Box>

            {/* Success Message */}
            <Typography variant="h5" sx={{
              fontWeight: 700,
              color: '#1a202c',
              mb: 1,
              textAlign: 'center'
            }}>
              Verification Complete!
            </Typography>

            <Typography variant="body2" sx={{
              color: 'text.secondary',
              mb: 2,
              textAlign: 'center'
            }}>
              Your identity has been successfully verified. You will receive a confirmation email shortly.
            </Typography>

            {/* Warning Message for incomplete verification */}
            {verificationResults.overall_score < 100 && (
              <Alert severity="error" sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Your verification is incomplete. Please try again with correct information.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Make sure all your documents and information are clear and accurate.
                </Typography>
              </Alert>
            )}

            {/* Verification Results */}
            <Stack spacing={1} sx={{ mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                Verification Results
              </Typography>
              
              {Object.entries(verificationResults.matches).map(([key, value]) => (
                <Box key={key} sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  p: 1.5,
                  bgcolor: alpha(getScoreColor(value.score), 0.05),
                  borderRadius: 1,
                  border: `1px solid ${alpha(getScoreColor(value.score), 0.1)}`
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {value.status === 'matched' ? (
                      <CheckIcon sx={{ color: theme.palette.success.main, fontSize: 20 }} />
                    ) : (
                      <CancelIcon sx={{ color: theme.palette.error.main, fontSize: 20 }} />
                    )}
                    <Typography variant="body2" sx={{ 
                      textTransform: 'capitalize',
                      fontWeight: 500
                    }}>
                      {key.replace(/_/g, ' ')}
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{
                    fontWeight: 600,
                    color: getScoreColor(value.score)
                  }}>
                    {value.score}%
                  </Typography>
                </Box>
              ))}
            </Stack>

            {/* Info Cards */}
            <Box sx={{
              display: 'flex',
              gap: 1,
              mb: 2
            }}>
              <Paper elevation={0} sx={{
                flex: 1,
                p: 1.5,
                bgcolor: alpha(buttonColor, 0.05),
                borderRadius: 1,
                border: `1px solid ${alpha(buttonColor, 0.1)}`
              }}>
                <EmailIcon sx={{ color: buttonColor, mb: 0.5, fontSize: 20 }} />
                <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 600 }}>
                  Email Confirmation
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  Check your inbox
                </Typography>
              </Paper>

              <Paper elevation={0} sx={{
                flex: 1,
                p: 1.5,
                bgcolor: alpha(theme.palette.success.main, 0.05),
                borderRadius: 1,
                border: `1px solid ${alpha(theme.palette.success.main, 0.1)}`
              }}>
                <SecurityIcon sx={{ color: theme.palette.success.main, mb: 0.5, fontSize: 20 }} />
                <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 600 }}>
                  Verified & Secure
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  Data encrypted
                </Typography>
              </Paper>
            </Box>

            {/* Close Button */}
            <Button
              variant="contained"
              size="large"
              onClick={() => window.close()}
              sx={{
                bgcolor: buttonColor,
                color: 'white',
                py: 1.5,
                fontSize: '0.9rem',
                fontWeight: 600,
                borderRadius: 1,
                textTransform: 'none',
                width: '100%',
                '&:hover': {
                  bgcolor: buttonColor,
                  filter: 'brightness(0.9)'
                }
              }}
            >
              Close Window
            </Button>
          </Box>
        </Paper>

        {/* Powered by Section */}
        <Box sx={{
          mt: 2,
          textAlign: 'center',
          opacity: 0.9
        }}>
          <Box sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1
          }}>
            <Typography variant="caption" sx={{
              color: 'rgba(255, 255, 255, 0.7)',
              fontSize: '0.75rem',
              fontWeight: 500,
              letterSpacing: '0.5px'
            }}>
              Powered by
            </Typography>
            
            <Logo iconColor="rgba(255, 255, 255, 0.9)" textColor="rgba(255, 255, 255, 0.9)" textHighlightColor="#A855F7" />
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default VerificationSuccess; 