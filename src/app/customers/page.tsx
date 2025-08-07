'use client';

import { Box, Paper, Typography, useTheme, TextField, InputAdornment } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SearchIcon from '@mui/icons-material/Search';
import CustomerList from '@/components/CustomerList';
import { useState, useEffect, useCallback } from 'react';
import { useActivityLogger } from '@/hooks/useActivityLogger';

export default function Customers() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [searchQuery, setSearchQuery] = useState('');
  const activityLogger = useActivityLogger();

  // Log page view when component mounts
  useEffect(() => {
    if (activityLogger) {
      activityLogger.logPageView('customers', {
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
      });
    }
  }, [activityLogger]);

  // Debounced search logging
  const debouncedSearchLog = useCallback((searchTerm: string) => {
    if (activityLogger && searchTerm.trim()) {
      activityLogger.logCustomerSearch(searchTerm, 0); // Will update with actual count from CustomerList
    }
  }, [activityLogger]);

  // Debounce search logging (manual implementation)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        debouncedSearchLog(searchQuery);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, debouncedSearchLog]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setSearchQuery(value);
    
    // Log immediate search interaction
    if (activityLogger) {
      activityLogger.logButtonClick('customers', 'search-input', {
        searchTerm: value,
        inputLength: value.length
      });
    }
  };

  return (
    <Box sx={{ 
      width: '100%', 
      maxWidth: '100%', 
      m: 0, 
      p: { xs: 2, sm: 2, md: 3 },
      mt: { xs: '64px', md: 0 },
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 2, sm: 2, md: 3 }
    }}>
      {/* Header Section */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 2
      }}>
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center',
          p: { xs: 1, sm: 1.5 },
          borderRadius: 2,
          bgcolor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.08)',
          width: 'fit-content'
        }}>
          <PeopleIcon sx={{ 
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
            Customers
          </Typography>
        </Box>

        <Box sx={{ 
          display: 'flex', 
          gap: 2,
          flexWrap: 'wrap'
        }}>
          <TextField
            size="small"
            placeholder="Search customers"
            value={searchQuery}
            onChange={handleSearchChange}
            sx={{
              minWidth: { xs: '100%', sm: '200px' },
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                backgroundColor: 'background.paper',
              },
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
          />
        </Box>
      </Box>

      {/* Customer List */}
      <Paper sx={{ 
        p: { xs: 1.5, sm: 2, md: 3 }, 
        borderRadius: 2,
        boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.05)',
        bgcolor: 'background.paper',
        width: '100%',
        overflow: 'hidden'
      }}>
        <CustomerList 
          searchQuery={searchQuery} 
          activityLogger={activityLogger}
        />
      </Paper>
    </Box>
  );
} 