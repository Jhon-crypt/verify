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

export default function CompletePage() {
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
        color: item.href === '/docs/guides/complete' ? '#059669' : 'text.secondary',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        backgroundColor: item.href === '/docs/guides/complete' ? alpha('#059669', 0.08) : 'transparent',
        '&:hover': {
          backgroundColor: alpha('#059669', 0.08),
          color: '#059669',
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
          fontWeight: item.href === '/docs/guides/complete' ? 600 : 500,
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
                  bgcolor: alpha('#059669', 0.04),
                  '&:hover': {
                    bgcolor: alpha('#059669', 0.08),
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
              bgcolor: alpha('#059669', 0.02),
              border: `1px solid ${alpha('#059669', 0.08)}`,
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
              Complete Session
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
              Finalize verification sessions and retrieve comprehensive analysis results including face matching, 
              document verification, liveness checks, and personal information validation with detailed confidence scores.
            </Typography>
            
            <Box sx={{ 
              p: 3, 
              bgcolor: alpha('#059669', 0.08), 
              border: `1px solid ${alpha('#059669', 0.2)}`,
              borderRadius: 2
            }}>
              <Typography variant="body1" sx={{ fontWeight: 600, color: '#059669', mb: 1 }}>
                📖 Authentication Required
              </Typography>
              <Typography variant="body2" color="text.secondary">
                The complete endpoint requires proper API authentication. If you haven&apos;t set up authentication yet, 
                please refer to our{' '}
                <Button
                  component="a"
                  href="/docs/quickstart"
                  variant="text"
                  size="small"
                  sx={{ 
                    color: '#059669', 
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

          {/* Complete Session Endpoint */}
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
                  Complete Verification Session
                </Typography>
                <Typography 
                  variant="body1" 
                  color="text.secondary" 
                  sx={{ mb: 3, lineHeight: 1.6 }}
                >
                  Finalize a verification session and get comprehensive analysis results. This endpoint processes all verification data collected during the session and returns detailed analysis including face matching confidence, document verification status, liveness detection results, and personal information validation.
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
                      🎯 Analysis Breakdown:
                    </Typography>
                    <Stack spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>overall_score</strong>: Combined verification score (0-100) based on all verification methods
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>matches</strong>: Detailed results and scores for each verification type
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>analysis_details</strong>: Confidence levels and verification status with detailed explanations
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>status</strong>: "matched" or "unmatched" for each verification step
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        • <strong>confidence</strong>: Numerical confidence level (1-5) for analysis reliability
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
                    💡 Note: The complete endpoint should be called after all verification steps have been completed. It provides final analysis with detailed scoring and confidence levels for comprehensive verification assessment.
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Paper>

          {/* Quick Navigation Section */}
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
              Complete Your Verification Flow
            </Typography>
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ mb: 3, maxWidth: 600, mx: 'auto', lineHeight: 1.6 }}
            >
              Use the complete endpoint to finalize verification sessions and get comprehensive analysis results 
              for informed decision-making in your verification workflow.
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
                  bgcolor: '#059669',
                  '&:hover': { bgcolor: '#047857' },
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