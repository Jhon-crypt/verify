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
  AccountBalance as BankIcon,
  OpenInNew as RedirectIcon,
  Settings as StandardIcon,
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

const sessionMethods = [
  {
    id: 'redirect-session',
    title: 'Redirect Session',
    description: 'Create a session with redirect flow - users are redirected to AutoVerify hosted pages for verification',
    icon: <RedirectIcon />,
    color: '#2563EB',
    endpoint: '/api/v1/verification/sessions',
    method: 'POST',
    useCase: 'Best for quick integration and hosted UI experience'
  },
  {
    id: 'standard-session',
    title: 'Standard Session', 
    description: 'Create a session for API-based integration - handle verification steps programmatically via API calls',
    icon: <StandardIcon />,
    color: '#059669',
    endpoint: '/api/v1/verification/sessions',
    method: 'POST', 
    useCase: 'Best for custom UI and full control over user experience'
  }
];

export default function SessionsPage() {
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
        color: item.href === '/docs/guides/sessions' ? '#6366F1' : 'text.secondary',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        backgroundColor: item.href === '/docs/guides/sessions' ? alpha('#6366F1', 0.08) : 'transparent',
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
          fontWeight: item.href === '/docs/guides/sessions' ? 600 : 500,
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
    <Box sx={{ 
      display: 'flex', 
      minHeight: '100vh', 
      bgcolor: 'background.default',
      overflowX: 'hidden',
      width: '100%'
    }}>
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
          minHeight: '100vh',
          width: '100%',
          overflowX: 'hidden'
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
        <Container 
          maxWidth={false} 
          sx={{ 
            flex: 1, 
            py: { xs: 4, md: 6 }, 
            px: 2,
            width: "100%",
            overflowX: "auto"
          }}
        >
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
              Session Management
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
              Learn how to create and manage verification sessions using redirect or standard flows. 
              Choose the right approach based on your integration needs and user experience requirements.
            </Typography>
            
            <Box sx={{ 
              p: 3, 
              bgcolor: alpha('#6366F1', 0.08), 
              border: `1px solid ${alpha('#6366F1', 0.2)}`,
              borderRadius: 2
            }}>
              <Typography variant="body1" sx={{ fontWeight: 600, color: '#6366F1', mb: 1 }}>
                📖 Authentication Required
              </Typography>
              <Typography variant="body2" color="text.secondary">
                All session endpoints require proper API authentication. If you haven&apos;t set up authentication yet, 
                please refer to our{' '}
                <Button
                  component="a"
                  href="/docs/quickstart"
                  variant="text"
                  size="small"
                  sx={{ 
                    color: '#6366F1', 
                    fontWeight: 600, 
                    textTransform: 'none',
                    p: 0,
                    minWidth: 'auto',
                    '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' }
                  }}
                >
                  Quick Start guide
                </Button>
                {' '}for detailed authentication instructions.
              </Typography>
            </Box>
          </Paper>

          {/* Session Methods */}
          {sessionMethods.map((method) => (
            <Paper 
              key={method.id}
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
                  bgcolor: alpha(method.color, 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mr: 3,
                  mt: 0.5
                }}>
                  <Box sx={{ color: method.color, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {method.icon}
                  </Box>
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
                    {method.title}
                  </Typography>
                  <Typography 
                    variant="body1" 
                    color="text.secondary" 
                    sx={{ mb: 2, lineHeight: 1.6 }}
                  >
                    {method.description}
                  </Typography>
                  
                  <Chip 
                    label={method.useCase} 
                    sx={{ 
                      bgcolor: alpha(method.color, 0.1), 
                      color: method.color,
                      fontWeight: 500,
                      mb: 3
                    }} 
                  />

                  {/* Redirect Session */}
                  {method.id === 'redirect-session' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Create Redirect Session
                      </Typography>
                      <Typography variant="body1" sx={{ mb: 2 }}>
                        With redirect sessions, users are redirected to AutoVerify&apos;s hosted verification pages. 
                        Perfect for quick integration without building custom UI.
                      </Typography>
                      
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`POST /api/v1/verification/sessions
Content-Type: application/json
Authorization: Bearer YOUR_API_TOKEN

{
  "configuration_id": "your_config_id_here",
  "customer_id": "customer_unique_id",
  "redirect": true,
  "customer_data": {
    "first_name": "John",
    "last_name": "Doe", 
    "email": "john.doe@example.com",
    "phone": "+234123456789"
  },
  "verification_methods": [
    "bvn_verification",
    "liveness_detection",
    "email_verification"
  ]
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Response:
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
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
      "redirect": "true",
      "user_data": {
        "email": "johnoladele690@gmail.com",
        "phone": "09061811990",
        "address": "string (required)",
        "last_name": "Oladele",
        "first_name": "John",
        "middle_name": "Oluwatomiwa",
        "date_of_birth": "2013-2-24"
      },
      "unique_short_id": "VNsp408q"
    },
    "external_id": null,
    "verification_level": "none",
    "webhook_url": "http://localhost:4000/webhook/verification",
    "customer_id": "409fcfac-4276-492e-ba88-ec3b876646de",
    "organization_id": "a8e2e1ea-122c-44e9-8459-aa3765e4facb",
    "verification_url": "http://localhost:3000/verify/VNsp408q"
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>

                      <Box sx={{ 
                        p: 3, 
                        bgcolor: alpha('#2563EB', 0.1), 
                        border: `1px solid ${alpha('#2563EB', 0.2)}`,
                        borderRadius: 2, 
                        mt: 3
                      }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#2563EB', mb: 1 }}>
                          🔗 Next Steps:
                        </Typography>
                        <Stack spacing={1}>
                          <Typography variant="body2" color="text.secondary">
                            • Redirect the user to the <code>verification_url</code>
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • Users complete verification on AutoVerify&apos;s hosted pages
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • Receive webhook notifications or poll session status for updates
                          </Typography>
                        </Stack>
                      </Box>
                    </Box>
                  )}

                  {/* Standard Session */}
                  {method.id === 'standard-session' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Create Standard Session
                      </Typography>
                      <Typography variant="body1" sx={{ mb: 2 }}>
                        Standard sessions provide full API control over the verification process. 
                        Build custom UI and handle each verification step programmatically.
                      </Typography>
                      
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`POST /api/v1/verification/sessions
Content-Type: application/json
Authorization: Bearer YOUR_API_TOKEN

{
  "configuration_id": "your_config_id_here",
  "customer_id": "customer_unique_id",
  "redirect": false,
  "customer_data": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@example.com", 
    "phone": "+234123456789"
  },
  "verification_methods": [
    "bvn_verification",
    "liveness_detection", 
    "email_verification"
  ]
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Response:
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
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

                      <Box sx={{ 
                        p: 3, 
                        bgcolor: alpha('#059669', 0.1), 
                        border: `1px solid ${alpha('#059669', 0.2)}`,
                        borderRadius: 2, 
                        mt: 3
                      }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#059669', mb: 1 }}>
                          ⚙️ Next Steps:
                        </Typography>
                        <Stack spacing={1}>
                          <Typography variant="body2" color="text.secondary">
                            • Use the <code>session_token</code> for authenticating verification calls
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • Call verification endpoints using the session <code>id</code>
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • Note: No <code>verification_url</code> is provided for standard sessions
                          </Typography>
                        </Stack>
                      </Box>
                    </Box>
                  )}

                  <Box sx={{ 
                    p: 3, 
                    bgcolor: alpha(method.color, 0.05), 
                    border: `1px solid ${alpha(method.color, 0.2)}`,
                    borderRadius: 2, 
                    mt: 3
                  }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: method.color }}>
                      💡 Note: {method.id === 'redirect-session' 
                        ? 'Redirect sessions include a verification_url for user redirection and have result_data.redirect set to "true".'
                        : 'Standard sessions have result_data.redirect set to false and do not include a verification_url field.'
                      }
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Paper>
          ))}

          {/* List Sessions */}
          <Paper 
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
                bgcolor: alpha('#F59E0B', 0.1),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mr: 3,
                mt: 0.5
              }}>
                <Box sx={{ color: '#F59E0B', fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ApiIcon />
                </Box>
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
                  List Sessions
                </Typography>
                <Typography 
                  variant="body1" 
                  color="text.secondary" 
                  sx={{ mb: 3, lineHeight: 1.6 }}
                >
                  Retrieve all verification sessions for monitoring, analytics, and session management.
                </Typography>

                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    GET /api/v1/verification/sessions
                  </Typography>
                  
                  <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`GET /api/v1/verification/sessions
Authorization: Bearer YOUR_API_TOKEN
x-api-key: YOUR_API_KEY`}
                      </Typography>
                    </CardContent>
                  </Card>
                  
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                    Response:
                  </Typography>
                  <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`{
  "success": true,
  "data": [
    {
      "id": "9ffb70ee-3eca-42d8-afdc-5a00fd72d378",
      "external_reference": null,
      "status": "failed",
      "overall_score": 0.25,
      "configuration_id": "9a90c682-8e84-4ae1-b382-ede68ab563ec",
      "expires_at": "2025-07-21T22:57:25.054+00:00",
      "completed_at": "2025-07-21T13:38:59.911+00:00",
      "created_at": "2025-07-20T22:57:25.054+00:00",
      "updated_at": "2025-07-21T13:39:00.461963+00:00",
      "result_data": {
        "completed_at": "2025-07-21T13:38:59.911Z",
        "verification_result": {
          "matches": {
            "face_match": {
              "score": 0,
              "status": "unmatched"
            },
            "personal_info": {
              "score": 0,
              "status": "unmatched"
            },
            "document_match": {
              "score": 0,
              "status": "unmatched"
            },
            "liveness_check": {
              "score": 100,
              "status": "matched"
            }
          },
          "overall_score": 25
        }
      },
      "customers": {
        "id": "49bca2cc-a1dc-4c18-95a5-d75fa2fcaebb",
        "email": "sbksbd@jbksdbfk.com",
        "phone": null,
        "full_name": "sjvjksbv snvb smdv scn vms",
        "date_of_birth": "2025-07-16"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 25,
    "total": 0,
    "total_pages": 0,
    "has_next": false,
    "has_prev": false
  }
}`}
                      </Typography>
                    </CardContent>
                  </Card>

                  <Box sx={{ 
                    p: 3, 
                    bgcolor: alpha('#F59E0B', 0.1), 
                    border: `1px solid ${alpha('#F59E0B', 0.2)}`,
                    borderRadius: 2, 
                    mt: 3
                  }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#F59E0B', mb: 1 }}>
                      📊 Session Information:
                    </Typography>
                    <Stack spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>status</strong>: initiated | completed | failed | expired
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>overall_score</strong>: Verification score (0-1)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>verification_result</strong>: Detailed match results for each verification step
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>customers</strong>: Associated customer information
                      </Typography>
                    </Stack>
                  </Box>
                </Box>

                <Box sx={{ 
                  p: 3, 
                  bgcolor: alpha('#F59E0B', 0.05), 
                  border: `1px solid ${alpha('#F59E0B', 0.2)}`,
                  borderRadius: 2, 
                  mt: 3
                }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: '#F59E0B' }}>
                    💡 Note: Sessions are paginated with configurable limit. Use pagination parameters to navigate through large result sets.
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Paper>

          {/* Get Single Session */}
          <Paper 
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
                bgcolor: alpha('#7C3AED', 0.1),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mr: 3,
                mt: 0.5
              }}>
                <Box sx={{ color: '#7C3AED', fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <DescriptionIcon />
                </Box>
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
                  Get Single Session
                </Typography>
                <Typography 
                  variant="body1" 
                  color="text.secondary" 
                  sx={{ mb: 3, lineHeight: 1.6 }}
                >
                  Retrieve detailed information for a specific verification session, including progress, customer data, government documents, and verification results.
                </Typography>

                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    GET /api/v1/verification/sessions/{`{id}`}
                  </Typography>
                  
                  <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`GET /api/v1/verification/sessions/9ffb70ee-3eca-42d8-afdc-5a00fd72d378
Authorization: Bearer YOUR_API_TOKEN
x-api-key: YOUR_API_KEY`}
                      </Typography>
                    </CardContent>
                  </Card>
                  
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                    Response:
                  </Typography>
                  <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`{
  "success": true,
  "data": {
    "id": "9ffb70ee-3eca-42d8-afdc-5a00fd72d378",
    "external_id": null,
    "session_token": "1647db7061210ecfdbb8ec4f9218ea914c148f75d58b3c2d6aeff887b9020bab",
    "status": "failed",
    "verification_level": "standard",
    "overall_score": 0.25,
    "expires_at": "2025-07-21T22:57:25.054+00:00",
    "completed_at": "2025-07-21T13:38:59.911+00:00",
    "created_at": "2025-07-20T22:57:25.054+00:00",
    "updated_at": "2025-07-21T13:39:00.461963+00:00",
    "progress": {
      "percentage": 0,
      "completed_steps": 0,
      "total_steps": 0,
      "next_step": null
    },
    "customer": {
      "id": "49bca2cc-a1dc-4c18-95a5-d75fa2fcaebb",
      "full_name": "sjvjksbv snvb smdv scn vms",
      "email": "sbksbd@jbksdbfk.com",
      "phone": null,
      "date_of_birth": "2025-07-16",
      "address": {
        "address_line_1": "dsjbksdjf",
        "city": null,
        "country": "Nigeria"
      }
    },
    "government_data": {
      "bvn": {
        "document_id": "fbcaa1ed-0242-4cb8-b38e-0c9f242b45e5",
        "document_number": "22612216066",
        "status": "verified",
        "extracted_data": {
          "bvn": "22612216066",
          "gender": "Male",
          "first_name": "JOHN",
          "last_name": "OLADELE",
          "middle_name": "OLUWATOMIWA",
          "date_of_birth": "2003-05-23",
          "phone_number1": "09061811990"
        },
        "verification_score": 1
      },
      "nin": {
        "document_id": "cae6b65f-87fa-44ef-892b-f7e952a87518",
        "status": "pending",
        "file_url": "https://.../nin_1753104807673.jpg"
      }
    },
    "verification_methods": {
      "liveness_checks": [
        {
          "id": "b1e6ada3-bd5a-4c2f-8f47-11007a36f91b",
          "type": "pose_verification",
          "status": "processing",
          "result": {
            "images": {
              "left": "https://.../liveness_left_1753105123884.jpg",
              "right": "https://.../liveness_right_1753105119936.jpg",
              "center": "https://.../liveness_center_1753105116062.jpg"
            }
          }
        }
      ]
    }
  }
}`}
                      </Typography>
                    </CardContent>
                  </Card>

                  <Box sx={{ 
                    p: 3, 
                    bgcolor: alpha('#7C3AED', 0.1), 
                    border: `1px solid ${alpha('#7C3AED', 0.2)}`,
                    borderRadius: 2, 
                    mt: 3
                  }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#7C3AED', mb: 1 }}>
                      🔍 Detailed Session Data:
                    </Typography>
                    <Stack spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>progress</strong>: Real-time completion percentage and next steps
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>government_data</strong>: BVN, NIN, passport verification results
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>verification_methods</strong>: Liveness checks with pose images
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>customer</strong>: Complete customer information and address
                      </Typography>
                    </Stack>
                  </Box>
                </Box>

                <Box sx={{ 
                  p: 3, 
                  bgcolor: alpha('#7C3AED', 0.05), 
                  border: `1px solid ${alpha('#7C3AED', 0.2)}`,
                  borderRadius: 2, 
                  mt: 3
                }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: '#7C3AED' }}>
                    💡 Note: Single session response includes comprehensive verification data, progress tracking, and detailed results for each verification method used.
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Paper>

          {/* Complete Session */}
          <Paper 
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
                bgcolor: alpha('#059669', 0.1),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mr: 3,
                mt: 0.5
              }}>
                <Box sx={{ color: '#059669', fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircleIcon />
                </Box>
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
                  Complete Session
                </Typography>
                <Typography 
                  variant="body1" 
                  color="text.secondary" 
                  sx={{ mb: 3, lineHeight: 1.6 }}
                >
                  Finalize verification session and get comprehensive analysis results including face matching, document verification, liveness checks, and personal information validation.
                </Typography>

                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    POST /api/v1/verification/sessions/{`{id}`}/complete
                  </Typography>
                  
                  <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`POST /api/v1/verification/sessions/acdc630e-d0bd-4143-ad3c-935939b189ba/complete
Content-Type: multipart/form-data
Authorization: Bearer YOUR_API_TOKEN
x-api-key: YOUR_API_KEY

file: [Upload verification document or image]`}
                      </Typography>
                    </CardContent>
                  </Card>
                  
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                    Response:
                  </Typography>
                  <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`{
  "overall_score": 25,
  "matches": {
    "face_match": {
      "score": 0,
      "status": "unmatched",
      "details": "The face in the liveness check image does not visually match the face in the passport image. Significant differences in facial features are evident."
    },
    "document_match": {
      "score": 0,
      "status": "unmatched",
      "details": "No extracted personal data from documents to compare against personal info. Document extraction contains only document types and filenames."
    },
    "liveness_check": {
      "score": 100,
      "status": "matched",
      "details": "The liveness check static face image appears to be human with typical portrait qualities. Image quality is sufficient for facial verification."
    },
    "personal_info": {
      "score": 0,
      "status": "unmatched",
      "details": "Discrepancy in date of birth: personal info states 2013-02-24, whereas BVN data states 2003-05-23. DOB discrepancy prevents verification."
    }
  },
  "analysis_details": {
    "face_match": {
      "verified": false,
      "confidence": 1,
      "details": "Face matching analysis with detailed comparison results"
    },
    "document_match": {
      "verified": false,
      "confidence": 2,
      "details": "Document verification and data extraction analysis"
    },
    "liveness_check": {
      "verified": true,
      "confidence": 4,
      "details": "Liveness detection and human verification analysis"
    },
    "personal_info": {
      "verified": false,
      "confidence": 1,
      "details": "Personal information validation and consistency checks"
    }
  }
}`}
                      </Typography>
                    </CardContent>
                  </Card>

                  <Box sx={{ 
                    p: 3, 
                    bgcolor: alpha('#059669', 0.1), 
                    border: `1px solid ${alpha('#059669', 0.2)}`,
                    borderRadius: 2, 
                    mt: 3
                  }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#059669', mb: 1 }}>
                      🎯 Verification Analysis:
                    </Typography>
                    <Stack spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>overall_score</strong>: Combined verification score (0-100)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>matches</strong>: Detailed results for each verification type
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>analysis_details</strong>: Confidence levels and verification status
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>status</strong>: matched | unmatched for each verification step
                      </Typography>
                    </Stack>
                  </Box>
                </Box>

                <Box sx={{ 
                  p: 3, 
                  bgcolor: alpha('#059669', 0.05), 
                  border: `1px solid ${alpha('#059669', 0.2)}`,
                  borderRadius: 2, 
                  mt: 3
                }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: '#059669' }}>
                    💡 Note: The complete endpoint provides final verification analysis with detailed scoring and confidence levels for each verification method used in the session.
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Paper>

          {/* Key Differences */}
          <Paper 
            elevation={0}
            sx={{ 
              p: 4, 
              mb: 4,
              bgcolor: alpha('#F59E0B', 0.03),
              border: `1px solid ${alpha('#F59E0B', 0.1)}`,
              borderRadius: 3
            }}
          >
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600, 
                mb: 3,
                color: 'text.primary',
                textAlign: 'center'
              }}
            >
              Key Response Differences
            </Typography>
            
            <Box sx={{ 
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 3,
              mb: 3
            }}>
              <Card sx={{ 
                p: 3,
                border: `1px solid ${alpha('#2563EB', 0.2)}`,
                bgcolor: alpha('#2563EB', 0.02)
              }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#2563EB', mb: 2 }}>
                  🔗 Redirect Session Response
                </Typography>
                <Stack spacing={1}>
                  <Typography variant="body2" color="text.secondary">
                    ✅ <code>verification_url</code> field included
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                                         ✅ <code>result_data.redirect: &quot;true&quot;</code> (string)
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ✅ <code>unique_short_id</code> for URL path
                  </Typography>
                </Stack>
              </Card>
              
              <Card sx={{ 
                p: 3,
                border: `1px solid ${alpha('#059669', 0.2)}`,
                bgcolor: alpha('#059669', 0.02)
              }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#059669', mb: 2 }}>
                  ⚙️ Standard Session Response
                </Typography>
                <Stack spacing={1}>
                  <Typography variant="body2" color="text.secondary">
                    ❌ No <code>verification_url</code> field
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ✅ <code>result_data.redirect: false</code> (boolean)
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ✅ Use <code>session_token</code> for API calls
                  </Typography>
                </Stack>
              </Card>
            </Box>
            
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
              Both session types return the same core structure with <code>id</code>, <code>session_token</code>, 
              <code>customer_id</code>, and <code>user_data</code> - the main difference is the presence of <code>verification_url</code>.
            </Typography>
          </Paper>

          {/* Comparison Section */}
          <Paper 
            elevation={0}
            sx={{ 
              p: 4, 
              mt: 2,
              bgcolor: alpha('#7C3AED', 0.03),
              border: `1px solid ${alpha('#7C3AED', 0.1)}`,
              borderRadius: 3
            }}
          >
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600, 
                mb: 3,
                color: 'text.primary',
                textAlign: 'center'
              }}
            >
              Choose Your Integration Style
            </Typography>
            
            <Box sx={{ 
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 3,
              mb: 4
            }}>
              <Card sx={{ 
                p: 3,
                border: `2px solid ${alpha('#2563EB', 0.2)}`,
                bgcolor: alpha('#2563EB', 0.02)
              }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#2563EB', mb: 2 }}>
                  🔗 Redirect Sessions
                </Typography>
                <Stack spacing={2}>
                  <Typography variant="body2" color="text.secondary">
                    ✅ Fastest integration (minimal code)
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ✅ Hosted UI handles all user interactions
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ✅ Automatic responsive design
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ❌ Limited customization options
                  </Typography>
                </Stack>
              </Card>
              
              <Card sx={{ 
                p: 3,
                border: `2px solid ${alpha('#059669', 0.2)}`,
                bgcolor: alpha('#059669', 0.02)
              }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#059669', mb: 2 }}>
                  ⚙️ Standard Sessions
                </Typography>
                <Stack spacing={2}>
                  <Typography variant="body2" color="text.secondary">
                    ✅ Full control over user experience
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ✅ Custom UI and branding
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ✅ Flexible verification flows
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ❌ Requires more implementation work
                  </Typography>
                </Stack>
              </Card>
            </Box>
            
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              spacing={2} 
              justifyContent="center"
            >
              <Button
                variant="contained"
                size="large"
                href="/docs/guides/verification"
                sx={{
                  bgcolor: '#7C3AED',
                  '&:hover': { bgcolor: '#6D28D9' },
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none'
                }}
              >
                Verification Methods
              </Button>
              <Button
                variant="outlined"
                size="large"
                href="/docs/api/v1"
                sx={{
                  borderColor: '#7C3AED',
                  color: '#7C3AED',
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none',
                  '&:hover': {
                    borderColor: '#6D28D9',
                    bgcolor: alpha('#7C3AED', 0.05)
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