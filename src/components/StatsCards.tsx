'use client';

import { useState, useEffect } from 'react';
import { Box, Paper, Typography, CircularProgress, Alert } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { useApiClient } from '@/hooks/useApiClient';

interface StatCardProps {
  title: string;
  value: string;
  change: {
    value: string;
    trend: 'up' | 'down';
  };
}

interface DashboardStats {
  total: StatCardProps;
  verified: StatCardProps;
  pending: StatCardProps;
  failed: StatCardProps;
}

function StatCard({ title, value, change }: StatCardProps) {
  const isPositive = change.trend === 'up';
  
  return (
    <Paper sx={{ 
      p: 3, 
      minHeight: '150px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between'
    }}>
      <Box>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          {title}
        </Typography>
        <Typography variant="h3" component="div" sx={{ mb: 2, fontWeight: 600 }}>
          {value}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        {isPositive ? (
          <TrendingUpIcon sx={{ mr: 0.5, color: 'success.main', fontSize: '1.2rem' }} />
        ) : (
          <TrendingDownIcon sx={{ mr: 0.5, color: 'error.main', fontSize: '1.2rem' }} />
        )}
        <Typography
          variant="body2"
          color={isPositive ? 'success.main' : 'error.main'}
          sx={{ fontWeight: 500 }}
        >
          {change.value}
        </Typography>
      </Box>
    </Paper>
  );
}

export default function StatsCards() {
  const [stats, setStats] = useState<StatCardProps[]>([
    { title: 'Total', value: '0', change: { value: '0%', trend: 'up' } },
    { title: 'Verified', value: '0', change: { value: '0%', trend: 'up' } },
    { title: 'Pending', value: '0', change: { value: '0%', trend: 'up' } },
    { title: 'Failed', value: '0', change: { value: '0%', trend: 'up' } },
  ]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const { get } = useApiClient();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const { data, error: apiError } = await get<{ stats: DashboardStats }>('/api/dashboard/stats');
        
        if (apiError) {
          throw new Error(apiError);
        }
        
        const dashboardStats = data.stats;
        
        setStats([
          { title: 'Total', value: dashboardStats.total.value, change: dashboardStats.total.change },
          { title: 'Verified', value: dashboardStats.verified.value, change: dashboardStats.verified.change },
          { title: 'Pending', value: dashboardStats.pending.value, change: dashboardStats.pending.change },
          { title: 'Failed', value: dashboardStats.failed.value, change: dashboardStats.failed.change },
        ]);
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        setError(error instanceof Error ? error.message : 'Failed to fetch dashboard statistics');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [get]);

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(2, 1fr)',
          sm: 'repeat(2, 1fr)',
          md: 'repeat(4, 1fr)'
        },
        gap: 3,
        mb: 3
      }}
    >
      {stats.map((stat, index) => (
        loading ? (
          <Paper
            key={index}
            sx={{
              p: 3,
              minHeight: '150px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <CircularProgress />
          </Paper>
        ) : (
          <StatCard key={index} {...stat} />
        )
      ))}
    </Box>
  );
} 