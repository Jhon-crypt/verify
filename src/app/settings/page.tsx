'use client';

import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  useTheme,
  CircularProgress,
  Alert,
  Snackbar,
  Switch,
  FormControlLabel,
  MenuItem,
  Avatar,
  Chip,
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import SaveIcon from '@mui/icons-material/Save';
import PersonIcon from '@mui/icons-material/Person';
import BusinessIcon from '@mui/icons-material/Business';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useState, useEffect } from 'react';
import { useApiClient } from '@/hooks/useApiClient';

interface Organization {
  id: string;
  business_name: string;
  business_type: string;
  industry_category: string;
  business_description: string;
  registration_number: string;
  tax_id: string;
  country: string;
  state_province: string;
  city: string;
  business_address: string;
  postal_code: string;
  business_phone: string;
  business_email: string;
  website: string;
  business_verification_status: string;
  status: string;
  business_logo_url: string;
  brand_color: string;
  timezone: string;
  currency: string;
  payment_threshold: number;
  wallet_balance: number;
}

interface NotificationSettings {
  email_notifications: boolean;
  sms_notifications: boolean;
  verification_updates: boolean;
  billing_alerts: boolean;
  security_alerts: boolean;
}

interface User {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  job_title: string;
  role: string;
  is_business_owner: boolean;
  avatar_url: string;
  preferences: Record<string, unknown>;
  notification_settings: NotificationSettings;
  two_factor_enabled: boolean;
  last_login_at: string;
}

interface SettingsData {
  organization: Organization;
  user: User;
}

const timezones = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
  'Africa/Lagos',
  'Africa/Cairo'
];

const currencies = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'NGN', name: 'Nigerian Naira' },
  { code: 'KES', name: 'Kenyan Shilling' },
  { code: 'ZAR', name: 'South African Rand' },
  { code: 'GHS', name: 'Ghanaian Cedi' },
];

export default function Settings() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { get, put } = useApiClient();
  
  const [data, setData] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState<{
    organization: Partial<Organization>;
    user: Partial<User>;
  }>({
    organization: {},
    user: {}
  });

  // Fetch settings data on component mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const { data: response, error: apiError } = await get<{ data: SettingsData }>('/api/settings');
        
        if (apiError) {
          setError(apiError);
          return;
        }
        
        if (response?.data) {
          setData(response.data);
          setFormData({
            organization: {
              ...response.data.organization,
              // Set defaults for missing fields
              timezone: response.data.organization.timezone || 'UTC',
              currency: response.data.organization.currency || 'USD',
              brand_color: response.data.organization.brand_color || '#6366F1',
              payment_threshold: response.data.organization.payment_threshold || 5000,
            },
            user: {
              ...response.data.user,
              // Set defaults for missing fields
              preferences: response.data.user.preferences || {},
              notification_settings: response.data.user.notification_settings || {
                email_notifications: true,
                sms_notifications: false,
                verification_updates: true,
                billing_alerts: true,
                security_alerts: true,
              },
            }
          });
        }
      } catch (err) {
        setError('Failed to fetch settings data');
        console.error('Error fetching settings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [get]);

  const handleOrganizationChange = (field: keyof Organization) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.type === 'number' ? parseFloat(event.target.value) : event.target.value;
    setFormData(prev => ({
      ...prev,
      organization: {
        ...prev.organization,
        [field]: value
      }
    }));
  };

  const handleUserChange = (field: keyof User) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      user: {
        ...prev.user,
      [field]: event.target.value
      }
    }));
  };

  const handleNotificationChange = (field: keyof NotificationSettings) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      user: {
        ...prev.user,
        notification_settings: {
          ...prev.user.notification_settings,
          [field]: event.target.checked
        } as NotificationSettings
      }
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      
      const { error: apiError } = await put<{ message: string }>('/api/settings', {
        organization: formData.organization,
        user: formData.user
      });
      
      if (apiError) {
        setError(apiError);
      return;
    }

      setSuccess(true);
      // Update local data with saved values
      if (data) {
        setData({
          organization: { ...data.organization, ...formData.organization },
          user: { ...data.user, ...formData.user }
        });
      }
    } catch (err) {
      setError('Failed to save settings');
      console.error('Error saving settings:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ 
        width: '100%', 
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 },
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '400px'
      }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && !data) {
    return (
      <Box sx={{ 
        width: '100%', 
        p: { xs: 2, sm: 2, md: 3 },
        mt: { xs: '64px', md: 0 }
      }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      </Box>
    );
  }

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
        alignItems: 'center',
        p: { xs: 1, sm: 1.5 },
        borderRadius: 2,
        bgcolor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.08)',
        width: 'fit-content'
      }}>
        <SettingsIcon sx={{ 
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
          Settings
        </Typography>
      </Box>

      {/* Merchant Account Section */}
      <Paper sx={{ 
        p: { xs: 3, sm: 4 }, 
        borderRadius: 3,
        boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.05)',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'
      }}>
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <PersonIcon sx={{ color: '#6366F1', mr: 1 }} />
            <Typography variant="h6" sx={{ 
              fontWeight: 700, 
              color: 'text.primary',
              fontSize: '1.25rem'
            }}>
              Merchant Account
          </Typography>
          </Box>
          <Typography variant="body2" sx={{ 
            color: 'text.secondary',
            fontSize: '0.875rem',
            lineHeight: 1.5
          }}>
            Update your personal merchant account information
          </Typography>
        </Box>

        {/* Profile Picture Section */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <Avatar 
            src={formData.user.avatar_url} 
            sx={{ 
              width: 80, 
              height: 80, 
              mr: 3,
              bgcolor: '#6366F1'
            }}
          >
            {formData.user.full_name?.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
              {formData.user.full_name}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {formData.user.email}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Chip 
                label={formData.user.role} 
                size="small" 
                sx={{ 
                  bgcolor: '#6366F1', 
                  color: 'white',
                  textTransform: 'capitalize'
                }} 
              />
              {formData.user.is_business_owner && (
                <Chip 
                  label="Business Owner" 
                  size="small" 
                  variant="outlined"
                  sx={{ borderColor: '#6366F1', color: '#6366F1' }}
                />
              )}
            </Box>
          </Box>
        </Box>

        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 3,
          mb: 4
        }}>
          {/* Full Name */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Full Name
            </Typography>
          <TextField
            fullWidth
              value={formData.user.full_name || ''}
              onChange={handleUserChange('full_name')}
              placeholder="Enter your full name"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
              },
            }}
          />
          </Box>

          {/* Job Title */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Job Title
            </Typography>
          <TextField
            fullWidth
              value={formData.user.job_title || ''}
              onChange={handleUserChange('job_title')}
              placeholder="e.g., CEO, CTO, Operations Manager"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
              },
            }}
          />
          </Box>

          {/* Email (readonly) */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Email Address
            </Typography>
          <TextField
            fullWidth
              value={formData.user.email || ''}
              disabled
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
              },
            }}
          />
          </Box>

          {/* Phone */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Phone Number
            </Typography>
          <TextField
            fullWidth
              value={formData.user.phone || ''}
              onChange={handleUserChange('phone')}
              placeholder="e.g., +1 (555) 123-4567"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
              },
            }}
          />
          </Box>
        </Box>

        {/* Account Settings */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" sx={{ 
            fontWeight: 600, 
            mb: 2,
            color: 'text.primary'
          }}>
            Account Settings
          </Typography>
          
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 3
          }}>
            {/* Timezone */}
            <Box>
              <Typography variant="body2" sx={{ 
                mb: 1, 
                color: 'text.secondary',
                fontSize: '0.875rem',
                fontWeight: 500
              }}>
                Timezone
              </Typography>
          <TextField
                select
            fullWidth
                value={formData.organization.timezone || 'UTC'}
                onChange={handleOrganizationChange('timezone')}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                    '&:hover fieldset': {
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#6366F1',
                    },
                  },
                  '& .MuiInputLabel-root': {
                    display: 'none',
                  },
                }}
              >
                {timezones.map((tz) => (
                  <MenuItem key={tz} value={tz}>
                    {tz}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            {/* Currency */}
            <Box>
              <Typography variant="body2" sx={{ 
                mb: 1, 
                color: 'text.secondary',
                fontSize: '0.875rem',
                fontWeight: 500
              }}>
                Currency
              </Typography>
          <TextField
                select
            fullWidth
                value={formData.organization.currency || 'USD'}
                onChange={handleOrganizationChange('currency')}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                    '&:hover fieldset': {
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
              },
                    '&.Mui-focused fieldset': {
                      borderColor: '#6366F1',
                    },
                  },
                  '& .MuiInputLabel-root': {
                    display: 'none',
              },
            }}
              >
                {currencies.map((currency) => (
                  <MenuItem key={currency.code} value={currency.code}>
                    {currency.code} - {currency.name}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
          </Box>
        </Box>

        {/* Notification Settings */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <NotificationsIcon sx={{ color: '#6366F1', mr: 1 }} />
            <Typography variant="h6" sx={{ 
              fontWeight: 600, 
              color: 'text.primary'
            }}>
              Notification Preferences
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.user.notification_settings?.email_notifications ?? true}
                  onChange={handleNotificationChange('email_notifications')}
                  sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: '#6366F1' } }}
                />
              }
              label="Email notifications"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={formData.user.notification_settings?.sms_notifications ?? false}
                  onChange={handleNotificationChange('sms_notifications')}
                  sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: '#6366F1' } }}
                />
              }
              label="SMS notifications"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={formData.user.notification_settings?.verification_updates ?? true}
                  onChange={handleNotificationChange('verification_updates')}
                  sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: '#6366F1' } }}
                />
              }
              label="Verification updates"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={formData.user.notification_settings?.billing_alerts ?? true}
                  onChange={handleNotificationChange('billing_alerts')}
                  sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: '#6366F1' } }}
                />
              }
              label="Billing alerts"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={formData.user.notification_settings?.security_alerts ?? true}
                  onChange={handleNotificationChange('security_alerts')}
                  sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: '#6366F1' } }}
                />
              }
              label="Security alerts"
            />
          </Box>
        </Box>
      </Paper>

      {/* Business Profile Section */}
      <Paper sx={{ 
        p: { xs: 3, sm: 4 }, 
        borderRadius: 3,
        boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.05)',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'
      }}>
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <BusinessIcon sx={{ color: '#6366F1', mr: 1 }} />
            <Typography variant="h6" sx={{ 
              fontWeight: 700, 
              color: 'text.primary',
              fontSize: '1.25rem'
            }}>
              Business Profile
          </Typography>
          </Box>
          <Typography variant="body2" sx={{ 
            color: 'text.secondary',
            fontSize: '0.875rem',
            lineHeight: 1.5
          }}>
            Update your business information
          </Typography>
        </Box>

        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 3,
          mb: 4
        }}>
          {/* Business Name */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Business Name
            </Typography>
            <TextField
              fullWidth
              value={formData.organization.business_name || ''}
              onChange={handleOrganizationChange('business_name')}
              placeholder="Enter your business name"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
                },
              }}
            />
          </Box>

          {/* Business Type */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Business Type
            </Typography>
            <TextField
              fullWidth
              value={formData.organization.business_type || ''}
              onChange={handleOrganizationChange('business_type')}
              placeholder="e.g., Fintech, E-commerce"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
                },
              }}
            />
          </Box>

          {/* Industry Category */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Industry Category
            </Typography>
            <TextField
              fullWidth
              value={formData.organization.industry_category || ''}
              onChange={handleOrganizationChange('industry_category')}
              placeholder="e.g., Financial Services"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
                },
              }}
            />
          </Box>

          {/* Registration Number */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Registration Number
            </Typography>
            <TextField
              fullWidth
              value={formData.organization.registration_number || ''}
              onChange={handleOrganizationChange('registration_number')}
              placeholder="e.g., REG123456789"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
                },
              }}
            />
          </Box>

          {/* Country */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Country of Incorporation
            </Typography>
            <TextField
              fullWidth
              value={formData.organization.country || ''}
              onChange={handleOrganizationChange('country')}
              placeholder="e.g., United States"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
                },
              }}
            />
          </Box>

          {/* Website */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Website URL
            </Typography>
            <TextField
              fullWidth
              value={formData.organization.website || ''}
              onChange={handleOrganizationChange('website')}
              placeholder="e.g., https://www.acmecorp.com"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
                },
              }}
            />
          </Box>

          {/* Business Phone */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Business Phone
            </Typography>
          <TextField
            fullWidth
              value={formData.organization.business_phone || ''}
              onChange={handleOrganizationChange('business_phone')}
              placeholder="e.g., +1 (555) 123-4567"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
              },
            }}
          />
          </Box>

          {/* Business Email */}
          <Box>
            <Typography variant="body2" sx={{ 
              mb: 1, 
              color: 'text.secondary',
              fontSize: '0.875rem',
              fontWeight: 500
            }}>
              Business Email
            </Typography>
          <TextField
            fullWidth
              value={formData.organization.business_email || ''}
              onChange={handleOrganizationChange('business_email')}
              placeholder="e.g., info@acmecorp.com"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                  '&:hover fieldset': {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#6366F1',
                  },
                },
                '& .MuiInputLabel-root': {
                  display: 'none',
              },
            }}
          />
          </Box>
        </Box>

        {/* Company Address (full width) */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="body2" sx={{ 
            mb: 1, 
            color: 'text.secondary',
            fontSize: '0.875rem',
            fontWeight: 500
          }}>
            Company Address
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            value={formData.organization.business_address || ''}
            onChange={handleOrganizationChange('business_address')}
            placeholder="123 Business Street, Suite 100, New York, NY 10001"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                '&:hover fieldset': {
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366F1',
                },
              },
              '& .MuiInputLabel-root': {
                display: 'none',
              },
            }}
          />
        </Box>
      </Paper>

      {/* Save Button */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'flex-end',
        pt: 2
      }}>
          <Button
            variant="contained"
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
          onClick={handleSave}
          disabled={saving}
            sx={{
              bgcolor: '#6366F1',
              '&:hover': {
              bgcolor: '#4F46E5',
              transform: 'translateY(-1px)',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
            },
            '&:active': {
              transform: 'translateY(0)',
              },
              textTransform: 'none',
              borderRadius: '12px',
            px: 4,
            py: 1.5,
            fontSize: '0.875rem',
            fontWeight: 600,
            transition: 'all 0.2s ease-in-out',
            boxShadow: '0 2px 8px rgba(99, 102, 241, 0.2)',
            }}
          >
          {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </Box>

      {/* Success/Error Messages */}
      <Snackbar
        open={success}
        autoHideDuration={4000}
        onClose={() => setSuccess(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSuccess(false)} 
          severity="success" 
          sx={{ width: '100%' }}
        >
          Settings saved successfully!
        </Alert>
      </Snackbar>

      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={() => setError(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setError(null)} 
          severity="error" 
          sx={{ width: '100%' }}
        >
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
} 