'use client';

import { useState, useEffect } from 'react';
import { Box, Paper, Typography, Tabs, Tab, Avatar, Chip, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import MaleIcon from '@mui/icons-material/Male';
import FemaleIcon from '@mui/icons-material/Female';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useRouter } from 'next/navigation';
import { useApiClient } from '@/hooks/useApiClient';

interface CustomerData {
  id: string;
  name: string;
  email: string;
  avatar: string;
  status: 'verified' | 'failed' | 'pending';
  date: string;
  gender: string;
  verificationType?: string;
  completedAt?: string;
}

interface GroupedVerifications {
  all: CustomerData[];
  verified: CustomerData[];
  pending: CustomerData[];
  failed: CustomerData[];
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <Box
      role="tabpanel"
      hidden={value !== index}
      id={`customer-tabpanel-${index}`}
      aria-labelledby={`customer-tab-${index}`}
      {...other}
      sx={{ pt: 3 }}
    >
      {value === index && children}
    </Box>
  );
}

const StyledTab = styled(Tab)(({ theme }) => ({
  textTransform: 'none',
  fontWeight: 500,
  fontSize: '0.875rem',
  marginRight: theme.spacing(1),
  color: 'text.secondary',
  '&.Mui-selected': {
    color: '#6366F1',
  },
  '&.Mui-focusVisible': {
    backgroundColor: 'rgba(100, 95, 228, 0.32)',
  },
}));

const StyledChip = styled(Chip)(({ theme }) => ({
  fontWeight: 500,
  fontSize: '0.75rem',
  height: 24,
  borderRadius: 12,
  padding: theme.spacing(0.5, 1),
}));

export default function CustomerVerifications() {
  const [tabValue, setTabValue] = useState(0);
  const [verifications, setVerifications] = useState<GroupedVerifications>({
    all: [],
    verified: [],
    pending: [],
    failed: []
  });
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { get } = useApiClient();

  useEffect(() => {
    const fetchVerifications = async () => {
      try {
        const { data, error } = await get<{ verifications: GroupedVerifications }>('/api/dashboard/recent-verifications');
        
        if (error) {
          console.error('Error fetching verifications:', error);
          return;
        }
        
        if (data.verifications) {
          setVerifications(data.verifications);
        }
      } catch (error) {
        console.error('Error fetching verifications:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVerifications();
  }, [get]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleViewMore = () => {
    router.push('/customers');
  };

  const getCustomersForTab = (tabIndex: number): CustomerData[] => {
    switch (tabIndex) {
      case 0: return verifications.all.slice(0, 5);
      case 1: return verifications.verified.slice(0, 5);
      case 2: return verifications.pending.slice(0, 5);
      case 3: return verifications.failed.slice(0, 5);
      default: return [];
    }
  };

  const renderCustomerList = (customers: CustomerData[]) => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography variant="body2" color="text.secondary">
            Loading verifications...
          </Typography>
        </Box>
      );
    }

    if (customers.length === 0) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography variant="body2" color="text.secondary">
            No verifications found
          </Typography>
        </Box>
      );
    }

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {customers.map((customer) => (
          <Box
            key={customer.id}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 2,
              borderRadius: 1,
              bgcolor: 'background.default',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar 
                src={customer.avatar} 
                alt={customer.name}
                sx={{ 
                  width: 40, 
                  height: 40,
                  border: '2px solid',
                  borderColor: 'primary.main'
                }}
              >
                {customer.name.charAt(0)}
              </Avatar>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {customer.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {customer.email}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1
            }}>
              {customer.gender === 'male' && (
                <MaleIcon sx={{ color: '#6366F1', fontSize: '1rem' }} />
              )}
              {customer.gender === 'female' && (
                <FemaleIcon sx={{ color: '#EC4899', fontSize: '1rem' }} />
              )}
              <StyledChip
                icon={
                  customer.status === 'verified' ? (
                    <CheckCircleIcon sx={{ fontSize: '0.875rem', color: '#fff' }} />
                  ) : customer.status === 'failed' ? (
                    <CancelIcon sx={{ fontSize: '0.875rem' }} />
                  ) : undefined
                }
                label={customer.status.charAt(0).toUpperCase() + customer.status.slice(1)}
                sx={{
                  ...(customer.status === 'verified' && {
                    color: '#fff',
                    bgcolor: '#22C55E',
                    '& .MuiChip-icon': {
                      color: '#fff'
                    }
                  })
                }}
                color={
                  customer.status === 'verified' ? 'success' :
                  customer.status === 'failed' ? 'error' : 'warning'
                }
                variant={customer.status === 'pending' ? 'outlined' : 'filled'}
                size="small"
              />
              <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                {formatDate(customer.date)}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    );
  };

  return (
    <Paper sx={{
      p: { xs: 2, sm: 3 },
      borderRadius: 2,
      boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.05)',
      bgcolor: 'background.paper',
    }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Customer Verifications
        </Typography>
        <Button
          endIcon={<ArrowForwardIcon />}
          onClick={handleViewMore}
          sx={{
            textTransform: 'none',
            color: '#6366F1',
            '&:hover': {
              bgcolor: 'rgba(99, 102, 241, 0.08)'
            }
          }}
        >
          View All
        </Button>
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs 
          value={tabValue} 
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTabs-indicator': {
              backgroundColor: '#6366F1',
            },
          }}
        >
          <StyledTab label={`All (${verifications.all.length})`} />
          <StyledTab label={`Verified (${verifications.verified.length})`} />
          <StyledTab label={`Pending (${verifications.pending.length})`} />
          <StyledTab label={`Failed (${verifications.failed.length})`} />
        </Tabs>
      </Box>

      <TabPanel value={tabValue} index={0}>
        {renderCustomerList(getCustomersForTab(0))}
      </TabPanel>
      <TabPanel value={tabValue} index={1}>
        {renderCustomerList(getCustomersForTab(1))}
      </TabPanel>
      <TabPanel value={tabValue} index={2}>
        {renderCustomerList(getCustomersForTab(2))}
      </TabPanel>
      <TabPanel value={tabValue} index={3}>
        {renderCustomerList(getCustomersForTab(3))}
      </TabPanel>
    </Paper>
  );
} 