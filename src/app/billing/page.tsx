'use client';

import { Box, Paper, Typography, Button, Tabs, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, MenuItem, useTheme, TextField } from '@mui/material';
import PaymentsIcon from '@mui/icons-material/Payments';
import FilterListIcon from '@mui/icons-material/FilterList';
import DownloadIcon from '@mui/icons-material/Download';
import { useState, useEffect } from 'react';
import { useActivityLogger } from '@/hooks/useActivityLogger';

const walletBalance = 5821;
const paymentThreshold = 5000;

const transactions = [
  {
    amount: 10000,
    reference: 'AVdjpyzuKa',
    status: 'successful',
    type: 'Transfer',
    date: '2nd Nov, 2023, 05:44PM',
  },
  {
    amount: 4000,
    reference: '1QO0gAoBgz',
    status: 'successful',
    type: 'Transfer',
    date: '26th Sep, 2023, 01:46PM',
  },
];

function StatusChip({ status }: { status: string }) {
  return (
    <Chip
      label={status.toUpperCase()}
      size="small"
      sx={{
        bgcolor: status === 'successful' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
        color: status === 'successful' ? '#22C55E' : '#EF4444',
        borderRadius: '16px',
        border: `1px solid ${status === 'successful' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
        fontWeight: 500,
      }}
    />
  );
}

export default function BillingPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [tab, setTab] = useState(0);
  const activityLogger = useActivityLogger();

  // Log page view when component mounts
  useEffect(() => {
    if (activityLogger) {
      activityLogger.logBillingView();
    }
  }, [activityLogger]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTab(newValue);
    
    // Log tab change activity
    if (activityLogger) {
      activityLogger.logButtonClick('billing', 'tab-change', {
        previousTab: tab,
        newTab: newValue,
        tabName: newValue === 0 ? 'Transaction History' : 'API Calls'
      });
    }
  };

  const handleTopUpWallet = () => {
    // Log top up wallet button click
    if (activityLogger) {
      activityLogger.logButtonClick('billing', 'top-up-wallet', {
        currentBalance: walletBalance,
        threshold: paymentThreshold
      });
    }
    // Add actual top up logic here
  };

  const handleManageThreshold = () => {
    // Log manage threshold button click
    if (activityLogger) {
      activityLogger.logButtonClick('billing', 'manage-threshold', {
        currentThreshold: paymentThreshold,
        currentBalance: walletBalance
      });
    }
    // Add actual threshold management logic here
  };

  const handleFilter = () => {
    // Log filter button click
    if (activityLogger) {
      activityLogger.logButtonClick('billing', 'filter-transactions', {
        currentTab: tab === 0 ? 'Transaction History' : 'API Calls'
      });
    }
    // Add actual filter logic here
  };

  const handleExport = () => {
    // Log export button click
    if (activityLogger) {
      const exportType = tab === 0 ? 'transactions' : 'api-calls';
      activityLogger.logDataExport('billing', exportType, 'csv', transactions.length);
    }
    // Add actual export logic here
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
      gap: { xs: 2, sm: 2, md: 3 },
    }}>
      {/* Header */}
      <Box sx={{
        display: 'flex',
        alignItems: 'center',
        p: { xs: 1, sm: 1.5 },
        borderRadius: 2,
        bgcolor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.08)',
        width: 'fit-content',
      }}>
        <PaymentsIcon sx={{ color: '#6366F1', mr: 1, fontSize: { xs: '1.1rem', sm: '1.25rem' } }} />
        <Typography
          variant="h5"
          sx={{ fontWeight: 600, color: '#6366F1', fontSize: { xs: '1.1rem', sm: '1.25rem' } }}
        >
          Billing
        </Typography>
      </Box>

      {/* Wallet Balance Card */}
      <Paper sx={{
        p: { xs: 1.5, sm: 2 },
        borderRadius: 2,
        boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.05)',
        bgcolor: 'background.paper',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        mb: 1
      }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
            Wallet Balance
          </Typography>
          <Typography sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1, fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' } }}>
            ₦{walletBalance.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </Typography>
          <Typography variant="body2" sx={{ color: '#EF4444' }}>
            Payment threshold: ₦{paymentThreshold.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, ml: 2 }}>
          <Button
            variant="contained"
            onClick={handleTopUpWallet}
            sx={{
              borderRadius: '12px',
              bgcolor: '#6366F1',
              '&:hover': { bgcolor: '#4F46E5' },
              textTransform: 'none',
              px: 3
            }}
          >
            Top up wallet
          </Button>
          <Button
            variant="outlined"
            onClick={handleManageThreshold}
            sx={{
              borderRadius: '12px',
              color: '#6366F1',
              borderColor: '#6366F1',
              textTransform: 'none',
              px: 3,
              '&:hover': {
                color: '#4F46E5',
                borderColor: '#4F46E5',
                background: 'transparent',
              },
            }}
          >
            Manage threshold
          </Button>
        </Box>
      </Paper>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mt: 2 }}>
        <Tabs value={tab} onChange={handleTabChange}>
          <Tab label="Transaction History" />
          <Tab label="API Calls" />
        </Tabs>
      </Box>

      {/* Tab Panels */}
      {tab === 0 && (
        <Paper sx={{ p: { xs: 1.5, sm: 2, md: 3 }, borderRadius: 2, boxShadow: '0px 3px 8px rgba(0,0,0,0.05)', bgcolor: 'background.paper', width: '100%', overflow: 'auto' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Transaction history
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                startIcon={<FilterListIcon />}
                variant="outlined"
                size="small"
                onClick={handleFilter}
                sx={{
                  borderRadius: '12px',
                  color: '#6366F1',
                  borderColor: '#6366F1',
                  textTransform: 'none',
                  px: 3,
                  '&:hover': {
                    color: '#4F46E5',
                    borderColor: '#4F46E5',
                    background: 'transparent',
                  },
                }}
              >
                Filter
              </Button>
              <Button
                variant="contained"
                size="small"
                onClick={handleExport}
                sx={{
                  borderRadius: '12px',
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  textTransform: 'none',
                  px: 3
                }}
              >
                Export
              </Button>
            </Box>
          </Box>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Amount</TableCell>
                  <TableCell>Reference Number</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Payment Type</TableCell>
                  <TableCell>Date Created</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {transactions.map((tx, idx) => (
                  <TableRow
                    key={idx}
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
                    <TableCell sx={{ fontWeight: 500 }}>₦{tx.amount.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</TableCell>
                    <TableCell>{tx.reference}</TableCell>
                    <TableCell><StatusChip status={tx.status} /></TableCell>
                    <TableCell>{tx.type}</TableCell>
                    <TableCell>{tx.date}</TableCell>
                    <TableCell>
                      <Button startIcon={<DownloadIcon />} size="small" variant="outlined" sx={{ borderRadius: 2, textTransform: 'none' }}>
                        Download
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {/* Pagination and results per page (mocked) */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2">View</Typography>
              <TextField select size="small" value={10} sx={{ width: 70 }}>
                <MenuItem value={10}>10</MenuItem>
                <MenuItem value={25}>25</MenuItem>
                <MenuItem value={50}>50</MenuItem>
              </TextField>
              <Typography variant="body2">results per page</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Button size="small" variant="outlined" sx={{ minWidth: 32, borderRadius: 2 }} disabled>{'<'}</Button>
              <Button size="small" variant="contained" sx={{ minWidth: 32, borderRadius: 2 }}>1</Button>
              <Button size="small" variant="outlined" sx={{ minWidth: 32, borderRadius: 2 }} disabled>{'>'}</Button>
            </Box>
          </Box>
        </Paper>
      )}
      {tab === 1 && (
        <Paper sx={{ p: { xs: 1.5, sm: 2, md: 3 }, borderRadius: 2, boxShadow: '0px 3px 8px rgba(0,0,0,0.05)', bgcolor: 'background.paper', width: '100%', minHeight: 200 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Api Calls
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                startIcon={<FilterListIcon />}
                variant="outlined"
                size="small"
                onClick={handleFilter}
                sx={{
                  borderRadius: '12px',
                  color: '#6366F1',
                  borderColor: '#6366F1',
                  textTransform: 'none',
                  px: 3,
                  '&:hover': {
                    color: '#4F46E5',
                    borderColor: '#4F46E5',
                    background: 'transparent',
                  },
                }}
              >
                Filter
              </Button>
              <Button
                variant="contained"
                size="small"
                onClick={handleExport}
                sx={{
                  borderRadius: '12px',
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  textTransform: 'none',
                  px: 3
                }}
              >
                Export
              </Button>
            </Box>
          </Box>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>APP NAME</TableCell>
                  <TableCell>DATE TIME</TableCell>
                  <TableCell>SERVICES</TableCell>
                  <TableCell>COST</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {/* Mocked API call data as in the screenshot */}
                {[
                  { app: 'Monicredit', date: '21st May, 2025, 06:52PM', service: 'NIN', cost: 100 },
                  { app: 'Monicredit', date: '21st May, 2025, 06:48PM', service: 'BVN Basic', cost: 44 },
                  { app: 'Monicredit', date: '21st May, 2025, 06:47PM', service: 'BVN Basic', cost: 44 },
                  { app: 'Monicredit', date: '21st May, 2025, 05:20PM', service: 'Phone number basic', cost: 40 },
                  { app: 'Monicredit', date: '21st May, 2025, 05:20PM', service: 'Phone number basic', cost: 40 },
                ].map((row, idx) => (
                  <TableRow
                    key={idx}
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
                    <TableCell>{row.app}</TableCell>
                    <TableCell>{row.date}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{row.service}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>₦{row.cost.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
} 