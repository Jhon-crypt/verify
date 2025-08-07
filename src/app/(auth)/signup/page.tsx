'use client';

import {
  Box,
  Typography,
  TextField,
  Button,
  MenuItem,
  InputAdornment,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  Alert,
} from '@mui/material';
import { useState, useEffect } from 'react';
import Logo from '@/components/Logo';
import Link from 'next/link';
import { 
  PersonalInfoStep, 
  BusinessInfoStep, 
  CountryOption, 
  BUSINESS_TYPES,
  INDUSTRY_CATEGORIES 
} from '@/types/signup';
import { supabase } from '@/lib/supabase';

interface FormErrors {
  [key: string]: string;
}

export default function SignUp() {
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  
  // Email verification state
  const [emailVerified, setEmailVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [emailVerificationLoading, setEmailVerificationLoading] = useState(false);

  // Form data for personal information
  const [personalInfo, setPersonalInfo] = useState<PersonalInfoStep>({
    firstName: '',
    lastName: '',
    email: '',
    country: '',
    phone: '',
    password: '',
  });

  // Form data for business information
  const [businessInfo, setBusinessInfo] = useState<BusinessInfoStep>({
    businessName: '',
    businessType: '',
    industryCategory: '',
    businessDescription: '',
    registrationNumber: '',
    taxId: '',
    website: '',
    businessPhone: '',
    businessEmail: '',
    stateProvince: '',
    city: '',
    businessAddress: '',
    postalCode: '',
  });

  const steps = ['Personal Information', 'Business Information', 'Email Verification'];

  // Fetch countries on component mount
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await fetch('/api/countries');
        const data = await response.json();
        if (data.success) {
          setCountries(data.countries);
        }
      } catch (error) {
        console.error('Error fetching countries:', error);
      }
    };

    fetchCountries();
  }, []);

  // Check for email verification status from URL parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const verified = urlParams.get('verified');
    
    if (verified === 'true') {
      setEmailVerified(true);
      setCurrentStep(2); // Ensure we're on step 3 (email verification)
      
      // Clean up URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  // Auto-redirect after email verification
  useEffect(() => {
    if (emailVerified) {
      const timer = setTimeout(() => {
        window.location.href = '/login';
      }, 5000); // Redirect after 5 seconds

      return () => clearTimeout(timer);
    }
  }, [emailVerified]);

  const validatePersonalInfo = (): boolean => {
    const newErrors: FormErrors = {};

    if (!personalInfo.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!personalInfo.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!personalInfo.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(personalInfo.email)) newErrors.email = 'Email is invalid';
    if (!personalInfo.country) newErrors.country = 'Country is required';
    if (!personalInfo.phone.trim()) newErrors.phone = 'Phone number is required';
    if (!personalInfo.password) newErrors.password = 'Password is required';
    else if (personalInfo.password.length < 8) newErrors.password = 'Password must be at least 8 characters';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateBusinessInfo = (): boolean => {
    const newErrors: FormErrors = {};

    if (!businessInfo.businessName.trim()) newErrors.businessName = 'Business name is required';
    if (!businessInfo.businessType) newErrors.businessType = 'Business type is required';
    if (!businessInfo.industryCategory) newErrors.industryCategory = 'Industry category is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePersonalInfoChange = (field: keyof PersonalInfoStep) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setPersonalInfo(prev => ({
      ...prev,
      [field]: event.target.value,
    }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleBusinessInfoChange = (field: keyof BusinessInfoStep) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setBusinessInfo(prev => ({
      ...prev,
      [field]: event.target.value,
    }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleNext = () => {
    if (currentStep === 0) {
      if (validatePersonalInfo()) {
        setCurrentStep(1);
      }
    } else if (currentStep === 1) {
      if (validateBusinessInfo()) {
        handleSignup();
      }
    }
    // Step 3 is now just informational - no action needed
  };

  const handleBack = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSignup = async () => {
    setLoading(true);
    setErrors({});

    try {
      // First, call our API to check for duplicates and create organization
      const prepareResponse = await fetch('/api/auth/prepare-signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personal: personalInfo,
          business: businessInfo,
          signupSource: 'website',
        }),
      });

      const prepareResult = await prepareResponse.json();

      if (!prepareResult.success) {
        setErrors({ general: prepareResult.error || 'Signup preparation failed' });
        return;
      }

      // Use client-side Supabase auth signup
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: personalInfo.email,
        password: personalInfo.password,
        options: {
          emailRedirectTo: `${window.location.origin}/signup?verified=true`,
          data: {
            full_name: `${personalInfo.firstName} ${personalInfo.lastName}`,
            first_name: personalInfo.firstName,
            last_name: personalInfo.lastName,
            phone: personalInfo.phone,
            organization_id: prepareResult.organizationId,
            business_name: businessInfo.businessName,
            industry: businessInfo.industryCategory,
            business_type: businessInfo.businessType,
            role: 'merchant',
            is_business_owner: true,
            signup_source: 'website'
          }
        }
      });

      if (authError) {
        console.error('Client-side auth error:', authError);
        // Cleanup the organization that was created
        await fetch('/api/auth/cleanup-signup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            organizationId: prepareResult.organizationId
          }),
        });
        
        if (authError.message.includes('already registered')) {
          setErrors({ general: 'Email address is already registered' });
        } else {
          setErrors({ general: 'Failed to create user account' });
        }
        return;
      }

      if (authData.user) {
        // Complete the signup process
        const completeResponse = await fetch('/api/auth/complete-signup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: authData.user.id,
            organizationId: prepareResult.organizationId,
            personal: personalInfo,
            business: businessInfo,
            signupSource: 'website'
          }),
        });

        const completeResult = await completeResponse.json();

        if (completeResult.success) {
          // Move to email verification step instead of showing completion
          setCurrentStep(2);
        } else {
          setErrors({ general: completeResult.error || 'Signup completion failed' });
        }
      }

    } catch (error) {
      console.error('Signup error:', error);
      setErrors({ general: 'An error occurred during signup. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  // Email verification functions
  const handleResendEmail = async () => {
    if (resendCooldown > 0) return;

    setEmailVerificationLoading(true);
    setErrors({});

    try {
      // Resend the email verification
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: personalInfo.email,
        options: {
          emailRedirectTo: `${window.location.origin}/signup?verified=true`,
        }
      });

      if (error) {
        setErrors({ general: 'Failed to resend email. Please try again.' });
      } else {
        // Start cooldown timer
        setResendCooldown(60);
        const timer = setInterval(() => {
          setResendCooldown((prev) => {
            if (prev <= 1) {
              clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    } catch (error) {
      console.error('Resend email error:', error);
      setErrors({ general: 'An error occurred while resending email. Please try again.' });
    } finally {
      setEmailVerificationLoading(false);
    }
  };

  const getSelectedCountry = () => {
    return countries.find(c => c.code === personalInfo.country);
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
            Let&apos;s setup your
            <br />
            Verification System
          </Typography>

          <Typography variant="body1" sx={{ 
            fontSize: '1.125rem',
            opacity: 0.8,
            mb: 6 
          }}>
            All-in-one solution for your business verification needs.
            Set up your verification system in minutes and start verifying users instantly.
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
            &quot;The verification process is seamless and the integration was super easy.
            Definitely recommend for any business looking for a reliable verification system!&quot;
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography sx={{ fontWeight: 600 }}>Sarah Chen</Typography>
            <Typography sx={{ opacity: 0.8 }}>CTO at TechFlow</Typography>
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

        <Box sx={{ maxWidth: 480, mx: 'auto', width: '100%' }}>
          <Typography variant="h4" sx={{ 
            fontWeight: 600,
            mb: 1
          }}>
            Let&apos;s get started
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Create your account to start setting up your verification system
          </Typography>

          {/* Stepper */}
          <Stepper activeStep={currentStep} sx={{ mb: 6 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {/* Error Alert */}
          {errors.general && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {errors.general}
            </Alert>
          )}

          {/* Step 1: Personal Information */}
          {currentStep === 0 && (
            <Box sx={{ display: 'grid', gap: 3 }}>
              <Box sx={{ 
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2
              }}>
                <TextField
                  label="First name"
                  fullWidth
                  value={personalInfo.firstName}
                  onChange={handlePersonalInfoChange('firstName')}
                  error={!!errors.firstName}
                  helperText={errors.firstName}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
                <TextField
                  label="Last name"
                  fullWidth
                  value={personalInfo.lastName}
                  onChange={handlePersonalInfoChange('lastName')}
                  error={!!errors.lastName}
                  helperText={errors.lastName}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
              </Box>

              <TextField
                label="Email"
                type="email"
                fullWidth
                value={personalInfo.email}
                onChange={handlePersonalInfoChange('email')}
                error={!!errors.email}
                helperText={errors.email}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              <TextField
                select
                label="Country"
                fullWidth
                value={personalInfo.country}
                onChange={handlePersonalInfoChange('country')}
                error={!!errors.country}
                helperText={errors.country}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              >
                <MenuItem value="">Select a country</MenuItem>
                {countries.map((country) => (
                  <MenuItem key={country.code} value={country.code}>
                    {country.flag} {country.name}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="Phone number"
                fullWidth
                value={personalInfo.phone}
                onChange={handlePersonalInfoChange('phone')}
                error={!!errors.phone}
                helperText={errors.phone}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      {getSelectedCountry()?.dialCode || '+1'}
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              <TextField
                label="Password"
                type="password"
                fullWidth
                value={personalInfo.password}
                onChange={handlePersonalInfoChange('password')}
                error={!!errors.password}
                helperText={errors.password}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              <Button
                onClick={handleNext}
                variant="contained"
                fullWidth
                sx={{
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  borderRadius: '12px',
                  textTransform: 'none',
                  py: 1.5,
                  fontSize: '1rem',
                }}
              >
                Next: Business Information
              </Button>
            </Box>
          )}

          {/* Step 2: Business Information */}
          {currentStep === 1 && (
            <Box sx={{ display: 'grid', gap: 3 }}>
              <TextField
                label="Business Name"
                fullWidth
                value={businessInfo.businessName}
                onChange={handleBusinessInfoChange('businessName')}
                error={!!errors.businessName}
                helperText={errors.businessName}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              <Box sx={{ 
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2
              }}>
                <TextField
                  select
                  label="Business Type"
                  fullWidth
                  value={businessInfo.businessType}
                  onChange={handleBusinessInfoChange('businessType')}
                  error={!!errors.businessType}
                  helperText={errors.businessType}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                >
                  <MenuItem value="">Select business type</MenuItem>
                  {BUSINESS_TYPES.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  label="Industry Category"
                  fullWidth
                  value={businessInfo.industryCategory}
                  onChange={handleBusinessInfoChange('industryCategory')}
                  error={!!errors.industryCategory}
                  helperText={errors.industryCategory}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                >
                  <MenuItem value="">Select industry</MenuItem>
                  {INDUSTRY_CATEGORIES.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>

              <TextField
                label="Business Description (Optional)"
                fullWidth
                multiline
                rows={3}
                value={businessInfo.businessDescription}
                onChange={handleBusinessInfoChange('businessDescription')}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              <Box sx={{ 
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2
              }}>
                <TextField
                  label="Registration Number (Optional)"
                  fullWidth
                  value={businessInfo.registrationNumber}
                  onChange={handleBusinessInfoChange('registrationNumber')}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
                <TextField
                  label="Website (Optional)"
                  fullWidth
                  value={businessInfo.website}
                  onChange={handleBusinessInfoChange('website')}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  onClick={handleBack}
                  variant="outlined"
                  sx={{
                    borderColor: '#6366F1',
                    color: '#6366F1',
                    '&:hover': { borderColor: '#4F46E5' },
                    borderRadius: '12px',
                    textTransform: 'none',
                    py: 1.5,
                    flex: 1,
                  }}
                >
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  variant="contained"
                  disabled={loading}
                  sx={{
                    bgcolor: '#6366F1',
                    '&:hover': { bgcolor: '#4F46E5' },
                    borderRadius: '12px',
                    textTransform: 'none',
                    py: 1.5,
                    fontSize: '1rem',
                    flex: 2,
                  }}
                >
                  {loading ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Create Account'
                  )}
                </Button>
              </Box>
            </Box>
          )}

          {/* Step 3: Email Verification */}
          {currentStep === 2 && !emailVerified && (
            <Box sx={{ display: 'grid', gap: 3 }}>
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ mb: 1, color: '#6366F1' }}>
                  Check Your Email
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  We&apos;ve sent a verification link to <strong>{personalInfo.email}</strong>
                </Typography>
              </Box>

              <Alert severity="info" sx={{ borderRadius: '12px' }}>
                Please check your email inbox and spam folder for the verification link. 
                Click the link to verify your email and activate your account.
                The link expires in 1 hour.
              </Alert>

              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                  After clicking the verification link in your email, you&apos;ll see the confirmation here.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Keep this page open and check your email.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  onClick={handleBack}
                  variant="outlined"
                  sx={{
                    borderColor: '#6366F1',
                    color: '#6366F1',
                    '&:hover': { borderColor: '#4F46E5' },
                    borderRadius: '12px',
                    textTransform: 'none',
                    py: 1.5,
                    flex: 1,
                  }}
                >
                  Back
                </Button>
                <Button
                  component={Link}
                  href="/login"
                  variant="outlined"
                  sx={{
                    borderColor: '#6366F1',
                    color: '#6366F1',
                    '&:hover': { borderColor: '#4F46E5' },
                    borderRadius: '12px',
                    textTransform: 'none',
                    py: 1.5,
                    fontSize: '1rem',
                    flex: 2,
                  }}
                >
                  Login
                </Button>
              </Box>

              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Didn&apos;t receive the email?
                </Typography>
                <Button
                  onClick={handleResendEmail}
                  variant="text"
                  disabled={resendCooldown > 0 || emailVerificationLoading}
                  sx={{
                    color: '#6366F1',
                    textTransform: 'none',
                    '&:hover': { bgcolor: 'rgba(99, 102, 241, 0.04)' },
                  }}
                >
                  {resendCooldown > 0 
                    ? `Resend in ${resendCooldown}s` 
                    : 'Resend Link'
                  }
                </Button>
              </Box>
            </Box>
          )}

          {/* Step 3: Email Verified Success */}
          {currentStep === 2 && emailVerified && (
            <Box sx={{ display: 'grid', gap: 3 }}>
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ mb: 1, color: '#6366F1' }}>
                  Welcome to AutoVerify! 🎉
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Your email has been verified successfully! Your account is now active and ready to use.
                </Typography>
              </Box>

              <Alert severity="success" sx={{ borderRadius: '12px' }}>
                Account created and verified successfully! You can now access your dashboard.
              </Alert>

              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                  You&apos;ll be automatically redirected to your dashboard shortly.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Or click the button below to go to your dashboard immediately.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  component={Link}
                  href="/login"
                  variant="outlined"
                  sx={{
                    borderColor: '#6366F1',
                    color: '#6366F1',
                    '&:hover': { borderColor: '#4F46E5' },
                    borderRadius: '12px',
                    textTransform: 'none',
                    py: 1.5,
                    flex: 1,
                  }}
                >
                  Sign In
                </Button>
              </Box>
            </Box>
          )}

          <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 4 }}>
            Already have an account?{' '}
            <Link href="/login" style={{ 
              color: '#6366F1',
              textDecoration: 'none',
              fontWeight: 500
            }}>
              Sign in
            </Link>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
} 