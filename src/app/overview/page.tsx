'use client';

import { Box, Paper, Typography, useTheme, Alert, AlertTitle } from '@mui/material';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import StatsCards from '@/components/StatsCards';
import TotalUsers from '@/components/TotalUsers';
import CustomerVerifications from '@/components/CustomerVerifications';
import GridViewIcon from '@mui/icons-material/GridView';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export default function Overview() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const searchParams = useSearchParams();
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    const verified = searchParams.get('verified');
    if (verified === 'true') {
      setShowWelcome(true);
      // Auto-hide after 10 seconds
      const timer = setTimeout(() => {
        setShowWelcome(false);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  return (
    <Box sx={{ 
      width: '100%', 
      maxWidth: '100%', 
      m: 0, 
      p: { xs: 2, sm: 2, md: 3 },
      mt: { xs: '64px', md: 0 }, // Add top margin on mobile for the header
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 2, sm: 2, md: 3 }
    }}>
      {/* Welcome Message for Verified Users */}
      {showWelcome && (
        <Alert 
          severity="success" 
          icon={<CheckCircleIcon fontSize="inherit" />}
          onClose={() => setShowWelcome(false)}
          sx={{ 
            mb: 2,
            '& .MuiAlert-icon': {
              color: '#10B981'
            }
          }}
        >
          <AlertTitle sx={{ fontWeight: 600 }}>Welcome to AutoVerify! 🎉</AlertTitle>
          Your email has been verified and your account is now active. You can start setting up your verification system and managing your customers.
        </Alert>
      )}

      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center',
        p: { xs: 1, sm: 1.5 },
        borderRadius: 2,
        bgcolor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.08)',
        width: 'fit-content'
      }}>
        <GridViewIcon sx={{ 
          color: '#6366F1',
          mr: 1,
          fontSize: { xs: '1.1rem', sm: '1.25rem' }
        }} />
        <Typography 
          variant="h5" 
          sx={{ 
            fontWeight: 600,
            color: '#6366F1',
            fontSize: { xs: '1.1rem', sm: '1.25rem' }
          }}
        >
          Overview
        </Typography>
      </Box>

      <StatsCards />

      <Paper sx={{ 
        p: { xs: 1.5, sm: 2, md: 3 }, 
        borderRadius: 2,
        boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.05)',
        bgcolor: 'background.paper',
        width: '100%',
        overflow: 'hidden'
      }}>
        <TotalUsers />
      </Paper>

      <CustomerVerifications />
    </Box>
  );
} 