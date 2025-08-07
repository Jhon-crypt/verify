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
  Email as EmailIcon,
  Face as FaceIcon,
  CameraAlt as CameraIcon,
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

const verificationMethods = [
  {
    id: 'email-verification',
    title: 'Email Verification',
    description: 'Send and verify OTP codes via email for secure identity confirmation',
    icon: <EmailIcon />,
    color: '#059669'
  },
  {
    id: 'liveness-detection',
    title: 'Liveness Detection',
    description: 'Verify user presence with pose-based liveness checks using center, left, and right poses',
    icon: <FaceIcon />,
    color: '#7C3AED'
  },
  {
    id: 'static-face-match',
    title: 'Static Face Match',
    description: 'Compare uploaded photos for facial recognition and identity matching',
    icon: <CameraIcon />,
    color: '#DC2626'
  }
];

export default function VerificationPage() {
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
        color: item.href === '/docs/guides/verification' ? '#6366F1' : 'text.secondary',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        backgroundColor: item.href === '/docs/guides/verification' ? alpha('#6366F1', 0.08) : 'transparent',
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
          fontWeight: item.href === '/docs/guides/verification' ? 600 : 500,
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
              Verification Methods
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
              Comprehensive verification methods including email verification, liveness detection with multiple poses, 
              and static face matching for robust identity confirmation.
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

          {/* Verification Methods */}
          {verificationMethods.map((method) => (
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

                  {/* Email Verification */}
                  {method.id === 'email-verification' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Send Email OTP
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/email-verification
Content-Type: application/json

{
  "action": "send_otp",
  "email": "johnoladele690@gmail.com"
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Response:
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 4 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "message": "Verification code sent to your email address",
  "data": {
    "email": "johnoladele690@gmail.com",
    "expires_in": 600
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>

                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Verify Email OTP
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/email-verification
Content-Type: application/json

{
  "action": "verify_otp",
  "email": "johnoladele690@gmail.com",
  "otp": "367751"
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Response:
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "message": "Email verified successfully",
  "data": {
    "email": "johnoladele690@gmail.com",
    "verified_at": "2025-07-21T12:35:23.081Z"
  }
}`}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Box>
                  )}

                  {/* Liveness Detection */}
                  {method.id === 'liveness-detection' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Liveness Check with Pose Types
                      </Typography>
                      <Typography variant="body1" sx={{ mb: 2 }}>
                        The liveness detection accepts three pose types: <strong>center</strong>, <strong>left</strong>, and <strong>right</strong>.
                      </Typography>
                      
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/liveness-check
Content-Type: multipart/form-data

file: [User photo/selfie]
poseType: center  // Options: "center", "left", "right"`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Response:
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "message": "Liveness photo uploaded and processed successfully",
  "data": {
    "liveness_check_id": "20e4420a-63cb-4c46-afe0-35a800716349",
    "pose_type": "center",
    "url": "https://.../liveness_center_1753103866537.jpg",
    "file_size": 20659,
    "file_type": "image/jpeg"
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
                          📱 Pose Types Explained:
                        </Typography>
                        <Stack spacing={1}>
                          <Typography variant="body2" color="text.secondary">
                            • <strong>center</strong>: User looking straight at the camera
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • <strong>left</strong>: User turning head to their left
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            • <strong>right</strong>: User turning head to their right
                          </Typography>
                        </Stack>
                      </Box>
                    </Box>
                  )}

                  {/* Static Face Match */}
                  {method.id === 'static-face-match' && (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Static Face Match
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`POST /api/v1/verification/sessions/{session_id}/static-face-match
Content-Type: multipart/form-data

file: [User photo for comparison]`}
                          </Typography>
                        </CardContent>
                      </Card>
                      
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Response:
                      </Typography>
                      <Card sx={{ bgcolor: '#1a1a1a', color: '#e5e5e5', mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: '14px', m: 0 }}>
{`{
  "success": true,
  "message": "Static face match photo uploaded and processed successfully",
  "data": {
    "liveness_check_id": "6d835f65-e6e1-4a4f-98b7-f34a9212e148",
    "file_url": "https://.../static-face-match_1753102494408.jpg",
    "status": "passed",
    "confidence_score": 0.85,
    "processed_at": "2025-07-21T12:54:55.740Z"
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
                      💡 Note: {method.id === 'email-verification' 
                        ? 'OTP codes expire in 10 minutes (600 seconds) for security purposes.'
                        : method.id === 'liveness-detection'
                        ? 'Use different pose types to ensure comprehensive liveness verification and prevent spoofing attacks.'
                        : 'Face match includes a confidence score to help you determine the accuracy of the match.'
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
              Multi-Layer Verification
            </Typography>
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ mb: 3, maxWidth: 600, mx: 'auto', lineHeight: 1.6 }}
            >
              Combine email verification, liveness detection, and face matching for comprehensive identity verification. 
              Each method adds an additional layer of security to your verification process.
            </Typography>
            
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              spacing={2} 
              justifyContent="center"
            >
              <Button
                variant="contained"
                size="large"
                href="/docs/guides/government-data"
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
                Government Data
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