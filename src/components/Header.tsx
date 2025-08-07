'use client';

import { AppBar, Box, IconButton, InputAdornment, TextField, Toolbar, Typography, Breadcrumbs } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import SettingsIcon from '@mui/icons-material/Settings';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { useTheme } from '@/theme/ThemeContext';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';

// Menu items mapping for breadcrumb labels
const pathToLabel: { [key: string]: string } = {
  overview: 'Overview',
  customers: 'Customers',
  sessions: 'Sessions',
  configurations: 'Configurations',
  'api-keys': 'API Keys',
  reports: 'Reports',
  billing: 'Billing',
  settings: 'Settings'
};

export default function Header() {
  const { mode, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();

  // Generate breadcrumb items
  const getBreadcrumbs = () => {
    const paths = pathname.split('/').filter(Boolean);
    if (paths.length === 0) return [{ label: 'Dashboard', href: '/overview' }];

    return [
      { label: 'Dashboard', href: '/overview' },
      ...paths.map((path) => ({
        label: pathToLabel[path] || path.charAt(0).toUpperCase() + path.slice(1),
        href: `/${path}`
      }))
    ];
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <AppBar
      position="fixed"
      sx={{
        ml: '280px',
        width: 'calc(100% - 280px)',
        backgroundColor: 'background.paper',
        boxShadow: 'none',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Breadcrumbs 
            separator={<NavigateNextIcon fontSize="small" />}
            aria-label="breadcrumb"
          >
            {breadcrumbs.map((breadcrumb, index) => (
              <Typography
                key={breadcrumb.href}
                component={Link}
                href={breadcrumb.href}
                sx={{ 
                  color: index === breadcrumbs.length - 1 ? 'text.primary' : 'text.secondary',
                  textDecoration: 'none',
                  fontWeight: index === breadcrumbs.length - 1 ? 600 : 400,
                  '&:hover': {
                    textDecoration: index === breadcrumbs.length - 1 ? 'none' : 'underline'
                  }
                }}
              >
                {breadcrumb.label}
              </Typography>
            ))}
          </Breadcrumbs>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <TextField
            size="small"
            placeholder="Search"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                backgroundColor: 'background.default',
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
          
          <IconButton onClick={toggleTheme} size="large">
            {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
          </IconButton>
          
          <IconButton 
            size="small" 
            onClick={() => router.push('/settings')}
            sx={{ 
              backgroundColor: 'background.default',
              '&:hover': {
                backgroundColor: 'rgba(99, 102, 241, 0.08)',
              },
            }}
          >
            <SettingsIcon />
          </IconButton>
        </Box>
      </Toolbar>
    </AppBar>
  );
} 