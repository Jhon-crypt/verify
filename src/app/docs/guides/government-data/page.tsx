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
  VerifiedUser as VerifiedUserIcon,
  CloudUpload as CloudUploadIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import Logo from '@/components/Logo';
import { DocsThemeToggle } from '@/theme/DocsThemeContext';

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

const governmentDataMethods = [
  {
    id: 'bvn',
    title: 'BVN Verification',
    description: 'Verify identity using Bank Verification Number (BVN) from Nigeria\'s banking system',
    icon: <BankIcon />,
    color: '#2563EB',
    endpoint: 'bvn-verification',
    method: 'POST',
    dataType: 'json'
  },
  {
    id: 'nin',
    title: 'NIN Document Upload',
    description: 'Upload National Identification Number (NIN) document for verification',
    icon: <CloudUploadIcon />,
    color: '#059669',
    endpoint: 'documents',
    method: 'POST',
    dataType: 'form-data'
  },
  {
    id: 'passport',
    title: 'Passport Document Upload',
    description: 'Upload passport document for identity verification',
    icon: <ArticleIcon />,
    color: '#7C3AED',
    endpoint: 'documents',
    method: 'POST',
    dataType: 'form-data'
  },
  {
    id: 'drivers-license',
    title: 'Driver\'s License Upload',
    description: 'Upload driver\'s license document for identity verification',
    icon: <VerifiedUserIcon />,
    color: '#DC2626',
    endpoint: 'documents',
    method: 'POST',
    dataType: 'form-data'
  }
];

export default function GovernmentDataPage() {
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
        color: item.href === '/docs/guides/government-data' ? '#6366F1' : 'text.secondary',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        backgroundColor: item.href === '/docs/guides/government-data' ? alpha('#6366F1', 0.08) : 'transparent',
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
          fontWeight: item.href === '/docs/guides/government-data' ? 600 : 500,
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
        <Logo />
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
          <Logo />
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
              <Logo />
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
              Government Data Verification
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
              Verify user identities using official government databases and documents. 
              Our API supports BVN verification and document uploads for NIN, passport, and driver&apos;s license.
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
                All endpoints require proper API authentication. If you haven&apos;t set up authentication yet, 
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

          {/* Government Data Methods */}
          {governmentDataMethods.map((method) => (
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
                  {React.cloneElement(method.icon, { 
                    sx: { color: method.color, fontSize: 24 } 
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
                    {method.title}
                  </Typography>
                  <Typography 
                    variant="body1" 
                    color="text.secondary" 
                    sx={{ mb: 3, lineHeight: 1.6 }}
                  >
                    {method.description}
                  </Typography>

                  {/* BVN Verification */}
                  {method.id === 'bvn' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Request
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/bvn-verification
Content-Type: application/json

{
  "bvn": "22612216066"
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Response
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "data": {
    "bvn": "22612216066",
    "verification_status": "verified",
    "bvn_data": {
      "bvn": "22612216066",
      "first_name": "JOHN",
      "last_name": "OLADELE", 
      "middle_name": "OLUWATOMIWA",
      "full_name": "JOHN OLUWATOMIWA OLADELE",
      "gender": "Male",
      "date_of_birth": "2003-05-23",
      "phone_number": "09061811990"
    },
    "verified_at": "2025-07-21T16:06:21.300Z"
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Box>
                  )}

                  {/* NIN Document Upload */}
                  {method.id === 'nin' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Request
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/documents
Content-Type: multipart/form-data

file: [NIN document image]
documentType: nin`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Response
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "document_id": "32a63802-a432-46f0-81a6-270e0908eb52",
    "document_type": "nin",
    "file_url": "https://.../nin_1753114035357.jpg",
    "status": "pending",
    "uploaded_at": "2025-07-21T16:07:22.192Z"
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Box>
                  )}

                  {/* Passport Document Upload */}
                  {method.id === 'passport' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Request
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/documents
Content-Type: multipart/form-data

file: [Passport document image]
documentType: passport`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Response
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "document_id": "dd73c857-6e16-417a-9a39-6e585f60ad47",
    "document_type": "passport",
    "file_url": "https://.../passport_1753114091009.jpg",
    "status": "pending",
    "uploaded_at": "2025-07-21T16:08:11.650Z"
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Box>
                  )}

                  {/* Driver's License Upload */}
                  {method.id === 'drivers-license' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Request
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/documents
Content-Type: multipart/form-data

file: [Driver's license document image]
documentType: driversLicense`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Response
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "document_id": "99b3fc42-89e9-49c7-8e40-2f99ce16eae8",
    "document_type": "driversLicense",
    "file_url": "https://.../driversLicense_1753114149585.jpg",
    "status": "pending",
    "uploaded_at": "2025-07-21T16:09:11.037Z"
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>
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
                      💡 Note: {method.id === 'bvn' 
                        ? 'BVN verification returns complete user data immediately upon successful verification.'
                        : 'Document uploads return a pending status initially. The document will be processed and verified asynchronously.'
                      }
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Paper>
          ))}

          {/* Summary Section */}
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
            <CheckCircleIcon sx={{ fontSize: 48, color: '#059669', mb: 2 }} />
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600, 
                mb: 2,
                color: 'text.primary'
              }}
            >
              Comprehensive Identity Verification
            </Typography>
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ mb: 3, maxWidth: 600, mx: 'auto', lineHeight: 1.6 }}
            >
              AutoVerify supports multiple government data sources to provide thorough identity verification. 
              Combine these methods for enhanced security and comprehensive user validation.
            </Typography>
            
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              spacing={2} 
              justifyContent="center"
            >
              <Button
                variant="contained"
                size="large"
                href="/docs/quickstart"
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
                Get Started
              </Button>
              <Button
                variant="outlined"
                size="large"
                href="/docs/api/v1"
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
                API Reference
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    </Box>
  );
} 