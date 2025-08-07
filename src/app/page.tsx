'use client';

import { Box, Button, Container, Typography, Stack, Link, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import LanguageIcon from '@mui/icons-material/Language';
import Logo from '@/components/Logo';
import Image from 'next/image';
import NextLink from 'next/link';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useState, useEffect } from 'react';

const MotionTypography = motion(Typography);

const AnimatedTextLoop = () => {
  const texts = [
    "Instant Results",
    "Face Recognition",
    "Liveness Detection",
    "ID Verification",
    "Document Verification",
    "KYC Verification",
    "AML Verification",
    "Fraud Detection",
    "Risk Assessment",
    "BVN Verification",
    "NIN Verification",
    "Phone Verification",
    "Email Verification",
    "Address Verification",
    "Name Verification",
    "DOB Verification",
    "Secure & Compliant",
    "AI-Powered",
    "Easy Integration",
    "Verify Anywhere",
  ];

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % texts.length);
    }, 2000); // Reduced to 2 seconds for better visibility

    return () => clearInterval(interval);
  }, []);

  return (
    <Box sx={{ 
      minHeight: '40px',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      borderRadius: '12px',
    }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ 
            duration: 0.3,
            ease: "easeInOut"
          }}
          style={{
            position: 'absolute',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Box sx={{
            bgcolor: 'rgba(79, 70, 229, 0.1)',
            color: '#4F46E5',
            px: 3,
            py: 1,
            borderRadius: '100px',
            fontSize: '1rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            boxShadow: '0 2px 8px rgba(79, 70, 229, 0.1)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(79, 70, 229, 0.1)',
            whiteSpace: 'nowrap',
            minWidth: '200px',
            justifyContent: 'center',
          }}>
            <Box sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: '#4F46E5',
              animation: 'pulse 2s infinite',
              '@keyframes pulse': {
                '0%': {
                  transform: 'scale(0.95)',
                  boxShadow: '0 0 0 0 rgba(79, 70, 229, 0.7)',
                },
                '70%': {
                  transform: 'scale(1)',
                  boxShadow: '0 0 0 6px rgba(79, 70, 229, 0)',
                },
                '100%': {
                  transform: 'scale(0.95)',
                  boxShadow: '0 0 0 0 rgba(79, 70, 229, 0)',
                },
              },
            }} />
            {texts[currentIndex]}
          </Box>
        </motion.div>
      </AnimatePresence>
    </Box>
  );
};

export default function LandingPage() {
  return (
    <Box sx={{ 
      bgcolor: '#fff',
      color: '#111',
      minHeight: '100vh',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Wave Background */}
      <Box sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '100%',
        background: `
          radial-gradient(circle at 50% 0%, rgba(79, 70, 229, 0.15) 0%, rgba(79, 70, 229, 0.1) 25%, rgba(79, 70, 229, 0.05) 50%, transparent 75%)
        `,
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '100%',
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='100%' height='100%' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3ClinearGradient id='a' gradientTransform='rotate(45)'%3E%3Cstop offset='0' stop-color='%234F46E5' stop-opacity='.1'/%3E%3Cstop offset='1' stop-color='white' stop-opacity='.05'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M0 0c50 25 100 25 150 0s100-25 150 0 100 25 150 0v100H0z' fill='url(%23a)'/%3E%3C/svg%3E")`,
          backgroundSize: '600px 100%',
          backgroundRepeat: 'repeat-x',
          opacity: 0.5,
        }
      }} />

      <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1, px: { xs: 2, md: 6 }, py: 2 }}>
        {/* Navigation */}
        <Box sx={{
          display: { xs: 'none', md: 'flex' },
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 6,
          bgcolor: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(10px)',
          borderRadius: '100px',
          py: 1.5,
          px: 3,
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        }}>
          {/* Logo */}
          <Box sx={{ transform: 'scale(0.85)' }}>
            <Logo iconColor="#6366F1" textColor="#111" textHighlightColor="#6366F1" />
          </Box>

          {/* Center Navigation */}
          <Box sx={{ 
            display: 'flex', 
            gap: 1, 
            alignItems: 'center',
            mx: 'auto',
            px: 4,
          }}>
            <Button 
              component={Link}
              href="#services"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
              }}
              sx={{ 
                color: '#111', 
                textTransform: 'none', 
                fontSize: '0.875rem', 
                fontWeight: 500,
                px: 2,
                py: 0.75,
                minWidth: 'auto',
                '&:hover': {
                  bgcolor: 'rgba(0,0,0,0.03)'
                }
              }}>
              Services
            </Button>
            
            <Button 
              component={Link}
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
              }}
              sx={{ 
                color: '#111', 
                textTransform: 'none', 
                fontSize: '0.875rem', 
                fontWeight: 500,
                px: 2,
                py: 0.75,
                minWidth: 'auto',
                '&:hover': {
                  bgcolor: 'rgba(0,0,0,0.03)'
                }
              }}>
              How it works
            </Button>
            <Button 
              component={Link}
              href="#faq"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
              }}
              sx={{ 
                color: '#111', 
                textTransform: 'none', 
                fontSize: '0.875rem', 
                fontWeight: 500,
                px: 2,
                py: 0.75,
                minWidth: 'auto',
                '&:hover': {
                  bgcolor: 'rgba(0,0,0,0.03)'
                }
              }}>FAQ</Button>
          </Box>

          {/* Right Navigation */}
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button sx={{ 
              color: '#111', 
              textTransform: 'none', 
              fontSize: '0.875rem', 
              fontWeight: 500,
              px: 2,
              minWidth: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
            }}>
              <LanguageIcon sx={{ fontSize: 16 }} />
              EN
              <Box component="span" sx={{ fontSize: '0.5rem', opacity: 0.6 }}>▼</Box>
            </Button>
            <NextLink href="/signup" >
              <Button
                component="a"
                variant="contained"
                sx={{
                  bgcolor: '#4F46E5',
                  color: '#fff',
                  textTransform: 'none',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderRadius: '100px',
                  px: 3,
                  py: 0.75,
                  '&:hover': { bgcolor: '#4338CA' }
                }}
              >
                Sign up
              </Button>
            </NextLink>
            <NextLink href="/login" >
              <Button
                component="a"
                variant="outlined"
                sx={{
                  color: '#111',
                  textTransform: 'none',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderRadius: '100px',
                  borderColor: '#E5E7EB',
                  px: 3,
                  py: 0.75,
                }}
              >
                Log In
              </Button>
            </NextLink>
          </Box>
        </Box>

        {/* Mobile Navigation */}
        <Box sx={{
          display: { xs: 'flex', md: 'none' },
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 4,
          py: 1,
        }}>
          <Box sx={{ transform: 'scale(0.85)' }}>
            <Logo iconColor="#6366F1" textColor="#111" textHighlightColor="#6366F1" />
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <NextLink href="/login" >
              <Button
                component="a"
                variant="outlined"
                sx={{
                  color: '#111',
                  textTransform: 'none',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderRadius: '100px',
                  borderColor: '#E5E7EB',
                  px: 3,
                  py: 0.75,
                }}
              >
                Log In
              </Button>
            </NextLink>
            <NextLink href="/signup" >
              <Button
                component="a"
                variant="contained"
                sx={{
                  bgcolor: '#4F46E5',
                  color: '#fff',
                  textTransform: 'none',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  borderRadius: '100px',
                  px: 3,
                  py: 0.75,
                  '&:hover': { bgcolor: '#4338CA' }
                }}
              >
                Sign up
              </Button>
            </NextLink>
          </Box>
        </Box>

        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, 
          gap: { xs: 4, md: 8 }, 
          position: 'relative' 
        }}>
          {/* Left Side */}
          <Box sx={{ order: { xs: 2, md: 1 } }}>
            {/* App Preview */}
            <Box sx={{ 
              bgcolor: 'rgba(255,255,255,0.5)',
              borderRadius: '24px',
              p: { xs: 2, sm: 4 },
              backdropFilter: 'blur(20px)',
            }}>
              {/* Feature Tags */}
              <Box sx={{ 
                display: 'flex', 
                gap: { xs: 1, sm: 2 }, 
                mb: { xs: 4, sm: 6 },
                flexWrap: 'wrap',
              }}>
                {['Verification', 'Automation', 'Compliance', 'Security'].map((tag) => (
                  <Box
                    key={tag}
                    sx={{
                      bgcolor: tag === 'Verification' ? '#4F46E5' : 'rgba(255,255,255,0.9)',
                      color: tag === 'Verification' ? '#fff' : '#111',
                      px: 3,
                      py: 1,
                      borderRadius: '20px',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                    }}
                  >
                    {tag}
                  </Box>
                ))}
              </Box>

              <Box sx={{ 
                bgcolor: '#fff',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid rgba(0,0,0,0.1)',
                position: 'relative',
                height: { xs: '300px', sm: '480px' },
              }}>
                {/* Dashboard Preview */}
                <Box sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '100%',
                  height: '100%',
                  '& img': {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: '0% center',
                  }
                }}>
                  <Box component="img" 
                    src="/dashboard.png" 
                    alt="Dashboard Preview"
                    sx={{
                      filter: 'contrast(1.05) brightness(1.02)',
                      transform: 'scale(1.02)',
                      transition: 'all 0.3s ease-in-out',
                      '&:hover': {
                        transform: 'scale(1.03)',
                      }
                    }}
                  />
                </Box>

                {/* Overlay Elements */}
                <Box sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 15%, rgba(255,255,255,0) 85%, rgba(255,255,255,0.9) 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  p: 3,
                  pl: '12%',
                }}>
                  {/* Top Stats */}
                  <Box sx={{ 
                    display: 'flex', 
                    gap: 2,
                    alignItems: 'center'
                  }}>
                    <Box sx={{
                      bgcolor: 'rgba(255,255,255,0.9)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: '12px',
                      p: 2,
                      boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                    }}>
                      <Box sx={{
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'linear-gradient(45deg, #4F46E5, #6366F1)',
                      }}>
                        <Typography sx={{ color: '#fff', fontWeight: 600 }}>93%</Typography>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>Automated</Typography>
                        <Typography sx={{ fontSize: '0.875rem', fontWeight: 500 }}>Document Verification</Typography>
                      </Box>
                    </Box>
                  </Box>

                  {/* Bottom Stats */}
                  <Box sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                  }}>
                    <Box sx={{
                      bgcolor: 'rgba(255,255,255,0.9)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: '12px',
                      p: 2,
                      boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                    }}>
                      <Typography sx={{ fontSize: '0.75rem', color: '#6B7280', mb: 0.5 }}>Processing Time</Typography>
                      <Typography sx={{ fontSize: '1.25rem', fontWeight: 600, color: '#4F46E5' }}>2.5s</Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>

          {/* Right Side */}
          <Box sx={{ 
            order: { xs: 1, md: 2 },
            height: '100%',
            display: 'flex',
            alignItems: 'stretch',
          }}>
            <Box sx={{ 
              bgcolor: 'rgba(255,255,255,0.5)',
              borderRadius: '24px',
              p: { xs: 2, sm: 3 },
              backdropFilter: 'blur(20px)',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(99, 102, 241, 0.12) 100%)',
              position: 'relative',
              overflow: 'hidden',
              height: '100%',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 4px 24px rgba(0, 0, 0, 0.04)',
              border: '1px solid rgba(99, 102, 241, 0.08)',
            }}>
              {/* Content with relative positioning */}
              <Box sx={{ 
                position: 'relative', 
                zIndex: 1, 
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column',
                py: { xs: 1.5, sm: 2 },
                px: { xs: 1.5, sm: 2 },
              }}>
                <Box sx={{ mb: { xs: 2, sm: 3 } }}>
                  <MotionTypography
                    variant="h1"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    sx={{
                      fontSize: { xs: '1.75rem', sm: '2.25rem', md: '3rem' },
                      fontWeight: 700,
                      lineHeight: 1.2,
                      mb: { xs: 1.5, sm: 2 },
                      background: 'linear-gradient(135deg, #1a1a1a 0%, #333333 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      letterSpacing: '-0.02em',
                      maxWidth: { sm: '90%', md: '100%' },
                    }}
                  >
                    Let&apos;s setup your Verification System
                  </MotionTypography>

                  <Typography
                    sx={{
                      fontSize: { xs: '0.875rem', sm: '1rem', md: '1.125rem' },
                      color: '#666',
                      mb: { xs: 2, sm: 3 },
                      lineHeight: 1.5,
                      maxWidth: { sm: '90%', md: '85%' },
                      fontWeight: 400,
                    }}
                  >
                    Transform your business with instant, AI-powered document verification. Deploy in minutes, verify with confidence, and scale without limits.
                  </Typography>

                  <Box sx={{ 
                    display: 'flex', 
                    gap: { xs: 1, sm: 1.5 }, 
                    mb: { xs: 2, sm: 3 },
                    flexDirection: { xs: 'column', sm: 'row' },
                  }}>
                    <NextLink href="/signup" >
                      <Button
                        component="a"
                        variant="contained"
                        size="large"
                        sx={{
                          bgcolor: '#4F46E5',
                          color: '#fff',
                          textTransform: 'none',
                          fontSize: { xs: '0.875rem', sm: '1rem' },
                          fontWeight: 600,
                          borderRadius: '12px',
                          px: { xs: 2.5, sm: 3 },
                          py: { xs: 1, sm: 1.25 },
                          '&:hover': { 
                            bgcolor: '#4338CA',
                            transform: 'translateY(-1px)',
                            boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)',
                          },
                          transition: 'all 0.2s ease-in-out',
                        }}
                      >
                        Start Verifying
                      </Button>
                    </NextLink>
                    <NextLink href="/schedule-demo" >
                      <Button
                        component="a"
                        variant="outlined"
                        sx={{
                          color: '#4F46E5',
                          textTransform: 'none',
                          fontSize: { xs: '0.875rem', sm: '1rem' },
                          fontWeight: 600,
                          borderRadius: '12px',
                          borderColor: 'rgba(79, 70, 229, 0.5)',
                          px: { xs: 2.5, sm: 3 },
                          py: { xs: 1, sm: 1.25 },
                          bgcolor: 'rgba(255, 255, 255, 0.8)',
                          '&:hover': {
                            borderColor: '#4F46E5',
                            bgcolor: 'rgba(79, 70, 229, 0.05)',
                            transform: 'translateY(-1px)',
                            boxShadow: '0 4px 12px rgba(79, 70, 229, 0.1)',
                          },
                          transition: 'all 0.2s ease-in-out',
                        }}
                      >
                        Schedule Demo
                      </Button>
                    </NextLink>
                  </Box>
                </Box>

                <Box sx={{ mt: 'auto' }}>
                  <Box sx={{
                    display: 'flex',
                    gap: 2,
                    alignItems: 'center',
                    flexDirection: { xs: 'column', sm: 'row' },
                    width: '100%',
                    pt: { xs: 1.5, sm: 2 },
                    borderTop: '1px solid rgba(99, 102, 241, 0.1)',
                  }}>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.9)',
                      borderRadius: '16px',
                      p: 3,
                      width: 'fit-content',
                      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
                      mb: { xs: 3, sm: 0 },
                      flexShrink: 0,
                    }}>
                      <Typography sx={{ fontSize: '0.875rem', color: '#666', mb: 1 }}>
                        Average Verification Speed
                      </Typography>
                      <Typography sx={{ fontSize: '2.5rem', fontWeight: 700, color: '#4F46E5' }}>
                        2.5 <span style={{ fontSize: '1.25rem', color: '#666' }}>sec</span>
                      </Typography>
                    </Box>

                    <Box sx={{ 
                      flex: 1,
                      minWidth: { xs: '100%', sm: '300px' },
                      maxWidth: { sm: '400px' },
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <AnimatedTextLoop />
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Services Section */}
        <Box 
          id="services"
          sx={{ 
            mt: { xs: 8, sm: 16 }, 
            mb: { xs: 6, sm: 12 },
            position: 'relative',
            scrollMarginTop: '100px',
          }}
        >
          <Container maxWidth="lg">
            {/* Section Title */}
            <Typography 
              variant="h2" 
              sx={{
                fontSize: { xs: '2.5rem', md: '3.5rem' },
                fontWeight: 700,
                textAlign: 'center',
                mb: 2,
              }}
            >
              Our Services
            </Typography>
            <Typography 
              sx={{
                fontSize: { xs: '1rem', sm: '1.125rem' },
                color: '#666',
                textAlign: 'center',
                maxWidth: '800px',
                mx: 'auto',
                mb: 8,
              }}
            >
              Comprehensive identity verification solutions tailored to your needs
            </Typography>

            {/* Services Grid */}
            <Box sx={{ 
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: { xs: 3, md: 4 },
            }}>
              {/* Document Verification */}
              <Box sx={{
                bgcolor: '#fff',
                borderRadius: '24px',
                p: 4,
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                transition: 'transform 0.3s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-8px)',
                }
              }}>
                <Box sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '12px',
                  bgcolor: 'rgba(99, 102, 241, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 3,
                }}>
                  <Box component="img" src="/document-icon.svg" alt="" sx={{ width: 24, height: 24 }} />
                </Box>
                <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
                  Document Verification
                </Typography>
                <Typography sx={{ color: '#666', mb: 3 }}>
                  Verify identity documents with advanced AI technology and real-time validation
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {['Passport', 'ID Card', 'Driver License'].map((doc) => (
                    <Box
                      key={doc}
                      sx={{
                        bgcolor: 'rgba(99, 102, 241, 0.1)',
                        color: '#6366F1',
                        px: 2,
                        py: 0.75,
                        borderRadius: '100px',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                    >
                      {doc}
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Face Verification */}
              <Box sx={{
                bgcolor: '#fff',
                borderRadius: '24px',
                p: 4,
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                transition: 'transform 0.3s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-8px)',
                }
              }}>
                <Box sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '12px',
                  bgcolor: 'rgba(99, 102, 241, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 3,
                }}>
                  <Box component="img" src="/face-icon.svg" alt="" sx={{ width: 24, height: 24 }} />
                </Box>
                <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
                  Face Verification
                </Typography>
                <Typography sx={{ color: '#666', mb: 3 }}>
                  Biometric face matching with liveness detection to prevent fraud
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {['Liveness Check', 'Face Match', 'Anti-Spoofing'].map((feature) => (
                    <Box
                      key={feature}
                      sx={{
                        bgcolor: 'rgba(99, 102, 241, 0.1)',
                        color: '#6366F1',
                        px: 2,
                        py: 0.75,
                        borderRadius: '100px',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                    >
                      {feature}
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Address Verification */}
              <Box sx={{
                bgcolor: '#fff',
                borderRadius: '24px',
                p: 4,
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                transition: 'transform 0.3s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-8px)',
                }
              }}>
                <Box sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '12px',
                  bgcolor: 'rgba(99, 102, 241, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 3,
                }}>
                  <Box component="img" src="/address-icon.svg" alt="" sx={{ width: 24, height: 24 }} />
                </Box>
                <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
                  Address Verification
                </Typography>
                <Typography sx={{ color: '#666', mb: 3 }}>
                  Verify residential addresses with real-time database checks
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {['Utility Bills', 'Bank Statements', 'Government Records'].map((method) => (
                    <Box
                      key={method}
                      sx={{
                        bgcolor: 'rgba(99, 102, 241, 0.1)',
                        color: '#6366F1',
                        px: 2,
                        py: 0.75,
                        borderRadius: '100px',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                    >
                      {method}
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          </Container>
        </Box>

        {/* Why AutoVerify Section */}
        <Box sx={{ 
          mt: { xs: 8, sm: 16 }, 
          mb: { xs: 6, sm: 12 }, 
          p: { xs: 3, sm: 8 },
          position: 'relative',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(99, 102, 241, 0.1) 100%)',
          borderRadius: '32px',
        }}>
          <Box sx={{
            position: 'absolute',
            top: -20,
            left: '50%',
            transform: 'translateX(-50%)',
            bgcolor: 'rgba(255,255,255,0.9)',
            borderRadius: '100px',
            py: 1,
            px: 3,
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}>
            <Box component="img" 
              src="/bank-icon.svg" 
              alt=""
              sx={{ width: 20, height: 20, opacity: 0.7 }}
            />
            <Typography sx={{ fontSize: '0.875rem', color: '#666' }}>
              Verify Anywhere
            </Typography>
          </Box>

          <Typography variant="h2" sx={{
            fontSize: { xs: '2.5rem', md: '3.5rem' },
            fontWeight: 700,
            textAlign: 'center',
            mb: 8,
          }}>
            Why businesses choose us
          </Typography>

          <Box sx={{ 
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(12, 1fr)' },
            gap: { xs: 3, sm: 4 },
            '& > *': {
              transition: 'all 0.3s ease-in-out',
              '&:hover': {
                transform: 'translateY(-4px)',
              }
            }
          }}>
            <Box sx={{
              gridColumn: { xs: 'span 12', sm: 'span 5' },
              bgcolor: '#fff',
              borderRadius: '24px',
              p: 4,
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
            }}>
              <Typography variant="h3" sx={{ 
                fontSize: '1.75rem',
                fontWeight: 600,
                mb: 2,
              }}>
                AI-Powered Verification
              </Typography>

              <Typography sx={{ 
                fontSize: '0.875rem',
                color: '#666',
                mb: 3,
                lineHeight: 1.6,
              }}>
                Advanced biometric verification with industry-leading accuracy
              </Typography>

              <Box sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
              }}>
                {[
                  'Liveness Detection',
                  'User Data',
                  'Government ID',
                ].map((feature) => (
                  <Box
                    key={feature}
                    sx={{
                      bgcolor: 'rgba(79, 70, 229, 0.1)',
                      color: '#4F46E5',
                      px: 2,
                      py: 0.75,
                      borderRadius: '100px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{
                      width: 4,
                      height: 4,
                      borderRadius: '50%',
                      bgcolor: 'currentColor',
                      opacity: 0.5,
                    }} />
                    {feature}
                  </Box>
                ))}
              </Box>
            </Box>

            <Box sx={{
              gridColumn: { xs: 'span 12', sm: 'span 7' },
              bgcolor: '#fff',
              borderRadius: '24px',
              p: 4,
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
            }}>
              <Typography variant="h3" sx={{ 
                fontSize: '1.75rem',
                fontWeight: 600,
                mb: 2,
              }}>
                Plug-and-Play Integration
              </Typography>

              <Typography sx={{ 
                fontSize: '0.875rem',
                color: '#666',
                mb: 3,
                lineHeight: 1.6,
              }}>
                Easily drop KYC into any app in minutes with full developer control
              </Typography>

              <Box sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
              }}>
                {[
                  'Standard API',
                  'Inline JS',
                  'App link',
                ].map((option) => (
                  <Box
                    key={option}
                    sx={{
                      bgcolor: 'rgba(79, 70, 229, 0.1)',
                      color: '#4F46E5',
                      px: 2,
                      py: 0.75,
                      borderRadius: '100px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{
                      width: 4,
                      height: 4,
                      borderRadius: '50%',
                      bgcolor: 'currentColor',
                      opacity: 0.5,
                    }} />
                    {option}
                  </Box>
                ))}
              </Box>
            </Box>

            <Box sx={{
              gridColumn: { xs: 'span 12', sm: 'span 7' },
              bgcolor: '#4F46E5',
              borderRadius: '24px',
              p: 4,
              color: '#fff',
              display: 'flex',
              flexDirection: 'column',
            }}>
              <Typography variant="h3" sx={{ 
                fontSize: '1.75rem',
                fontWeight: 600,
                mb: 2,
              }}>
                Real-Time Dashboard & Analytics
              </Typography>

              <Typography sx={{ 
                fontSize: '0.875rem',
                opacity: 0.9,
                mb: 3,
              }}>
                Monitor verification sessions and analyze performance metrics in real-time
              </Typography>

              <Box sx={{
                mt: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
              }}>
                <Box>
                  <Typography sx={{ 
                    fontSize: '2.5rem',
                    fontWeight: 700,
                    lineHeight: 1,
                  }}>
                    93%
                  </Typography>
                  <Typography sx={{ fontSize: '0.75rem', opacity: 0.8 }}>
                    Success Rate
                  </Typography>
                </Box>
                <Box>
                  <Typography sx={{ 
                    fontSize: '2.5rem',
                    fontWeight: 700,
                    lineHeight: 1,
                  }}>
                    2.5s
                  </Typography>
                  <Typography sx={{ fontSize: '0.75rem', opacity: 0.8 }}>
                    Avg. Speed
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Box sx={{
              gridColumn: { xs: 'span 12', sm: 'span 5' },
              bgcolor: '#fff',
              borderRadius: '24px',
              p: 4,
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
            }}>
              <Typography variant="h3" sx={{ 
                fontSize: '1.75rem',
                fontWeight: 600,
                mb: 2,
              }}>
                Enterprise Security
              </Typography>

              <Typography sx={{ 
                fontSize: '0.875rem',
                color: '#666',
                mb: 3,
                lineHeight: 1.6,
              }}>
                Enterprise-Grade Security & Audit Trail with comprehensive logging and compliance features
              </Typography>

              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
              }}>
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}>
                  <Box sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    bgcolor: '#4F46E5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Box component="img" 
                      src="/shield-icon.svg" 
                      alt=""
                      sx={{ width: 20, height: 20, filter: 'brightness(0) invert(1)' }}
                    />
                  </Box>
                  <Typography sx={{ 
                    fontSize: '0.875rem',
                    color: '#4F46E5',
                    fontWeight: 500,
                  }}>
                    SOC 2 Type II
                  </Typography>
                </Box>
                <Box sx={{
                  width: 1,
                  height: 16,
                  bgcolor: 'rgba(0,0,0,0.1)',
                }}/>
                <Typography sx={{ 
                  fontSize: '0.875rem',
                  color: '#666',
                }}>
                  GDPR Compliant
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Pricing Section */}
        <Box id="how-it-works" sx={{ 
          mt: { xs: 8, sm: 16 }, 
          mb: { xs: 6, sm: 12 }, 
          p: { xs: 3, sm: 8 },
          position: 'relative',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.02) 0%, rgba(99, 102, 241, 0.08) 100%)',
          borderRadius: '32px',
          scrollMarginTop: '100px',
        }}>
          {/* Bank Tag */}
          <Box sx={{
            position: 'absolute',
            top: -20,
            left: '50%',
            transform: 'translateX(-50%)',
            bgcolor: 'rgba(255,255,255,0.9)',
            borderRadius: '100px',
            py: 1,
            px: 3,
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}>
            <Box component="img" 
              src="/bank-icon.svg" 
              alt=""
              sx={{ width: 20, height: 20, opacity: 0.7 }}
            />
            <Typography sx={{ fontSize: '0.875rem', color: '#666' }}>
              Verify Anywhere
            </Typography>
          </Box>

          {/* Section Title */}
          <Typography variant="h2" sx={{
            fontSize: { xs: '2.5rem', md: '3.5rem' },
            fontWeight: 700,
            textAlign: 'center',
            mb: 2,
          }}>
            How it works
          </Typography>

          {/* Description Text */}
          <Typography sx={{
            fontSize: '1.125rem',
            color: '#666',
            textAlign: 'center',
            mb: 8,
            maxWidth: '600px',
            mx: 'auto',
          }}>
            Three simple steps to integrate and start verifying documents
          </Typography>

          {/* Steps Cards */}
          <Box sx={{ 
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
            gap: { xs: 4, sm: 4 },
            position: 'relative',
            '&::before': {
              display: { xs: 'none', sm: 'block' },
              content: '""',
              position: 'absolute',
              top: '50%',
              left: '5%',
              right: '5%',
              height: '3px',
              background: `repeating-linear-gradient(
                90deg,
                transparent,
                transparent 5px,
                rgba(79, 70, 229, 0.3) 5px,
                rgba(79, 70, 229, 0.3) 15px,
                transparent 15px,
                transparent 20px
              )`,
              zIndex: 0,
              filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.1))',
            }
          }}>
            {/* Step 1 */}
            <Box sx={{
              bgcolor: '#fff',
              borderRadius: '24px',
              p: 4,
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
              display: 'flex',
              flexDirection: 'column',
              transform: 'rotate(-2deg)',
              transition: 'all 0.3s ease-in-out',
              position: 'relative',
              zIndex: 1,
              '&:hover': {
                transform: 'rotate(-2deg) translateY(-8px)',
                '& .chain-link-right': {
                  transform: 'scale(1.1)',
                  bgcolor: '#4F46E5',
                  boxShadow: '0 0 10px rgba(79, 70, 229, 0.3)',
                }
              },
              '&::after': {
                content: '""',
                position: 'absolute',
                right: '-12px',
                top: '50%',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                border: '3px solid rgba(79, 70, 229, 0.3)',
                bgcolor: '#fff',
                transform: 'translateY(-50%)',
                transition: 'all 0.3s ease-in-out',
                className: 'chain-link-right',
              }
            }}>
              <Box sx={{
                width: '100%',
                height: 160,
                borderRadius: '16px',
                bgcolor: 'rgba(79, 70, 229, 0.05)',
                mb: 3,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Image
                  src="/images/how-it-works/integration.svg"
                  alt="Integration methods illustration"
                  width={120}
                  height={120}
                  style={{
                    objectFit: 'contain',
                  }}
                />
              </Box>
              <Box sx={{
                width: 48,
                height: 48,
                borderRadius: '12px',
                bgcolor: 'rgba(79, 70, 229, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 3,
              }}>
                <Typography sx={{ 
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  color: '#4F46E5',
                }}>
                  1
                </Typography>
              </Box>
              <Typography variant="h3" sx={{ 
                fontSize: '1.5rem',
                fontWeight: 600,
                mb: 2,
              }}>
                Choose Integration
              </Typography>
              <Typography sx={{ 
                fontSize: '0.875rem',
                color: '#666',
                mb: 4,
                lineHeight: 1.6,
              }}>
                Select your preferred integration method - API, SDK, or no-code solutions
              </Typography>
              <Box sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
                mt: 'auto',
              }}>
                {['API', 'SDK', 'No-Code'].map((option) => (
                  <Box
                    key={option}
                    sx={{
                      bgcolor: 'rgba(79, 70, 229, 0.1)',
                      color: '#4F46E5',
                      px: 2,
                      py: 0.75,
                      borderRadius: '100px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                    }}
                  >
                    {option}
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Step 2 */}
            <Box sx={{
              bgcolor: '#4F46E5',
              borderRadius: '24px',
              p: 4,
              boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              transform: 'scale(1.05)',
              transition: 'all 0.3s ease-in-out',
              zIndex: 2,
              '&:hover': {
                transform: 'scale(1.08)',
                '& .chain-link-left, & .chain-link-right': {
                  transform: 'scale(1.1)',
                  bgcolor: '#fff',
                  boxShadow: '0 0 10px rgba(255, 255, 255, 0.3)',
                }
              },
              '&::before': {
                content: '""',
                position: 'absolute',
                left: '-12px',
                top: '50%',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                border: '3px solid rgba(255, 255, 255, 0.5)',
                bgcolor: '#4F46E5',
                transform: 'translateY(-50%)',
                transition: 'all 0.3s ease-in-out',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)',
                className: 'chain-link-left',
              },
              '&::after': {
                content: '""',
                position: 'absolute',
                right: '-12px',
                top: '50%',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                border: '3px solid rgba(255, 255, 255, 0.5)',
                bgcolor: '#4F46E5',
                transform: 'translateY(-50%)',
                transition: 'all 0.3s ease-in-out',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)',
                className: 'chain-link-right',
              }
            }}>
              <Box sx={{
                width: '100%',
                height: 160,
                borderRadius: '16px',
                bgcolor: 'rgba(255, 255, 255, 0.1)',
                mb: 3,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
          <Image
                  src="/images/how-it-works/configure.svg"
                  alt="Configuration settings illustration"
                  width={120}
                  height={120}
                  style={{
                    objectFit: 'contain',
                  }}
                />
              </Box>
              <Box sx={{
                width: 48,
                height: 48,
                borderRadius: '12px',
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 3,
              }}>
                <Typography sx={{ 
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  color: '#fff',
                }}>
                  2
                </Typography>
              </Box>
              <Typography variant="h3" sx={{ 
                fontSize: '1.5rem',
                fontWeight: 600,
                mb: 2,
                color: '#fff',
              }}>
                Configure Settings
              </Typography>
              <Typography sx={{ 
                fontSize: '0.875rem',
                color: '#fff',
                opacity: 0.9,
                mb: 4,
                lineHeight: 1.6,
              }}>
                Customize verification rules, UI elements, and security parameters
              </Typography>
              <Box sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
                mt: 'auto',
              }}>
                {['Rules', 'UI', 'Security'].map((option) => (
                  <Box
                    key={option}
                    sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.2)',
                      color: '#fff',
                      px: 2,
                      py: 0.75,
                      borderRadius: '100px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                    }}
                  >
                    {option}
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Step 3 */}
            <Box sx={{
              bgcolor: '#fff',
              borderRadius: '24px',
              p: 4,
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
              display: 'flex',
              flexDirection: 'column',
              transform: 'rotate(2deg)',
              transition: 'all 0.3s ease-in-out',
              position: 'relative',
              zIndex: 1,
              '&:hover': {
                transform: 'rotate(2deg) translateY(-8px)',
                '& .chain-link-left': {
                  transform: 'scale(1.1)',
                  bgcolor: '#4F46E5',
                  boxShadow: '0 0 10px rgba(79, 70, 229, 0.3)',
                }
              },
              '&::before': {
                content: '""',
                position: 'absolute',
                left: '-12px',
                top: '50%',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                border: '3px solid rgba(79, 70, 229, 0.3)',
                bgcolor: '#fff',
                transform: 'translateY(-50%)',
                transition: 'all 0.3s ease-in-out',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)',
                className: 'chain-link-left',
              }
            }}>
              <Box sx={{
                width: '100%',
                height: 160,
                borderRadius: '16px',
                bgcolor: 'rgba(79, 70, 229, 0.05)',
                mb: 3,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
          <Image
                  src="/images/how-it-works/launch.svg"
                  alt="Launch and monitoring illustration"
                  width={120}
                  height={120}
                  style={{
                    objectFit: 'contain',
                  }}
                />
              </Box>
              <Box sx={{
                width: 48,
                height: 48,
                borderRadius: '12px',
                bgcolor: 'rgba(79, 70, 229, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 3,
              }}>
                <Typography sx={{ 
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  color: '#4F46E5',
                }}>
                  3
                </Typography>
              </Box>
              <Typography variant="h3" sx={{ 
                fontSize: '1.5rem',
                fontWeight: 600,
                mb: 2,
              }}>
                Go Live
              </Typography>
              <Typography sx={{ 
                fontSize: '0.875rem',
                color: '#666',
                mb: 4,
                lineHeight: 1.6,
              }}>
                Deploy to production and start verifying identities in real-time
              </Typography>
              <Box sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
                mt: 'auto',
              }}>
                {['Deploy', 'Monitor', 'Scale'].map((option) => (
                  <Box
                    key={option}
                    sx={{
                      bgcolor: 'rgba(79, 70, 229, 0.1)',
                      color: '#4F46E5',
                      px: 2,
                      py: 0.75,
                      borderRadius: '100px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                    }}
                  >
                    {option}
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </Box>

        {/* FAQ Section */}
        <Box 
          id="faq"
          sx={{ 
            mt: { xs: 8, sm: 16 }, 
            mb: { xs: 6, sm: 12 },
            position: 'relative',
            scrollMarginTop: '100px',
          }}
        >
          <Container maxWidth="lg">
            {/* Section Title */}
            <Typography 
              variant="h2" 
              sx={{
                fontSize: { xs: '2.5rem', md: '3.5rem' },
                fontWeight: 700,
                textAlign: 'center',
                mb: 2,
              }}
            >
              Frequently Asked Questions
            </Typography>
            <Typography 
              sx={{
                fontSize: { xs: '1rem', sm: '1.125rem' },
                color: '#666',
                textAlign: 'center',
                maxWidth: '800px',
                mx: 'auto',
                mb: 8,
              }}
            >
              Everything you need to know about our verification services
            </Typography>

            {/* FAQ Grid */}
            <Box sx={{ 
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              gap: { xs: 3, md: 4 },
              maxWidth: '1000px',
              mx: 'auto',
            }}>
              {/* FAQ Items */}
              {[
                {
                  question: "How does the verification process work?",
                  answer: "Our verification process is simple and secure. Users upload their documents, take a selfie, and our AI-powered system verifies their identity in real-time. The entire process typically takes less than 2 minutes."
                },
                {
                  question: "What types of documents do you support?",
                  answer: "We support a wide range of government-issued IDs including passports, national ID cards, and driver's licenses from over 200 countries. We also verify utility bills and bank statements for address verification."
                },
                {
                  question: "Is the verification process secure?",
                  answer: "Yes, we take security very seriously. All data is encrypted in transit and at rest. We're GDPR compliant and follow industry best practices for data protection and privacy."
                },
                {
                  question: "How accurate is your verification system?",
                  answer: "Our AI-powered verification system achieves over 99% accuracy in document verification and face matching. We continuously improve our algorithms to maintain the highest standards of accuracy."
                },
                {
                  question: "Can I integrate your service into my application?",
                  answer: "Yes, we provide easy-to-use APIs and SDKs for seamless integration. Our documentation and developer support team will help you get started quickly."
                },
                {
                  question: "What happens if verification fails?",
                  answer: "If verification fails, users can retry the process. We provide clear feedback on why the verification failed and what steps to take. Our support team is also available to assist with any issues."
                }
              ].map((faq, index) => (
                <Box
                  key={index}
                  sx={{
                    bgcolor: '#fff',
                    borderRadius: '24px',
                    p: 4,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                    transition: 'all 0.3s ease-in-out',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
                    }
                  }}
                >
                  <Typography 
                    variant="h5" 
                    sx={{ 
                      mb: 2, 
                      fontWeight: 600,
                      fontSize: '1.25rem',
                    }}
                  >
                    {faq.question}
                  </Typography>
                  <Typography 
                    sx={{ 
                      color: '#666',
                      lineHeight: 1.6,
                    }}
                  >
                    {faq.answer}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Container>
        </Box>

        {/* Start Verifying Today CTA Section */}
        <Box sx={{
          position: 'relative',
          mt: { xs: 8, sm: 15 },
          mb: { xs: 6, sm: 10 },
          borderRadius: '32px',
          overflow: 'hidden',
          minHeight: { xs: '400px', sm: '500px' },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          '&::after': {
            content: '""',
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '120%',
            height: '120%',
            background: 'radial-gradient(circle, rgba(79, 70, 229, 0.1) 0%, transparent 70%)',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 3,
          }
        }}>
          {/* Background Image */}
          <Box sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.2)',
              backdropFilter: 'blur(5px)',
              zIndex: 1,
            },
          }}>
            <Image
              src="/dashboard.png"
              alt="Dashboard Preview"
              fill
              style={{
                objectFit: 'cover',
                objectPosition: 'center',
                zIndex: 0,
                transform: 'scale(1.1)',
                transition: 'transform 20s ease-out',
              }}
              quality={100}
              priority
            />
          </Box>

          {/* Content */}
          <Box 
            component={motion.div}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            sx={{
              position: 'relative',
              zIndex: 2,
              textAlign: 'center',
              px: { xs: 2, sm: 4 },
              maxWidth: '800px',
            }}
          >
            <Typography 
              component={motion.h2}
              variant="h2" 
              sx={{
                fontSize: { xs: '2rem', sm: '2.5rem', md: '4rem' },
                fontWeight: 700,
                color: 'white',
                mb: 3,
                textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                letterSpacing: '-0.02em',
                position: 'relative',
                display: 'inline-block',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  bottom: '-10px',
                  left: '50%',
                  width: '60px',
                  height: '4px',
                  background: 'white',
                  transform: 'translateX(-50%)',
                  borderRadius: '2px',
                }
              }}
            >
              Start Verifying Today
            </Typography>
            <Typography 
              component={motion.p}
              sx={{
                fontSize: { xs: '1rem', sm: '1.25rem' },
                color: 'white',
                opacity: 0.95,
                mb: 8,
                textShadow: '0 1px 2px rgba(0,0,0,0.15)',
                maxWidth: '600px',
                mx: 'auto',
                lineHeight: 1.6,
              }}
            >
              Join thousands of businesses that trust our platform for secure and efficient document verification
            </Typography>
            <Button
              component={motion.button}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              variant="contained"
              size="large"
              onClick={() => window.location.href = '/auth/signup'}
              sx={{
                bgcolor: 'white',
                color: '#4F46E5',
                px: 6,
                py: 2.5,
                fontSize: '1.125rem',
                fontWeight: 600,
                borderRadius: '100px',
                textTransform: 'none',
                boxShadow: '0 4px 14px rgba(0,0,0,0.1)',
                position: 'relative',
                overflow: 'hidden',
                '&:hover': {
                  bgcolor: 'white',
                  '&::after': {
                    transform: 'translateX(0)',
                  }
                },
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'linear-gradient(45deg, transparent 0%, rgba(79, 70, 229, 0.1) 50%, transparent 100%)',
                  transform: 'translateX(-100%)',
                  transition: 'transform 0.6s ease-out',
                }
              }}
            >
              Get Started Now
            </Button>
          </Box>
        </Box>

        {/* Footer Section */}
        <Box
          component="footer"
          sx={{
            mt: { xs: 8, sm: 15 },
            py: { xs: 6, sm: 8 },
            position: 'relative',
            overflow: 'hidden',
            width: '100vw',
            left: '50%',
            right: '50%',
            marginLeft: '-50vw',
            marginRight: '-50vw',
            background: 'linear-gradient(180deg, #fafafa 0%, #f5f5f5 100%)',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '1px',
              background: 'linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.2), transparent)',
            },
            '&::after': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'radial-gradient(circle at 50% 0%, rgba(79, 70, 229, 0.03) 0%, transparent 50%)',
              pointerEvents: 'none',
            }
          }}
        >
          <Container 
            maxWidth={false} 
            sx={{ 
              px: { xs: 2, sm: 4, md: 6 },
              position: 'relative',
              zIndex: 1,
            }}
          >
            {/* Main Footer Content */}
            <Box sx={{ 
              display: 'grid',
              gridTemplateColumns: { 
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(4, 1fr)'
              },
              gap: { xs: 4, md: 6 },
              mb: { xs: 6, md: 8 },
              maxWidth: '1400px',
              mx: 'auto',
            }}>
              {/* Company Info */}
              <Box>
                <Box sx={{ mb: 3 }}>
                  <Logo />
                </Box>
                <Typography sx={{ 
                  color: '#666',
                  fontSize: '0.875rem',
                  mb: 2,
                  lineHeight: 1.6,
                }}>
                  Empowering businesses with secure and efficient identity verification solutions.
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                  {['twitter', 'linkedin', 'github'].map((social) => (
                    <Box
                      key={social}
                      component="a"
                      href="#"
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        bgcolor: 'rgba(79, 70, 229, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#4F46E5',
                        transition: 'all 0.2s',
                        '&:hover': {
                          bgcolor: '#4F46E5',
                          color: '#fff',
                          transform: 'translateY(-2px)',
                        }
                      }}
                    >
                      <Box component="img" 
                        src={`/social/${social}.svg`} 
                        alt={social}
                        sx={{ width: 18, height: 18 }}
                      />
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Product Links */}
              <Box>
                <Typography sx={{ 
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  mb: 2,
                  color: '#111',
                }}>
                  Product
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    'Document Verification',
                    'Face Verification',
                    'Address Verification',
                    'API Integration'
                  ].map((link) => (
                    <Link
                      key={link}
                      href="#"
                      sx={{
                        color: '#666',
                        fontSize: '0.875rem',
                        textDecoration: 'none',
                        transition: 'all 0.2s',
                        '&:hover': {
                          color: '#4F46E5',
                          transform: 'translateX(4px)',
                        }
                      }}
                    >
                      {link}
                    </Link>
                  ))}
                </Stack>
              </Box>

              {/* Company Links */}
              <Box>
                <Typography sx={{ 
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  mb: 2,
                  color: '#111',
                }}>
                  Company
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    'About Us',
                    'Careers',
                    'Contact',
                    'Partners'
                  ].map((link) => (
                    <Link
                      key={link}
                      href="#"
                      sx={{
                        color: '#666',
                        fontSize: '0.875rem',
                        textDecoration: 'none',
                        transition: 'all 0.2s',
                        '&:hover': {
                          color: '#4F46E5',
                          transform: 'translateX(4px)',
                        }
                      }}
                    >
                      {link}
                    </Link>
                  ))}
                </Stack>
              </Box>

              {/* Newsletter */}
              <Box>
                <Typography sx={{ 
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  mb: 2,
                  color: '#111',
                }}>
                  Stay Updated
                </Typography>
                <Typography sx={{ 
                  color: '#666',
                  fontSize: '0.875rem',
                  mb: 2,
                }}>
                  Subscribe to our newsletter for the latest updates.
                </Typography>
                <Box
                  component="form"
                  sx={{
                    display: 'flex',
                    gap: 1,
                    mb: 2,
                  }}
                >
                  <input
                    type="email"
                    placeholder="Enter your email"
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      fontSize: '0.875rem',
                      outline: 'none',
                      transition: 'all 0.2s',
                    }}
                  />
                  <Button
                    variant="contained"
                    sx={{
                      bgcolor: '#4F46E5',
                      color: '#fff',
                      textTransform: 'none',
                      px: 2,
                      '&:hover': {
                        bgcolor: '#4338CA',
                      }
                    }}
                  >
                    Subscribe
                  </Button>
                </Box>
                <Typography sx={{ 
                  color: '#666',
                  fontSize: '0.75rem',
                }}>
                  By subscribing, you agree to our Privacy Policy and consent to receive updates from our company.
                </Typography>
              </Box>
            </Box>

            {/* Bottom Footer */}
            <Box sx={{ 
              pt: { xs: 4, md: 6 },
              borderTop: '1px solid rgba(0, 0, 0, 0.1)',
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: { xs: 2, sm: 4 },
              maxWidth: '1400px',
              mx: 'auto',
            }}>
              <Typography
                sx={{
                  color: '#666',
                  fontSize: '0.875rem',
                }}
              >
                © {new Date().getFullYear()} AutoVerify. All rights reserved.
              </Typography>

              <Stack
                direction="row"
                spacing={3}
                divider={
                  <Box sx={{ 
                    width: '1px', 
                    height: '16px', 
                    bgcolor: 'rgba(0, 0, 0, 0.1)',
                    display: { xs: 'none', sm: 'block' }
                  }} />
                }
                sx={{
                  '& > a': {
                    color: '#666',
                    fontSize: '0.875rem',
                    textDecoration: 'none',
                    transition: 'color 0.2s',
                    '&:hover': {
                      color: '#4F46E5',
                    },
                  },
                }}
              >
                <Link href="#">Terms of Service</Link>
                <Link href="#">Privacy Policy</Link>
                <Link href="#">Cookie Policy</Link>
                <Link href="#">Security</Link>
              </Stack>
            </Box>
          </Container>
        </Box>
      </Container>
    </Box>
  );
}
