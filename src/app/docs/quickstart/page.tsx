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
  Collapse,
  Alert
} from '@mui/material';
import {
  Search as SearchIcon,
  Menu as MenuIcon,
  Close as CloseIcon,
  Description as DescriptionIcon,
  Code as CodeIcon,
  Security as SecurityIcon,
  Link as IntegrationIcon,
  Launch as LaunchIcon,
  ExpandLess,
  ExpandMore,
  Article as ArticleIcon,
  Settings as SettingsIcon,
  Api as ApiIcon,
  Book as BookIcon,
  Key as KeyIcon,
  CheckCircle as CheckCircleIcon,
  PlayArrow as PlayArrowIcon,
  AccountBalance as BankIcon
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

const quickStartSteps = [
  {
    id: 'get-api-key',
    title: 'Get your API Key',
    description: 'Sign up for an AutoVerify account and obtain your API credentials from the dashboard.',
    icon: <KeyIcon />,
    color: '#6366F1'
  },
  {
    id: 'make-first-request',
    title: 'Make your first API request',
    description: 'Test your integration with a simple BVN verification request.',
    icon: <PlayArrowIcon />,
    color: '#059669'
  },
  {
    id: 'handle-response',
    title: 'Handle the response',
    description: 'Process the verification results and implement proper error handling.',
    icon: <CheckCircleIcon />,
    color: '#DC2626'
  },
  {
    id: 'next-steps',
    title: 'Explore more features',
    description: 'Discover additional verification methods and advanced features.',
    icon: <BankIcon />,
    color: '#7C3AED'
  }
];

export default function QuickStartPage() {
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
        color: item.href === '/docs/quickstart' ? '#6366F1' : 'text.secondary',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        backgroundColor: item.href === '/docs/quickstart' ? alpha('#6366F1', 0.08) : 'transparent',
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
          fontWeight: item.href === '/docs/quickstart' ? 600 : 500,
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
              Quick Start
            </Typography>
            <Typography 
              variant="h6" 
              color="text.secondary"
              sx={{ 
                maxWidth: 800,
                lineHeight: 1.6,
                fontSize: { xs: '1rem', md: '1.1rem' }
              }}
            >
              This guide will walk you through integrating AutoVerify API into your application. 
              You&apos;ll learn how to authenticate, make your first verification request, and handle responses.
            </Typography>
          </Paper>

          {/* Info Message */}
          <Alert 
            severity="info" 
            sx={{ 
              mb: 4,
              bgcolor: alpha('#2563EB', 0.04),
              border: `1px solid ${alpha('#2563EB', 0.12)}`,
              borderRadius: 3,
              '& .MuiAlert-message': {
                fontSize: '0.95rem',
                lineHeight: 1.6
              }
            }}
          >
            <Typography component="span" sx={{ fontWeight: 600, color: '#1E40AF' }}>
              📚 Note: 
            </Typography>
            <Typography component="span" sx={{ color: 'text.primary' }}>
              If you can't comprehend this documentation and need someone's help to understand it on the first try, 
              you should probably give up programming — there's no documentation as simple as this.
            </Typography>
          </Alert>

          {/* Quick Start Steps */}
          {quickStartSteps.map((step, index) => (
            <Paper 
              key={step.id}
              elevation={0}
              sx={{ 
                p: { xs: 3, md: 4 }, 
                mb: 4,
                bgcolor: 'background.paper',
                border: `1px solid ${alpha('#E5E7EB', 0.6)}`,
                borderRadius: 3
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 3 }}>
                <Box sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 3,
                  bgcolor: alpha(step.color, 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mr: 3,
                  mt: 0.5
                }}>
                  {React.cloneElement(step.icon, { 
                    sx: { color: step.color, fontSize: 24 } 
                  })}
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography 
                    variant="h4" 
                    sx={{ 
                      fontWeight: 600,
                      mb: 1,
                      color: 'text.primary',
                      fontSize: { xs: '1.5rem', md: '1.75rem' }
                    }}
                  >
                    {index + 1}. {step.title}
                  </Typography>
                  <Typography 
                    variant="body1" 
                    color="text.secondary" 
                    sx={{ mb: 3, lineHeight: 1.6 }}
                  >
                    {step.description}
                  </Typography>

                  {/* Step Content */}
                  {step.id === 'get-api-key' && (
                    <Box>
                                                                    <Typography variant="body1" sx={{ mb: 2 }}>
                         First, create an account and navigate to your dashboard to get your API credentials:
                       </Typography>
                       <Box sx={{ mb: 3, textAlign: 'center' }}>
                         <img 
                           src="/api-key.png" 
                           alt="API Key Dashboard Location" 
                           style={{ 
                             maxWidth: '100%', 
                             height: 'auto', 
                             borderRadius: '12px',
                             border: '1px solid #E5E7EB'
                           }} 
                         />
                       </Box>
                       
                       <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: 'text.primary' }}>
                         Authentication
                       </Typography>
                       <Typography variant="body1" sx={{ mb: 3 }}>
                         All endpoints require only API key authentication. Organization ID is automatically extracted from your API key.
                       </Typography>
                       
                       <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: '#D97706' }}>
                         🔑 API Key Authentication (Required for ALL endpoints)
                       </Typography>
                       <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                         <CardContent sx={{ p: 3 }}>
                           <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`x-api-key: your_api_key_here`}
                           </Typography>
                         </CardContent>
                       </Card>
                       
                       <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: '#D97706' }}>
                         Alternative Authentication Format
                       </Typography>
                       <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                         <CardContent sx={{ p: 3 }}>
                           <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`Authorization: Bearer your_api_key_here`}
                           </Typography>
                         </CardContent>
                       </Card>
                       
                       <Box sx={{ 
                         p: 3, 
                         bgcolor: alpha('#059669', 0.1), 
                         border: `1px solid ${alpha('#059669', 0.2)}`,
                         borderRadius: 2, 
                         mb: 3 
                       }}>
                         <Typography variant="body2" sx={{ fontWeight: 600, color: '#059669' }}>
                           🔑 Simplified Authentication: No need to provide x-organization-id header – it&apos;s automatically determined from your API key for proper data isolation and security.
                         </Typography>
                       </Box>
                    </Box>
                  )}

                                     {step.id === 'make-first-request' && (
                     <Box>
                       <Typography variant="body1" sx={{ mb: 2 }}>
                         There are two ways to initiate a verification session:
                       </Typography>
                       
                       <Typography variant="body2" sx={{ mb: 2, fontWeight: 600 }}>
                         First, get your configuration_id from the Configurations page:
                       </Typography>
                       <Box sx={{ mb: 3, textAlign: 'center' }}>
                         <img 
                           src="/config-id.png" 
                           alt="Configuration ID Location" 
                           style={{ 
                             maxWidth: '100%', 
                             height: 'auto', 
                             borderRadius: '12px',
                             border: '1px solid #E5E7EB'
                           }} 
                         />
                       </Box>
                       
                       <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: 'text.primary' }}>
                         Option 1: Redirect Session (redirect: true)
                       </Typography>
                       <Typography variant="body2" sx={{ mb: 2 }}>
                         Returns a verification URL that redirects users to AutoVerify&apos;s hosted verification page:
                       </Typography>
                       <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                         <CardContent sx={{ p: 3 }}>
                           <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`curl -X POST https://api.autoverify.com/v1/verification/sessions \\
  -H "x-api-key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "configuration_id": "9a90c682-8e84-4ae1-b382-ede68ab563ec",
    "redirect": true,
    "user_data": {
      "first_name": "John",
      "middle_name": "Oluwatomiwa", 
      "last_name": "Oladele",
      "email": "johnoladele690@gmail.com",
      "phone": "09061811990",
      "date_of_birth": "2013-2-24",
      "address": "string (required)"
    },
    "webhook_url": "http://localhost:4000/webhook/verification"
  }'`}
                           </Typography>
                         </CardContent>
                       </Card>
                       
                       <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: 'text.primary' }}>
                         Option 2: Standard Session (redirect: false)
                       </Typography>
                       <Typography variant="body2" sx={{ mb: 2 }}>
                         Use the standard API approach where you handle the verification flow in your own application:
                       </Typography>
                       <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                         <CardContent sx={{ p: 3 }}>
                           <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`curl -X POST https://api.autoverify.com/v1/verification/sessions \\
  -H "x-api-key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "configuration_id": "9a90c682-8e84-4ae1-b382-ede68ab563ec",
    "redirect": false,
    "user_data": {
      "first_name": "John",
      "middle_name": "Oluwatomiwa", 
      "last_name": "Oladele",
      "email": "johnoladele690@gmail.com",
      "phone": "09061811990",
      "date_of_birth": "2013-2-24",
      "address": "mars"
    },
    "webhook_url": "http://localhost:4000/webhook/verification"
  }'`}
                           </Typography>
                         </CardContent>
                       </Card>
                       <Typography variant="body2" color="text.secondary">
                         Replace YOUR_API_KEY with your actual API key and configuration_id with your verification configuration.
                       </Typography>
                     </Box>
                   )}

                                     {step.id === 'handle-response' && (
                     <Box>
                       <Typography variant="body1" sx={{ mb: 3 }}>
                         The API will return different responses based on the session type:
                       </Typography>
                       
                       <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: 'text.primary' }}>
                         Redirect Session Response (redirect: true)
                       </Typography>
                       <Typography variant="body2" sx={{ mb: 2 }}>
                         Returns a verification_url that you can redirect users to:
                       </Typography>
                       <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 4 }}>
                         <CardContent sx={{ p: 3 }}>
                           <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "data": {
    "id": "acdc630e-d0bd-4143-ad3c-935939b189ba",
    "session_token": "avs_RiZQ8GTUamQzgM4xxDanIUTiCqyTNcEd",
    "status": "initiated",
    "result_data": {
      "redirect": "true",
      "user_data": { ... },
      "unique_short_id": "VNsp408q"
    },
    "verification_url": "http://localhost:3000/verify/VNsp408q",
    "webhook_url": "http://localhost:4000/webhook/verification",
    ...
  }
}`}
                           </Typography>
                         </CardContent>
                       </Card>
                       
                       <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: 'text.primary' }}>
                         Standard Session Response (redirect: false)
                       </Typography>
                       <Typography variant="body2" sx={{ mb: 2 }}>
                         Returns session details for API-based verification flow:
                       </Typography>
                       <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                         <CardContent sx={{ p: 3 }}>
                           <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "data": {
    "id": "acdc630e-d0bd-4143-ad3c-935939b189ba",
    "session_token": "avs_RiZQ8GTUamQzgM4xxDanIUTiCqyTNcEd",
    "external_reference": null,
    "status": "initiated",
    "expires_at": "2025-07-14T20:46:08.687+00:00",
    "created_at": "2025-07-14T20:16:09.138074+00:00",
    "result_data": {
      "redirect": false,
      "user_data": {
        "email": "johnoladele690@gmail.com",
        "phone": "09061811990",
        "address": "mars",
        "last_name": "Oladele",
        "first_name": "John",
        "middle_name": "Oluwatomiwa",
        "date_of_birth": "2013-2-24"
      },
      "unique_short_id": "Hk01MQHH"
    },
    "external_id": null,
    "verification_level": "none",
    "webhook_url": "http://localhost:4000/webhook/verification",
    "customer_id": "409fcfac-4276-492e-ba88-ec3b876646de",
    "organization_id": "a8e2e1ea-122c-44e9-8459-aa3765e4facb"
  }
}`}
                           </Typography>
                         </CardContent>
                       </Card>
                       <Typography variant="body2" color="text.secondary">
                         • For redirect sessions: Use the verification_url to redirect users to the hosted verification page<br/>
                         • For standard sessions: Use the session_token to continue with API-based verification<br/>
                         • Always check the success field and implement proper error handling
                       </Typography>
                     </Box>
                   )}

                  {step.id === 'next-steps' && (
                    <Box>
                      <Typography variant="body1" sx={{ mb: 3 }}>
                        Now that you&apos;ve made your first request, explore these additional features:
                      </Typography>
                      <Stack direction="column" spacing={2}>
                        <Button
                          variant="outlined"
                          startIcon={<SecurityIcon />}
                          href="/docs/guides/liveness"
                          sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                        >
                          Liveness Detection
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<DescriptionIcon />}
                          href="/docs/guides/documents"
                          sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                        >
                          Document Verification
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<ApiIcon />}
                          href="/docs/api/v1"
                          sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                        >
                          Full API Reference
                        </Button>
                      </Stack>
                    </Box>
                  )}
                </Box>
              </Box>
            </Paper>
          ))}

          {/* Need Help Section */}
          <Paper 
            elevation={0}
            sx={{ 
              p: 4, 
              mt: 6,
              bgcolor: alpha('#059669', 0.03),
              border: `1px solid ${alpha('#059669', 0.1)}`,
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
              Need Help?
            </Typography>
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ mb: 3, maxWidth: 600, mx: 'auto', lineHeight: 1.6 }}
            >
              If you&apos;re having trouble with integration or need assistance with your specific use case, 
              our support team is here to help.
            </Typography>
            
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              spacing={2} 
              justifyContent="center"
            >
              <Button
                variant="contained"
                size="large"
                href="/support"
                sx={{
                  bgcolor: '#059669',
                  '&:hover': { bgcolor: '#047857' },
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none'
                }}
              >
                Contact Support
              </Button>
              <Button
                variant="outlined"
                size="large"
                href="/docs/examples"
                sx={{
                  borderColor: '#059669',
                  color: '#059669',
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none',
                  '&:hover': {
                    borderColor: '#047857',
                    bgcolor: alpha('#059669', 0.05)
                  }
                }}
              >
                View Examples
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    </Box>
  );
} 