'use client';

import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Avatar,
  Chip,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useApiClient } from '@/hooks/useApiClient';
import { useAuth } from '@/lib/auth';
import ActivityLogger from '@/lib/activity-logger';

interface Customer {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  status: 'verified' | 'failed' | 'pending';
  verification_level: string;
  overall_score: number | null;
  created_at: string;
  verified_at: string | null;
  gender?: 'male' | 'female';
  avatar_url?: string;
  verification_sessions: { count: number }[];
}

interface CustomerListProps {
  searchQuery: string;
  activityLogger?: ActivityLogger | null;
}

export default function CustomerList({ searchQuery, activityLogger }: CustomerListProps) {
  const router = useRouter();
  const { get } = useApiClient();
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

  // Fetch customers from API
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchCustomers();
    }
  }, [page, rowsPerPage, authLoading, isAuthenticated, get]);

  const fetchCustomers = async () => {
    if (authLoading || !isAuthenticated) {
      console.log('Skipping fetch - auth loading:', authLoading, 'authenticated:', isAuthenticated);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching customers with auth...');
      const { data, error: apiError } = await get<{
        success: boolean;
        customers: Customer[];
        pagination: { total: number };
        error?: string;
      }>(`/api/customers?page=${page + 1}&limit=${rowsPerPage}`);
      
      if (apiError) {
        setError(apiError);
        return;
      }
      
      if (data.success) {
        setCustomers(data.customers || []);
        setTotalCount(data.pagination?.total || 0);
      } else {
        setError(data.error || 'Failed to fetch customers');
      }
    } catch (err) {
      setError('Error loading customers');
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter customers based on search query
  const filteredCustomers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return customers;

    return customers.filter((customer) =>
      customer.full_name.toLowerCase().includes(query) ||
      customer.email.toLowerCase().includes(query) ||
      customer.status.toLowerCase().includes(query) ||
      customer.gender?.toLowerCase().includes(query) ||
      customer.phone.toLowerCase().includes(query)
    );
  }, [searchQuery, customers]);

  // Reset page when search query changes
  useMemo(() => {
    setPage(0);
  }, [searchQuery]);

  // Log search results when filteredCustomers changes
  useEffect(() => {
    if (searchQuery.trim() && activityLogger && !loading) {
      activityLogger.logCustomerSearch(searchQuery, filteredCustomers.length);
    }
  }, [filteredCustomers.length, searchQuery, activityLogger, loading]);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
    
    // Log pagination activity
    if (activityLogger) {
      activityLogger.logButtonClick('customers', 'pagination-change', {
        newPage: newPage + 1,
        totalPages: Math.ceil(totalCount / rowsPerPage),
        itemsPerPage: rowsPerPage
      });
    }
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    
    // Log rows per page change activity
    if (activityLogger) {
      activityLogger.logButtonClick('customers', 'rows-per-page-change', {
        oldRowsPerPage: rowsPerPage,
        newRowsPerPage,
        totalCustomers: totalCount
      });
    }
  };



  const getStatusIcon = (status: Customer['status']) => {
    switch (status) {
      case 'verified':
        return <CheckCircleIcon fontSize="small" sx={{ color: 'success.main' }} />;
      case 'failed':
        return <CancelIcon fontSize="small" sx={{ color: 'error.main' }} />;
      case 'pending':
        return <AccessTimeIcon fontSize="small" sx={{ color: 'warning.main' }} />;
    }
  };

  const getStatusChipStyles = (status: Customer['status']) => {
    switch (status) {
      case 'verified':
        return {
          bgcolor: 'rgba(34, 197, 94, 0.1)',
          color: '#22C55E',
          borderRadius: '16px',
          border: '1px solid rgba(34, 197, 94, 0.2)',
          textTransform: 'capitalize',
          '& .MuiChip-icon': {
            color: '#22C55E'
          }
        };
      case 'failed':
        return {
          bgcolor: 'rgba(239, 68, 68, 0.1)',
          color: '#EF4444',
          borderRadius: '16px',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          textTransform: 'capitalize',
          '& .MuiChip-icon': {
            color: '#EF4444'
          }
        };
      case 'pending':
        return {
          bgcolor: 'rgba(234, 179, 8, 0.1)',
          color: '#EAB308',
          borderRadius: '16px',
          border: '1px solid rgba(234, 179, 8, 0.2)',
          textTransform: 'capitalize',
          '& .MuiChip-icon': {
            color: '#EAB308'
          }
        };
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleRowClick = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    
    // Log customer view activity
    if (activityLogger && customer) {
      activityLogger.logCustomerView(customerId, customer.full_name);
    }
    
    router.push(`/customers/${customerId}`);
  };

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading authentication...</Typography>
      </Box>
    );
  }

  if (!isAuthenticated) {
    return (
      <Alert severity="warning" sx={{ m: 2 }}>
        Authentication required. Please log in to view customers.
      </Alert>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading customers...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Customer</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Date Joined</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredCustomers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography color="text.secondary" sx={{ py: 4 }}>
                    No customers found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredCustomers.map((customer) => (
                <TableRow
                  key={customer.id}
                  onClick={() => handleRowClick(customer.id)}
                  sx={{
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    transition: 'background 0.2s',
                    cursor: 'pointer',
                    '&:hover': {
                      backgroundColor: 'action.hover',
                    },
                  }}
                >
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar src={customer.avatar_url} alt={customer.full_name}>
                        {customer.full_name?.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="body2">{customer.full_name}</Typography>
                        {customer.verification_sessions?.[0]?.count > 0 && (
                          <Typography variant="caption" color="text.secondary">
                            {customer.verification_sessions[0].count} session{customer.verification_sessions[0].count !== 1 ? 's' : ''}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {customer.email || 'N/A'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {customer.phone || 'N/A'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      icon={getStatusIcon(customer.status)}
                      label={customer.status}
                      size="small"
                      sx={getStatusChipStyles(customer.status)}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {formatDate(customer.created_at)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      
      <TablePagination
        component="div"
        count={totalCount}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[5, 10, 25, 50]}
      />


    </Box>
  );
} 