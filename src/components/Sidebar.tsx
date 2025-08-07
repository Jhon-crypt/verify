'use client';

import { Box, List, ListItem, ListItemIcon, ListItemText, Typography, useTheme, Drawer, IconButton, useMediaQuery, Avatar, Divider } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SettingsIcon from '@mui/icons-material/Settings';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import AssessmentIcon from '@mui/icons-material/Assessment';
import PaymentsIcon from '@mui/icons-material/Payments';
import TuneIcon from '@mui/icons-material/Tune';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import LogoutIcon from '@mui/icons-material/Logout';
import BusinessIcon from '@mui/icons-material/Business';
import ArticleIcon from '@mui/icons-material/Article';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Logo from './Logo';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';

interface DividerItem {
  divider: true;
  title: string;
}

interface NavigationItem {
  text: string;
  icon: typeof DashboardIcon;
  path: string;
}

type MenuItem = NavigationItem | DividerItem;

const isDividerItem = (item: MenuItem): item is DividerItem => {
  return 'divider' in item;
};

const menuItems: MenuItem[] = [
  // General
  { text: 'Overview', icon: DashboardIcon, path: '/overview' },
  
  // Management
  { divider: true, title: 'Management' },
  { text: 'Customers', icon: PeopleIcon, path: '/customers' },
  { text: 'Sessions', icon: AccessTimeIcon, path: '/sessions' },
  { text: 'Configurations', icon: TuneIcon, path: '/configurations' },
  { text: 'Billing', icon: PaymentsIcon, path: '/billing' },
  
  // Security & Settings
  { divider: true, title: 'Security & Settings' },
  { text: 'Logs', icon: AssessmentIcon, path: '/logs' },
  { text: 'API Keys', icon: VpnKeyIcon, path: '/api-keys' },
  { text: 'Docs', icon: ArticleIcon, path: '/docs' },
  { text: 'Settings', icon: SettingsIcon, path: '/settings' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout, organization, user } = useAuth();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleLogout = () => {
    logout();
  };

  const renderMenuItem = (item: MenuItem) => {
    if (isDividerItem(item)) {
      return (
        <Box key={item.title} sx={{ mt: 3, mb: 2 }}>
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              fontSize: '12px',
              fontWeight: 500,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              mb: 1,
            }}
          >
            {item.title}
          </Typography>
        </Box>
      );
    }

    const isActive = pathname === item.path || 
      (item.path !== '/overview' && pathname.startsWith(item.path + '/'));

    return (
      <ListItem
        key={item.text}
        component={Link}
        href={item.path}
        onClick={isMobile ? handleDrawerToggle : undefined}
        sx={{
          borderRadius: 2,
          mb: 0.5,
          color: isActive ? '#6366F1' : 'text.secondary',
          backgroundColor: isActive ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
          '&:hover': {
            backgroundColor: isActive ? 'rgba(99, 102, 241, 0.12)' : 'action.hover',
          },
        }}
      >
        <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
          <item.icon fontSize="small" />
        </ListItemIcon>
        <ListItemText
          primary={item.text}
          primaryTypographyProps={{
            fontSize: 14,
            fontWeight: isActive ? 600 : 400,
          }}
        />
      </ListItem>
    );
  };

  const sidebarContent = (
    <Box sx={{ 
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      <Box sx={{ 
        mb: 4, 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <Logo />
        {isMobile && (
          <IconButton 
            onClick={handleDrawerToggle}
            sx={{ color: 'text.secondary' }}
          >
            <CloseIcon />
          </IconButton>
        )}
      </Box>

      {/* Organization Information */}
      {organization && (
        <Box sx={{ 
          mb: 3,
          p: 0,
          borderRadius: 3,
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)',
          border: '1px solid',
          borderColor: 'rgba(99, 102, 241, 0.15)',
          overflow: 'hidden',
          position: 'relative',
          flexShrink: 0
        }}>
          {/* Header with gradient background */}
          <Box sx={{ 
            p: 2,
            background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
            position: 'relative'
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar sx={{ 
                width: 36, 
                height: 36, 
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                color: 'white'
              }}>
                <BusinessIcon sx={{ fontSize: '1.2rem' }} />
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    color: 'rgba(255, 255, 255, 0.8)',
                    fontSize: '11px',
                    fontWeight: 500,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    mb: 0.5
                  }}
                >
                  Organization
                </Typography>
                <Typography 
                  variant="body1" 
                  sx={{ 
                    color: 'white',
                    fontSize: '15px',
                    fontWeight: 700,
                    lineHeight: 1,
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {organization.business_name || 'No Name'}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* User info section */}
          {user && (
            <Box sx={{ 
              p: 2,
              bgcolor: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(10px)'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Avatar sx={{ 
                  width: 28, 
                  height: 28, 
                  bgcolor: '#6366F1',
                  fontSize: '0.8rem',
                  fontWeight: 600
                }}>
                  {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                </Avatar>
                <Box>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      color: 'text.primary',
                      fontSize: '13px',
                      fontWeight: 600,
                      lineHeight: 1.2
                    }}
                  >
                    {user.full_name || 'No Name'}
                  </Typography>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      color: 'rgba(71, 85, 105, 0.8)', // Dark color that works on light background
                      fontSize: '11px',
                      fontWeight: 400
                    }}
                  >
                    Merchant
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      )}

      {/* Scrollable Navigation Area */}
      <Box sx={{ 
        flex: 1, 
        overflowY: 'auto',
        minHeight: 0,
        pr: 1,
        mr: -1,
        '&::-webkit-scrollbar': {
          width: '6px',
        },
        '&::-webkit-scrollbar-track': {
          background: 'transparent',
        },
        '&::-webkit-scrollbar-thumb': {
          background: 'rgba(0, 0, 0, 0.2)',
          borderRadius: '3px',
        },
        '&::-webkit-scrollbar-thumb:hover': {
          background: 'rgba(0, 0, 0, 0.3)',
        },
      }}>
        <List disablePadding>
          {menuItems.map((item) => renderMenuItem(item))}
        </List>
      </Box>

      {/* Logout Section */}
      <Box sx={{ mt: 2, flexShrink: 0 }}>
        <Divider sx={{ 
          my: 2, 
          borderColor: 'rgba(0, 0, 0, 0.08)',
          '&::before, &::after': {
            borderColor: 'rgba(0, 0, 0, 0.08)'
          }
        }} />
        
        <Box
          component="button"
          onClick={handleLogout}
          sx={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            p: 2,
            borderRadius: 2,
            bgcolor: 'transparent',
            border: 'none',
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'all 0.2s ease',
            '&:hover': {
              bgcolor: 'rgba(239, 68, 68, 0.08)',
              transform: 'translateX(2px)',
              '& .logout-icon': {
                color: '#EF4444'
              },
              '& .logout-text': {
                color: '#EF4444'
              }
            },
          }}
        >
          <Avatar sx={{ 
            width: 32, 
            height: 32, 
            bgcolor: 'rgba(239, 68, 68, 0.1)',
            transition: 'all 0.2s ease'
          }}>
            <LogoutIcon 
              className="logout-icon"
              sx={{ 
                fontSize: '1rem', 
                color: '#94A3B8',
                transition: 'color 0.2s ease'
              }} 
            />
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography 
              className="logout-text"
              variant="body2" 
              sx={{ 
                color: 'text.secondary',
                fontSize: '14px',
                fontWeight: 500,
                transition: 'color 0.2s ease'
              }}
            >
              Sign Out
            </Typography>
            <Typography 
              variant="caption" 
              sx={{ 
                color: 'text.disabled',
                fontSize: '11px',
                fontWeight: 400
              }}
            >
              End your session
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );

  // Mobile menu trigger
  if (isMobile) {
    return (
      <>
        <Box sx={{ 
          position: 'fixed', 
          top: 0, 
          left: 0,
          right: 0,
          height: 64,
          display: 'flex',
          alignItems: 'center',
          px: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          zIndex: (theme) => theme.zIndex.drawer - 1
        }}>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
          <Logo />
        </Box>

        <Drawer
          variant="temporary"
          anchor="left"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: 280,
              bgcolor: 'background.paper',
              p: 3,
              display: 'flex',
              flexDirection: 'column'
            },
          }}
        >
          {sidebarContent}
        </Drawer>
      </>
    );
  }

  // Desktop sidebar
  return (
    <Box
      sx={{
        width: 280,
        backgroundColor: 'background.paper',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        borderRight: '1px solid',
        borderColor: 'divider',
        p: 3,
        display: { xs: 'none', md: 'block' },
      }}
    >
      {sidebarContent}
    </Box>
  );
} 