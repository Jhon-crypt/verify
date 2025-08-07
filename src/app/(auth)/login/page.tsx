'use client';

import {
  Box,
  Typography,
  TextField,
  Button,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import Logo from '@/components/Logo';
import Link from 'next/link';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

export default function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const router = useRouter();

  const handleChange = (field: keyof typeof formData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const result = await login(formData.email, formData.password);
      
      if (result.success) {
        // Redirect to overview page on successful login
        router.push('/overview');
      } else {
        setError(result.error || 'Login failed');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
    }}>
      {/* Left Section */}
      <Box sx={{
        flex: '0 0 40%',
        bgcolor: '#6366F1',
        p: { xs: 4, md: 8 },
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        position: 'relative',
        color: 'white',
      }}>
        <Box sx={{ mb: 8 }}>
          <Logo iconColor="#fff" textColor="#fff" textHighlightColor="#fff" />
        </Box>
        
        <Box sx={{ maxWidth: 480 }}>
          <Typography variant="h2" sx={{ 
            fontSize: { md: '3rem', lg: '3.5rem' },
            fontWeight: 600,
            mb: 4,
            lineHeight: 1.2,
          }}>
            Welcome back to
            AutoVerify
          </Typography>

          <Typography variant="body1" sx={{ 
            fontSize: '1.125rem',
            opacity: 0.8,
            mb: 6 
          }}>
            Sign in to your account to manage your verification system
            and monitor user verifications.
          </Typography>
        </Box>

        {/* Testimonial */}
        <Box sx={{
          mt: 'auto',
          p: 4,
          bgcolor: 'rgba(255, 255, 255, 0.1)',
          borderRadius: 3,
          backdropFilter: 'blur(10px)',
        }}>
          <Typography sx={{ mb: 2, fontSize: '1.125rem' }}>
            &quot;The dashboard analytics have been invaluable for tracking our verification metrics.
            The real-time insights help us make informed decisions quickly.&quot;
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography sx={{ fontWeight: 600 }}>Michael Park</Typography>
            <Typography sx={{ opacity: 0.8 }}>Head of Security at DataFlow</Typography>
          </Box>
        </Box>
      </Box>

      {/* Right Section */}
      <Box sx={{
        flex: '1',
        p: { xs: 4, md: 8 },
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
      }}>
        <Box sx={{ 
          display: { xs: 'flex', md: 'none' }, 
          mb: 4,
          justifyContent: 'center'
        }}>
          <Logo />
        </Box>

        <Box sx={{ 
          maxWidth: 480, 
          mx: 'auto', 
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          minHeight: { md: '100%' }
        }}>
          <Typography variant="h4" sx={{ 
            fontWeight: 600,
            mb: 1,
            color: 'text.primary'
          }}>
            Sign in
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Welcome back! Please enter your details
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Box sx={{ 
              display: 'grid',
              gap: 3,
            }}>
              <TextField
                label="Email"
                type="email"
                fullWidth
                required
                value={formData.email}
                onChange={handleChange('email')}
                disabled={isLoading}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                required
                value={formData.password}
                onChange={handleChange('password')}
                disabled={isLoading}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={togglePasswordVisibility}
                        edge="end"
                        disabled={isLoading}
                      >
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              <Link 
                href="/forgot-password" 
                style={{ 
                  color: '#6366F1',
                  textDecoration: 'none',
                  fontWeight: 500,
                  alignSelf: 'flex-end',
                  marginTop: '-8px'
                }}
              >
                Forgot password?
              </Link>

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={isLoading}
                sx={{
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  borderRadius: '12px',
                  textTransform: 'none',
                  py: 1.5,
                  fontSize: '1rem',
                  position: 'relative',
                }}
              >
                {isLoading ? (
                  <>
                    <CircularProgress size={20} sx={{ mr: 1 }} />
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </Button>

              <Typography variant="body2" color="text.secondary" align="center">
                Don&apos;t have an account?{' '}
                <Link href="/signup" style={{ 
                  color: '#6366F1',
                  textDecoration: 'none',
                  fontWeight: 500
                }}>
                  Sign up
                </Link>
              </Typography>
            </Box>
          </form>
        </Box>
      </Box>
    </Box>
  );
} 