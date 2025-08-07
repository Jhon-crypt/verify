'use client';

import { Box, Button, Container, Typography, IconButton } from '@mui/material';
import Logo from '@/components/Logo';
import Link from 'next/link';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { motion } from 'framer-motion';

const MotionBox = motion(Box);
const MotionTypography = motion(Typography);

export default function LandingPage() {
  return (
    <Box sx={{
      minHeight: '100vh',
      bgcolor: '#0F172A', // Dark background for contrast
      color: 'white',
      overflow: 'hidden',
    }}>
      {/* Navigation */}
      <Container maxWidth="xl">
        <Box sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          py: 3,
        }}>
          <Logo iconColor="#fff" textColor="#fff" textHighlightColor="#6366F1" />
          <Box sx={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <Link href="#" style={{ color: 'white', textDecoration: 'none' }}>Services</Link>
            <Link href="#" style={{ color: 'white', textDecoration: 'none' }}>Solutions</Link>
            <Link href="#" style={{ color: 'white', textDecoration: 'none' }}>About</Link>
            <Link href="#" style={{ color: 'white', textDecoration: 'none' }}>Contact</Link>
            <Button
              component={Link}
              href="/signup"
              variant="contained"
              sx={{
                bgcolor: '#6366F1',
                '&:hover': { bgcolor: '#4F46E5' },
                borderRadius: '12px',
                textTransform: 'none',
                px: 4,
              }}
            >
              Get Started
            </Button>
          </Box>
        </Box>

        {/* Hero Section */}
        <Box sx={{
          mt: 12,
          position: 'relative',
          height: 'calc(100vh - 200px)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}>
          {/* Floating gradient orbs */}
          <Box
            component={motion.div}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.5, 0.3],
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            sx={{
              position: 'absolute',
              right: '5%',
              top: '10%',
              width: '400px',
              height: '400px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, rgba(79,70,229,0.1) 50%, rgba(15,23,42,0) 100%)',
              filter: 'blur(40px)',
              zIndex: 1,
            }}
          />

          <MotionTypography
            variant="body1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            sx={{
              color: '#6366F1',
              fontWeight: 500,
              mb: 2,
            }}
          >
            Join 50,000+ businesses securing their identity verification
          </MotionTypography>

          <MotionTypography
            variant="h1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            sx={{
              fontSize: { xs: '2.5rem', md: '4rem', lg: '5rem' },
              fontWeight: 700,
              lineHeight: 1.1,
              maxWidth: '800px',
              mb: 4,
            }}
          >
            Your path to secure,{' '}
            <Box component="span" sx={{ color: '#6366F1' }}>
              reliable identity
            </Box>{' '}
            verification
          </MotionTypography>

          <MotionBox
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            sx={{
              display: 'flex',
              gap: 3,
              mb: 8,
            }}
          >
            <Button
              component={Link}
              href="/signup"
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              sx={{
                bgcolor: '#6366F1',
                '&:hover': { bgcolor: '#4F46E5' },
                borderRadius: '12px',
                textTransform: 'none',
                px: 4,
                py: 2,
                fontSize: '1.1rem',
              }}
            >
              Start your journey
            </Button>
            <Button
              variant="outlined"
              sx={{
                color: 'white',
                borderColor: 'rgba(255,255,255,0.3)',
                '&:hover': { borderColor: 'white' },
                borderRadius: '12px',
                textTransform: 'none',
                px: 4,
                py: 2,
                fontSize: '1.1rem',
              }}
            >
              Learn more
            </Button>
          </MotionBox>

          {/* Feature Cards */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 4,
              mt: 8,
              position: 'relative',
              zIndex: 2,
            }}
          >
            <MotionBox
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              sx={{
                bgcolor: 'rgba(255,255,255,0.05)',
                borderRadius: '24px',
                p: 4,
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.1)',
                height: '300px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  bgcolor: 'rgba(255,255,255,0.08)',
                }
              }}
            >
              <Box>
                <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
                  Facial Recognition
                </Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  Advanced AI-powered facial recognition for secure and accurate identity verification.
                </Typography>
              </Box>
              <Box sx={{ 
                width: 60, 
                height: 60, 
                borderRadius: '50%',
                bgcolor: 'rgba(99,102,241,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Box sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%',
                  bgcolor: '#6366F1',
                }} />
              </Box>
            </MotionBox>

            <MotionBox
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8 }}
              sx={{
                bgcolor: 'rgba(255,255,255,0.05)',
                borderRadius: '24px',
                p: 4,
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.1)',
                height: '300px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  bgcolor: 'rgba(255,255,255,0.08)',
                }
              }}
            >
              <Box>
                <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
                  Document Verification
                </Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  Real-time document authentication with support for global ID formats.
                </Typography>
              </Box>
              <Box sx={{ 
                width: 60, 
                height: 60, 
                borderRadius: '50%',
                bgcolor: 'rgba(99,102,241,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Box sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%',
                  bgcolor: '#6366F1',
                }} />
              </Box>
            </MotionBox>

            <MotionBox
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1 }}
              sx={{
                bgcolor: 'rgba(255,255,255,0.05)',
                borderRadius: '24px',
                p: 4,
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.1)',
                height: '300px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  bgcolor: 'rgba(255,255,255,0.08)',
                }
              }}
            >
              <Box>
                <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
                  Liveness Detection
                </Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  Prevent fraud with advanced liveness checks and spoofing detection.
                </Typography>
              </Box>
              <Box sx={{ 
                width: 60, 
                height: 60, 
                borderRadius: '50%',
                bgcolor: 'rgba(99,102,241,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Box sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%',
                  bgcolor: '#6366F1',
                }} />
              </Box>
            </MotionBox>
          </Box>

          {/* Navigation Arrows */}
          <Box sx={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            display: 'flex',
            gap: 2,
          }}>
            <IconButton
              sx={{
                color: 'white',
                border: '1px solid rgba(255,255,255,0.2)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
              }}
            >
              <ArrowBackIcon />
            </IconButton>
            <IconButton
              sx={{
                color: 'white',
                border: '1px solid rgba(255,255,255,0.2)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
              }}
            >
              <ArrowForwardIcon />
            </IconButton>
          </Box>
        </Box>
      </Container>
    </Box>
  );
} 