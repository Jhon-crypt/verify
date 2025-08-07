'use client';

import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Card,
  CardContent,
  Button,
  TextField,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  InputAdornment,
  Chip,
  Stack,
  alpha,
  Collapse
} from '@mui/material';
import {
  Search as SearchIcon,
  Menu as MenuIcon,
  Close as CloseIcon,
  Description as DescriptionIcon,
  Code as CodeIcon,
  Link as IntegrationIcon,
  Launch as LaunchIcon,
  ExpandLess,
  ExpandMore,
  Article as ArticleIcon,
  Settings as SettingsIcon,
  Api as ApiIcon,
  Book as BookIcon,
  Verified as VerifiedIcon,
  Face as FaceIcon,
  Email as EmailIcon,
  AccountBalance as BankIcon,
  Business as BusinessIcon,
  ArrowForward as ArrowForwardIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import Logo from '@/components/Logo';
import { DocsThemeToggle } from '@/theme/DocsThemeContext';
import Link from 'next/link';


const drawerWidth = 280;

interface NavItem {
  title: string;
  icon: React.ReactElement;
  href: string;
  external?: boolean;
}

interface NavCategory {
  label: string;
  items: NavItem[];
}

const navigationCategories: NavCategory[] = [
  {
    label: 'Getting Started',
    items: [
      { title: 'Introduction', icon: <BookIcon />, href: '/docs/introduction' },
      { title: 'Quick Start', icon: <LaunchIcon />, href: '/docs/quickstart' },
    ]
  },
  {
    label: 'Verify',
    items: [
      { title: 'Sessions', icon: <ArticleIcon />, href: '/docs/guides/sessions' },
      { title: 'Government Data', icon: <BankIcon />, href: '/docs/guides/government-data' },
      { title: 'Verification', icon: <DescriptionIcon />, href: '/docs/guides/verification' },
      { title: 'Configuration', icon: <SettingsIcon />, href: '/docs/guides/configuration' },
      { title: 'Complete', icon: <CheckCircleIcon />, href: '/docs/guides/complete' },
    ]
  },
  {
    label: 'API Reference',
    items: [
      { title: 'REST API v1', icon: <ApiIcon />, href: '/docs/api/v1' },
      { title: 'SDKs & Libraries', icon: <CodeIcon />, href: '/docs/sdks' },
      { title: 'Webhooks', icon: <IntegrationIcon />, href: '/docs/webhooks' },
    ]
  },
  {
    label: 'Resources',
    items: [
      { title: 'Examples', icon: <CodeIcon />, href: '/docs/examples' },
      { title: 'Best Practices', icon: <SettingsIcon />, href: '/docs/best-practices' },
      { title: 'Support', icon: <LaunchIcon />, href: '/support', external: true },
    ]
  }
];

interface FeatureCard {
  id: string;
  title: string;
  description: string;
  icon: React.ReactElement;
  color: string;
  endpoints: string[];
  href: string;
}

const featureCategories: { [key: string]: FeatureCard[] } = {
  'Identity Verification': [
    {
      id: 'government-data',
      title: 'Government Data Verification',
      description: 'Verify identity using official government databases including BVN, NIN, passport, and driver\'s license validation.',
      icon: <BankIcon />,
      color: '#2563EB',
      endpoints: ['POST /bvn', 'POST /nin', 'POST /passport', 'POST /drivers-licence'],
      href: '/docs/guides/government-data'
    },
    {
      id: 'liveness-detection',
      title: 'Liveness Detection',
      description: 'Advanced facial recognition and liveness detection to prevent spoofing and ensure real-time user presence.',
      icon: <FaceIcon />,
      color: '#7C3AED',
      endpoints: ['POST /liveness-check', 'POST /static-face-match'],
      href: '/docs/guides/verification'
    },
    {
      id: 'email-verification',
      title: 'Email Verification',
      description: 'Secure email verification using OTP (One-Time Password) system for additional identity confirmation.',
      icon: <EmailIcon />,
      color: '#059669',
      endpoints: ['POST /send-email-otp', 'POST /verify-email-otp'],
      href: '/docs/guides/verification'
    }
  ],
  'Session Management': [
    {
      id: 'verification-sessions',
      title: 'Verification Sessions',
      description: 'Manage complete verification workflows with session-based state management and progress tracking.',
      icon: <VerifiedIcon />,
      color: '#DC2626',
      endpoints: ['POST /initiate-redirect-session', 'POST /initiate-standard-session'],
      href: '/docs/guides/sessions'
    },
    {
      id: 'session-monitoring',
      title: 'Session Monitoring',
      description: 'Track and monitor verification sessions with detailed analytics and real-time status updates.',
      icon: <SettingsIcon />,
      color: '#EA580C',
      endpoints: ['GET /list-sessions', 'GET /list-single-session'],
      href: '/docs/guides/sessions'
    }
  ],
  'Configuration & Management': [
    {
      id: 'configurations',
      title: 'Verification Configurations',
      description: 'Create and manage custom verification flows with flexible configuration options for different use cases.',
      icon: <BusinessIcon />,
      color: '#0891B2',
      endpoints: ['GET /list-configurations', 'GET /list-single-configurations'],
      href: '/docs/guides/configuration'
    }
  ]
};

export default function IntroductionPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['Getting Started', 'Verify']);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const toggleCategory = (categoryLabel: string) => {
    setExpandedCategories(prev => 
      prev.includes(categoryLabel) 
        ? prev.filter(label => label !== categoryLabel)
        : [...prev, categoryLabel]
    );
  };

  const renderNavigationItem = (item: NavItem) => (
    <ListItem
      key={item.title}
      component="a"
      href={item.href}
      sx={{
        borderRadius: 2,
        mb: 0.5,
        color: item.href === '/docs/introduction' ? '#6366F1' : 'text.secondary',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        backgroundColor: item.href === '/docs/introduction' ? alpha('#6366F1', 0.08) : 'transparent',
        '&:hover': {
          backgroundColor: alpha('#6366F1', 0.08),
          color: '#6366F1',
        },
      }}
    >
      <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
        {item.icon}
      </ListItemIcon>
      <ListItemText
        primary={item.title}
        primaryTypographyProps={{
          fontSize: 14,
          fontWeight: item.href === '/docs/introduction' ? 600 : 500,
        }}
      />
      {item.external && (
        <LaunchIcon sx={{ fontSize: 16, ml: 1, opacity: 0.6 }} />
      )}
    </ListItem>
  );

  const renderCategory = (category: NavCategory) => (
    <Box key={category.label} sx={{ mb: 2 }}>
      <ListItem
        onClick={() => toggleCategory(category.label)}
        sx={{
          cursor: 'pointer',
          borderRadius: 2,
          py: 1,
          '&:hover': {
            backgroundColor: 'action.hover',
          },
        }}
      >
        <ListItemText
          primary={category.label}
          primaryTypographyProps={{
            fontSize: 12,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: 'text.secondary',
          }}
        />
        {expandedCategories.includes(category.label) ? <ExpandLess /> : <ExpandMore />}
      </ListItem>
      <Collapse in={expandedCategories.includes(category.label)} timeout="auto" unmountOnExit>
        <Box sx={{ pl: 2 }}>
          {category.items.map(renderNavigationItem)}
        </Box>
      </Collapse>
    </Box>
  );

  const sidebarContent = (
    <Box sx={{ 
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      bgcolor: 'background.paper'
    }}>
      <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Link href="/docs" style={{ textDecoration: 'none' }}>
          <Logo />
        </Link>
      </Box>
      
      <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
        <List disablePadding>
          {navigationCategories.map(renderCategory)}
        </List>
      </Box>
    </Box>
  );

  const renderFeatureCard = (feature: FeatureCard) => (
    <Card
      key={feature.id}
      component="a"
      href={feature.href}
      sx={{
        textDecoration: 'none',
        transition: 'all 0.3s ease-in-out',
        cursor: 'pointer',
        border: `1px solid ${alpha(feature.color, 0.2)}`,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          boxShadow: `0 8px 25px ${alpha(feature.color, 0.15)}`,
          transform: 'translateY(-4px)',
          borderColor: alpha(feature.color, 0.4)
        }
      }}
    >
      <CardContent sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Box sx={{
            width: 48,
            height: 48,
            borderRadius: 3,
            bgcolor: alpha(feature.color, 0.1),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mr: 2
          }}>
<Box sx={{ color: feature.color, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {feature.icon}
            </Box>
          </Box>
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: 'text.primary',
              fontSize: '1.1rem'
            }}
          >
            {feature.title}
          </Typography>
        </Box>
        
        <Typography 
          variant="body2" 
          color="text.secondary"
          sx={{ 
            mb: 3,
            lineHeight: 1.6,
            flex: 1
          }}
        >
          {feature.description}
        </Typography>
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mb: 1, display: 'block' }}>
            Available Endpoints:
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {feature.endpoints.map((endpoint) => (
              <Chip
                key={endpoint}
                label={endpoint}
                size="small"
                sx={{
                  bgcolor: alpha(feature.color, 0.1),
                  color: feature.color,
                  fontWeight: 500,
                  fontSize: '11px',
                  height: 20
                }}
              />
            ))}
          </Box>
        </Box>
        
        <Button
          size="small"
          endIcon={<ArrowForwardIcon />}
          sx={{
            color: feature.color,
            fontWeight: 600,
            textTransform: 'none',
            p: 0,
            justifyContent: 'flex-start'
          }}
        >
          Learn more
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        anchor="left"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { 
            boxSizing: 'border-box', 
            width: drawerWidth 
          },
        }}
      >
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}>
          <Link href="/docs" style={{ textDecoration: 'none' }}>
            <Logo />
          </Link>
          <IconButton onClick={handleDrawerToggle}>
            <CloseIcon />
          </IconButton>
        </Box>
        {sidebarContent}
      </Drawer>

      {/* Desktop Sidebar */}
      <Box
        sx={{
          width: { md: drawerWidth },
          flexShrink: { md: 0 },
          display: { xs: 'none', md: 'block' },
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper'
        }}
      >
        {sidebarContent}
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh'
        }}
      >
        {/* Top Navigation */}
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: { xs: 2, md: 4 },
          py: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          position: 'sticky',
          top: 0,
          zIndex: 1
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Box sx={{ display: { xs: 'block', md: 'none' } }}>
              <Link href="/docs" style={{ textDecoration: 'none' }}>
                <Logo />
              </Link>
            </Box>
          </Box>

          {/* Search Bar */}
          <Box sx={{ 
            flex: 1, 
            maxWidth: { xs: 'none', md: 400 }, 
            mx: { xs: 2, md: 4 },
            display: { xs: 'none', sm: 'block' }
          }}>
            <TextField
              fullWidth
              placeholder="Search documentation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 3,
                  bgcolor: alpha('#6366F1', 0.04),
                  '&:hover': {
                    bgcolor: alpha('#6366F1', 0.08),
                  },
                  '&.Mui-focused': {
                    bgcolor: 'background.paper',
                  },
                },
              }}
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip 
              label="Docs" 
              color="primary" 
              variant="outlined" 
              size="small"
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            />
            <DocsThemeToggle />
          </Box>
        </Box>

        {/* Page Content */}
        <Container maxWidth="lg" sx={{ flex: 1, py: { xs: 4, md: 6 } }}>
          {/* Page Header */}
          <Paper 
            elevation={0}
            sx={{ 
              p: { xs: 3, md: 4 }, 
              mb: 6,
              bgcolor: alpha('#6366F1', 0.02),
              border: `1px solid ${alpha('#6366F1', 0.08)}`,
              borderRadius: 3
            }}
          >
            <Typography 
              variant="h3" 
              sx={{ 
                fontWeight: 700,
                mb: 2,
                color: 'text.primary',
                fontSize: { xs: '2rem', md: '2.5rem' }
              }}
            >
              Introduction
            </Typography>
            <Typography 
              variant="h6" 
              color="text.secondary"
              sx={{ 
                maxWidth: 800,
                lineHeight: 1.6,
                fontSize: { xs: '1rem', md: '1.1rem' },
                mb: 3
              }}
            >
              AutoVerify provides a comprehensive identity verification API that enables you to verify user identities 
              through multiple data sources and liveness checks. Our API is designed to be developer-friendly, 
              secure, and scalable for any verification workflow.
            </Typography>
            
            <Button
              variant="contained"
              size="large"
              startIcon={<LaunchIcon />}
              href="/docs/quickstart"
              sx={{
                bgcolor: '#6366F1',
                '&:hover': { bgcolor: '#4F46E5' },
                borderRadius: 3,
                py: 1.5,
                px: 4,
                fontWeight: 600,
                textTransform: 'none',
                fontSize: '1rem'
              }}
            >
              Get Started
            </Button>
          </Paper>

          {/* Feature Categories */}
          {Object.entries(featureCategories).map(([categoryName, features]) => (
            <Box key={categoryName} sx={{ mb: 8 }}>
              <Paper 
                elevation={0}
                sx={{ 
                  p: 3, 
                  mb: 4,
                  bgcolor: 'background.paper',
                  border: `1px solid ${alpha('#E5E7EB', 0.6)}`,
                  borderRadius: 3
                }}
              >
                <Typography 
                  variant="h4" 
                  sx={{ 
                    fontWeight: 600, 
                    mb: 2,
                    color: 'text.primary',
                    fontSize: { xs: '1.5rem', md: '1.75rem' }
                  }}
                >
                  {categoryName}
                </Typography>
                <Typography 
                  variant="body1" 
                  color="text.secondary" 
                  sx={{ lineHeight: 1.6 }}
                >
                  {categoryName === 'Identity Verification' && 'Verify user identities through official government databases and advanced biometric technology.'}
                  {categoryName === 'Session Management' && 'Manage verification workflows with comprehensive session tracking and monitoring capabilities.'}
                  {categoryName === 'Configuration & Management' && 'Customize and configure verification flows to match your specific business requirements.'}
                </Typography>
              </Paper>
              
                             <Box sx={{ 
                 display: 'grid',
                 gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' },
                 gap: 3
               }}>
                 {features.map((feature) => (
                   <Box key={feature.id}>
                     {renderFeatureCard(feature)}
                   </Box>
                 ))}
               </Box>
            </Box>
          ))}

          {/* Getting Started CTA */}
          <Paper 
            elevation={0}
            sx={{ 
              p: 4, 
              mt: 8,
              bgcolor: alpha('#6366F1', 0.03),
              border: `1px solid ${alpha('#6366F1', 0.1)}`,
              borderRadius: 3,
              textAlign: 'center'
            }}
          >
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600, 
                mb: 2,
                color: 'text.primary'
              }}
            >
              Ready to get started?
            </Typography>
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ mb: 3, maxWidth: 600, mx: 'auto', lineHeight: 1.6 }}
            >
              Follow our quick start guide to integrate AutoVerify into your application in minutes, 
              or explore our comprehensive API reference for detailed implementation guides.
            </Typography>
            
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              spacing={2} 
              justifyContent="center"
            >
              <Button
                variant="contained"
                size="large"
                startIcon={<LaunchIcon />}
                href="/docs/quickstart"
                sx={{
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none'
                }}
              >
                Quick Start Guide
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<ApiIcon />}
                href="/docs/api/v1"
                sx={{
                  borderColor: '#6366F1',
                  color: '#6366F1',
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none',
                  '&:hover': {
                    borderColor: '#4F46E5',
                    bgcolor: alpha('#6366F1', 0.05)
                  }
                }}
              >
                API Reference
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    </Box>
  );
} 