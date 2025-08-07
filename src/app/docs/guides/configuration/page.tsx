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
  Tune as TuneIcon,
  Security as SecurityIcon,
  CheckCircle as CheckCircleIcon,
  Palette as PaletteIcon,
  Timer as TimerIcon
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

const configurationSections = [
  {
    id: 'list-configurations',
    title: 'List Configurations',
    description: 'Retrieve all verification configurations for your organization',
    icon: <TuneIcon />,
    color: '#2563EB'
  },
  {
    id: 'configuration-structure',
    title: 'Configuration Structure', 
    description: 'Understanding the configuration object and its properties',
    icon: <SettingsIcon />,
    color: '#059669'
  },
  {
    id: 'list-single-configuration',
    title: 'List Single Configuration',
    description: 'Retrieve detailed information for a specific configuration by ID',
    icon: <SecurityIcon />,
    color: '#7C3AED'
  },
  {
    id: 'customization',
    title: 'UI Customization',
    description: 'Customize colors, messages, and application appearance',
    icon: <PaletteIcon />,
    color: '#DC2626'
  }
];

export default function ConfigurationPage() {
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
        color: item.href === '/docs/guides/configuration' ? '#6366F1' : 'text.secondary',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        backgroundColor: item.href === '/docs/guides/configuration' ? alpha('#6366F1', 0.08) : 'transparent',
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
          fontWeight: item.href === '/docs/guides/configuration' ? 600 : 500,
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
              Configuration Management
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
              Manage verification configurations to control verification steps, user data requirements, 
              UI customization, and application settings for your verification flows.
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
                All configuration endpoints require proper API authentication. If you haven&apos;t set up authentication yet, 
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

          {/* Configuration Sections */}
          {configurationSections.map((section) => (
            <Paper 
              key={section.id}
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
                  bgcolor: alpha(section.color, 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mr: 3,
                  mt: 0.5
                }}>
                  <Box sx={{ color: section.color, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {section.icon}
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
                    {section.title}
                  </Typography>
                  <Typography 
                    variant="body1" 
                    color="text.secondary" 
                    sx={{ mb: 3, lineHeight: 1.6 }}
                  >
                    {section.description}
                  </Typography>

                  {/* List Configurations */}
                  {section.id === 'list-configurations' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        GET /api/v1/verification/configurations
                      </Typography>
                      
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`GET /api/v1/verification/configurations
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
    "configurations": [
      {
        "id": "9a90c682-8e84-4ae1-b382-ede68ab563ec",
        "name": "test",
        "description": "",
        "status": "published",
        "version": "1.0",
        "is_default": false,
        "usage_count": 0,
        "success_rate": null,
        "avg_completion_time_minutes": null,
        "public_url": "http://localhost:3000/verify/fTsbTy2G",
        "created_at": "2025-06-29T18:09:14.976736+00:00",
        "updated_at": "2025-07-21T13:17:20.650441+00:00"
      }
    ],
    "pagination": {
      "total": 1,
      "limit": 50,
      "offset": 0,
      "has_more": false
    }
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Box>
                  )}

                  {/* Configuration Structure */}
                  {section.id === 'configuration-structure' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Configuration Object Properties
                      </Typography>
                      
                      <Stack spacing={2} sx={{ mb: 3 }}>
                        <Box sx={{ p: 2, bgcolor: alpha('#059669', 0.05), border: `1px solid ${alpha('#059669', 0.2)}`, borderRadius: 2 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#059669', mb: 1 }}>
                            Basic Properties
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • <strong>id</strong>: Unique configuration identifier<br/>
                            • <strong>name</strong>: Configuration name<br/>
                            • <strong>description</strong>: Optional description<br/>
                            • <strong>status</strong>: published | draft<br/>
                            • <strong>version</strong>: Configuration version<br/>
                            • <strong>is_default</strong>: Whether this is the default config
                          </Typography>
                        </Box>
                        
                        <Box sx={{ p: 2, bgcolor: alpha('#7C3AED', 0.05), border: `1px solid ${alpha('#7C3AED', 0.2)}`, borderRadius: 2 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#7C3AED', mb: 1 }}>
                            Verification Settings
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • <strong>liveness_required</strong>: Enable liveness detection<br/>
                            • <strong>liveness_type</strong>: active | passive<br/>
                            • <strong>face_match_required</strong>: Enable face matching<br/>
                            • <strong>face_match_threshold</strong>: Confidence threshold (0-1)<br/>
                            • <strong>document_verification_enabled</strong>: Enable document verification<br/>
                            • <strong>session_timeout_minutes</strong>: Session expiration time
                          </Typography>
                        </Box>
                        
                        <Box sx={{ p: 2, bgcolor: alpha('#DC2626', 0.05), border: `1px solid ${alpha('#DC2626', 0.2)}`, borderRadius: 2 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#DC2626', mb: 1 }}>
                            Analytics & Usage
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • <strong>usage_count</strong>: Total usage count<br/>
                            • <strong>success_rate</strong>: Success rate percentage<br/>
                            • <strong>avg_completion_time_minutes</strong>: Average completion time<br/>
                            • <strong>public_url</strong>: Public verification URL
                          </Typography>
                        </Box>
                      </Stack>
                    </Box>
                  )}

                  {/* List Single Configuration */}
                  {section.id === 'list-single-configuration' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        GET /api/v1/verification/configurations/{`{id}`}
                      </Typography>
                      
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0, overflow: 'auto' }}>
{`GET /api/v1/verification/configurations/9a90c682-8e84-4ae1-b382-ede68ab563ec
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
    "id": "9a90c682-8e84-4ae1-b382-ede68ab563ec",
    "name": "test",
    "description": "",
    "status": "published",
    "version": "1.0",
    "is_default": false,
    "verification_steps": {
      "user_data_enabled": true,
      "government_data_enabled": true,
      "liveness_active_enabled": true,
      "liveness_passive_enabled": false,
      "address_verification_enabled": true,
      "document_verification_enabled": true,
      "face_match_enabled": true,
      "email_verification_enabled": true,
      "phone_verification_enabled": true,
      "user_data_fields": {
        "firstname": true,
        "middlename": true,
        "lastname": true,
        "email": true,
        "dateOfBirth": true,
        "address": true
      },
      "government_data_fields": {
        "bvn": true,
        "nin": true,
        "passport": true,
        "driversLicense": true
      },
      "verification_fields": {
        "email": true,
        "phone": true,
        "livenessGesture": true,
        "staticFaceMatch": false,
        "utilityBills": true
      },
      "application_settings": {
        "topBarColor": "#6366F1",
        "buttonColor": "#6366F1",
        "customMessage": "Welcome to our verification system",
        "showTopBarColor": false,
        "showButtonColor": false,
        "showCustomMessage": false
      }
    },
    "required_documents": [
      "bvn",
      "nin",
      "passport",
      "driversLicense"
    ],
    "optional_documents": [],
    "liveness_required": true,
    "liveness_type": "active",
    "face_match_required": true,
    "face_match_threshold": 0.85,
    "document_verification_enabled": true,
    "ocr_enabled": true,
    "manual_review_required": false,
    "min_document_quality": 0.7,
    "min_face_quality": 0.7,
    "session_timeout_minutes": 30,
    "max_retry_attempts": 3,
    "retry_delay_seconds": 5,
    "data_retention_days": 90,
    "encryption_required": true,
    "compliance_level": "standard",
    "usage_count": 0,
    "success_rate": null,
    "avg_completion_time_minutes": null,
    "public_url": "http://localhost:3000/verify/fTsbTy2G",
    "total_documents": 4,
    "has_liveness": true,
    "has_face_match": true,
    "has_document_verification": true,
    "created_at": "2025-06-29T18:09:14.976736+00:00",
    "updated_at": "2025-07-21T13:17:20.650441+00:00"
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>

                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Retrieve detailed configuration information including verification steps, application settings, 
                        document requirements, and performance metrics for a specific configuration.
                      </Typography>
                    </Box>
                  )}

                  {/* UI Customization */}
                  {section.id === 'customization' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Application Settings
                      </Typography>
                      
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`"application_settings": {
  "topBarColor": "#6366F1",
  "buttonColor": "#6366F1",
  "customMessage": "Welcome to our verification system",
  "showTopBarColor": false,
  "showButtonColor": false,
  "showCustomMessage": false
}`}
                          </Typography>
                        </CardContent>
                      </Card>

                      <Stack spacing={2}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Box sx={{ width: 24, height: 24, bgcolor: '#6366F1', borderRadius: 1 }} />
                          <Typography variant="body2" color="text.secondary">
                            <strong>topBarColor</strong> & <strong>buttonColor</strong>: Customize your brand colors
                          </Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                          <strong>customMessage</strong>: Set a welcome message for your users
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          <strong>show* flags</strong>: Control visibility of custom styling elements
                        </Typography>
                      </Stack>
                    </Box>
                  )}

                  <Box sx={{ 
                    p: 3, 
                    bgcolor: alpha(section.color, 0.05), 
                    border: `1px solid ${alpha(section.color, 0.2)}`,
                    borderRadius: 2, 
                    mt: 3
                  }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: section.color }}>
                      💡 Note: {section.id === 'list-configurations' 
                        ? 'Configurations can be filtered by status and paginated using limit/offset parameters.'
                        : section.id === 'configuration-structure'
                        ? 'Each configuration includes detailed verification steps, user data fields, and application settings.'
                        : section.id === 'list-single-configuration'
                        ? 'Single configuration responses include complete verification settings, document requirements, and performance metrics.'
                        : 'UI customization helps maintain brand consistency during the verification process.'
                      }
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Paper>
          ))}

          {/* Quick Reference Section */}
          <Paper 
            elevation={0}
            sx={{ 
              p: 4, 
              mt: 6,
              bgcolor: alpha('#F59E0B', 0.03),
              border: `1px solid ${alpha('#F59E0B', 0.1)}`,
              borderRadius: 3,
              textAlign: 'center'
            }}
          >
            <SettingsIcon sx={{ fontSize: 48, color: '#F59E0B', mb: 2 }} />
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600, 
                mb: 2,
                color: 'text.primary'
              }}
            >
              Configuration Management
            </Typography>
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ mb: 3, maxWidth: 600, mx: 'auto', lineHeight: 1.6 }}
            >
              Use configurations to create tailored verification flows for different use cases. 
              Each configuration can be customized with specific verification requirements and UI branding.
            </Typography>
            
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              spacing={2} 
              justifyContent="center"
            >
              <Button
                variant="contained"
                size="large"
                href="/docs/guides/sessions"
                sx={{
                  bgcolor: '#F59E0B',
                  '&:hover': { bgcolor: '#D97706' },
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none'
                }}
              >
                Session Management
              </Button>
              <Button
                variant="outlined"
                size="large"
                href="/docs/api/v1"
                sx={{
                  borderColor: '#F59E0B',
                  color: '#F59E0B',
                  borderRadius: 3,
                  py: 1.5,
                  px: 4,
                  fontWeight: 600,
                  textTransform: 'none',
                  '&:hover': {
                    borderColor: '#D97706',
                    bgcolor: alpha('#F59E0B', 0.05)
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