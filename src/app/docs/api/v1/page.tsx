'use client';

import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Chip,
  Alert,
  Stack,
  Button,
  Card,
  CardContent,
  alpha
} from '@mui/material';
import {
  Security as SecurityIcon,
  Person as PersonIcon,
  Assignment as AssignmentIcon,
  Verified as VerifiedIcon,
  PlayArrow as PlayArrowIcon,
  Description as DescriptionIcon,
  CloudUpload as CloudUploadIcon,
  Fingerprint as FingerprintIcon,
  CheckCircle as CheckCircleIcon,
  ContentCopy as ContentCopyIcon,
  Launch as LaunchIcon,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import { DocsThemeToggle } from '@/theme/DocsThemeContext';
import Link from 'next/link';

export default function APIv1Docs() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copyToClipboard = async (text: string, codeType: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedCode(codeType);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const CodeBlock = ({ children, title, copyText }: { children: string; title?: string; copyText?: string }) => (
    <Paper 
      elevation={0} 
      sx={{ 
        bgcolor: '#0F172A',
        color: '#E2E8F0', 
        borderRadius: 3,
        overflow: 'hidden',
        border: `1px solid ${alpha('#6366F1', 0.2)}`
      }}
    >
      {title && (
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          px: 3, 
          py: 2, 
          bgcolor: alpha('#6366F1', 0.1),
          borderBottom: `1px solid ${alpha('#6366F1', 0.2)}`
        }}>
          <Typography variant="body2" sx={{ color: '#6366F1', fontWeight: 600, fontSize: '13px' }}>
            {title}
          </Typography>
          {copyText && (
            <Button
              size="small"
              startIcon={<ContentCopyIcon sx={{ fontSize: '14px' }} />}
              onClick={() => copyToClipboard(copyText, title || '')}
              sx={{ 
                color: '#6366F1', 
                fontSize: '11px',
                textTransform: 'none',
                minHeight: '24px',
                px: 1
      }}
    >
              {copiedCode === title ? 'Copied!' : 'Copy'}
            </Button>
          )}
        </Box>
      )}
      <Box sx={{ p: 3 }}>
        <pre style={{ 
          margin: 0, 
          whiteSpace: 'pre-wrap',
          fontFamily: 'Consolas, Monaco, "SF Mono", monospace',
          fontSize: '13px',
          lineHeight: 1.6
        }}>
          {children}
        </pre>
      </Box>
    </Paper>
  );

  const FeatureCard = ({ 
    icon, 
    title, 
    description, 
    color = '#6366F1' 
  }: { 
    icon: React.ReactNode; 
    title: string; 
    description: string;
    color?: string;
  }) => (
    <Card 
            sx={{
        height: '100%',
        border: `1px solid ${alpha(color, 0.12)}`,
        borderRadius: 3,
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          boxShadow: `0 8px 25px ${alpha(color, 0.15)}`,
          transform: 'translateY(-2px)'
        }
      }}
    >
      <CardContent sx={{ p: 3 }}>
                 <Box sx={{ 
           width: 48, 
           height: 48, 
           borderRadius: 2,
           bgcolor: alpha(color, 0.1),
           display: 'flex',
           alignItems: 'center',
           justifyContent: 'center',
           mb: 2,
           '& svg': {
             color: color,
             fontSize: '24px'
           }
         }}>
           {icon}
         </Box>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
          {description}
          </Typography>
      </CardContent>
    </Card>
      );



    return (
    <Box sx={{ 
      minHeight: '100vh',
      background: `linear-gradient(135deg, 
        ${alpha('#6366F1', 0.02)} 0%, 
        ${alpha('#8B5CF6', 0.02)} 50%, 
        ${alpha('#06B6D4', 0.02)} 100%
      )`
    }}>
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
        zIndex: 10
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Button
            component={Link}
            href="/docs"
            startIcon={<ArrowBackIcon />}
        sx={{
          color: 'text.secondary',
          textTransform: 'none',
              fontWeight: 500,
          '&:hover': {
                bgcolor: 'action.hover',
          },
        }}
      >
            Back to Docs
      </Button>
    </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <DocsThemeToggle />
        </Box>
      </Box>

      {/* Hero Section */}
      <Box sx={{ 
        background: `linear-gradient(135deg, 
          ${alpha('#6366F1', 0.05)} 0%, 
          ${alpha('#8B5CF6', 0.05)} 100%
        )`,
        py: { xs: 6, md: 10 },
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Background Pattern */}
        <Box sx={{ 
          position: 'absolute',
          top: 0, 
          right: 0,
          width: '50%',
          height: '100%',
          background: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%236366F1' fill-opacity='0.03'%3E%3Cpath d='m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          opacity: 0.4
        }} />

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: { xs: 'center', md: 'flex-start' }, mb: 3 }}>
              <Box sx={{ 
                p: 1,
                borderRadius: 2,
                bgcolor: alpha('#6366F1', 0.1),
                border: `1px solid ${alpha('#6366F1', 0.2)}`,
                mr: 2
              }}>
                <DescriptionIcon sx={{ color: '#6366F1', fontSize: '28px' }} />
              </Box>
              <Box>
                <Typography 
                  variant="h1" 
                  sx={{ 
                    fontWeight: 800,
                    fontSize: { xs: '2.5rem', md: '3.5rem' },
                    background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    mb: 0
                  }}
                >
                  Introduction
                </Typography>
                <Chip 
                  label="API v1.0" 
                  color="primary" 
                  variant="outlined" 
                  size="small" 
                  sx={{ mt: 1 }}
                />
              </Box>
              </Box>
              
            <Typography 
              variant="h4" 
              sx={{ 
                color: 'text.secondary',
                fontWeight: 400,
                mb: 4,
                maxWidth: '600px',
                mx: { xs: 'auto', md: 0 },
                lineHeight: 1.4
              }}
            >
              This comprehensive reference encapsulates all available API endpoints tailored for your frontend project. 
              Customize it to swiftly access code snippets, share content, or stay abreast of the latest updates.
              <Box component="span" sx={{ 
                display: 'block', 
                mt: 2,
                color: '#6366F1',
                fontWeight: 500
              }}>
                Empower your project with flexibility and efficiency.
              </Box>
              </Typography>
              
            <Alert 
              severity="info" 
              icon={<CloudUploadIcon />}
              sx={{ 
                mb: 4, 
                maxWidth: '600px',
                mx: { xs: 'auto', md: 0 },
                borderRadius: 3,
                bgcolor: alpha('#6366F1', 0.05),
                border: `1px solid ${alpha('#6366F1', 0.2)}`
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                <strong>Base URL:</strong>{' '}
                <code style={{ 
                  backgroundColor: alpha('#6366F1', 0.1), 
                  padding: '4px 8px', 
                  borderRadius: '6px',
                  fontSize: '13px'
                }}>
                  https://your-domain.com/api/v1
                </code>
                </Typography>
              </Alert>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
              <Button
                variant="contained"
                startIcon={<PlayArrowIcon />}
                size="large"
                sx={{
                  bgcolor: '#6366F1',
                  '&:hover': { bgcolor: '#4F46E5' },
                  borderRadius: 2,
                  py: 1.5,
                  px: 3,
                  fontWeight: 600,
                  textTransform: 'none'
                }}
              >
                Get Started
              </Button>
              <Button
                variant="outlined"
                startIcon={<LaunchIcon />}
                size="large"
                sx={{
                  borderColor: '#6366F1',
                  color: '#6366F1',
                  borderRadius: 2,
                  py: 1.5,
                  px: 3,
                  fontWeight: 600,
                  textTransform: 'none',
                  '&:hover': {
                    borderColor: '#4F46E5',
                    bgcolor: alpha('#6366F1', 0.05)
                  }
                }}
              >
                Live Examples
              </Button>
            </Stack>
                </Box>
        </Container>
                </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
        {/* Setup Section */}
        <Paper 
          elevation={0}
          sx={{ 
            p: { xs: 3, md: 5 }, 
            mb: 6, 
            borderRadius: 4,
            border: `1px solid ${alpha('#6366F1', 0.1)}`,
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <Box sx={{
            position: 'absolute',
            top: -50,
            right: -50,
            width: 100,
            height: 100,
            borderRadius: '50%',
            background: `linear-gradient(135deg, ${alpha('#6366F1', 0.1)}, ${alpha('#8B5CF6', 0.05)})`,
            filter: 'blur(20px)'
          }} />
          
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Typography 
              variant="h3" 
              sx={{ 
                fontWeight: 700, 
                mb: 2,
                color: 'text.primary'
              }}
            >
              Setup
            </Typography>
            
            <Typography variant="h6" color="text.secondary" paragraph sx={{ mb: 4, lineHeight: 1.6 }}>
              In order to use this reference properly, we recommend you install the AutoVerify Client. 
              That way you can make full use of our API client generation and code completion tooling.
            </Typography>

            <Typography variant="body1" color="text.secondary" paragraph sx={{ mb: 4 }}>
              Of course you can also call the AutoVerify API directly, without using the generated client.
              </Typography>
              
            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Install the AutoVerify CLI and generate the API client
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 3 }}>
                <Chip label="npm" variant="outlined" sx={{ fontFamily: 'monospace' }} />
                <Chip label="pnpm" variant="outlined" sx={{ fontFamily: 'monospace' }} />
                <Chip label="yarn" variant="outlined" sx={{ fontFamily: 'monospace' }} />
              </Stack>

              <CodeBlock 
                title="Terminal"
                copyText="npm install -g @autoverify/cli"
              >
npm install -g @autoverify/cli
              </CodeBlock>
            </Box>
          </Box>
        </Paper>

        {/* Documentation Flavour */}
        <Paper 
          elevation={0}
        sx={{
            p: { xs: 3, md: 5 }, 
            mb: 6, 
            borderRadius: 4,
            border: `1px solid ${alpha('#6366F1', 0.1)}`
        }}
      >
          <Typography 
            variant="h3" 
        sx={{
              fontWeight: 700, 
              mb: 2,
              color: 'text.primary'
            }}
          >
            Documentation Flavour
          </Typography>
          
          <Typography variant="h6" color="text.secondary" paragraph sx={{ mb: 4 }}>
            Select which flavour for generating code examples below:
          </Typography>

          <Stack spacing={3}>
            <Card 
              sx={{ 
                border: `2px solid #6366F1`,
                borderRadius: 3,
                bgcolor: alpha('#6366F1', 0.02)
        }}
      >
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Box sx={{
                      width: 40, 
                      height: 40, 
                      borderRadius: 2,
                      bgcolor: '#6366F1',
                      color: 'white',
          display: 'flex',
          alignItems: 'center',
                      justifyContent: 'center',
                      mr: 3,
                      fontWeight: 'bold'
        }}>
                      AV
                    </Box>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                        AutoVerify Client
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        The official client library for JS applications, with full TypeScript support. 
                        Comes without any framework dependencies.
          </Typography>
                    </Box>
                  </Box>
                  <Chip 
                    label="enabled" 
                    color="primary" 
                    variant="filled"
                    sx={{ fontWeight: 600 }}
                  />
        </Box>
                <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
                  <Button
                    variant="outlined"
                    startIcon={<LaunchIcon />}
                    size="small"
                    href="#"
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2
                    }}
                  >
                    npm Package
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<LaunchIcon />}
                    size="small"
                    href="#"
          sx={{ 
                      textTransform: 'none',
                      borderRadius: 2
                    }}
                  >
                    Github Repository
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            <Card sx={{ border: `1px solid ${alpha('#6366F1', 0.2)}`, borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Box sx={{ 
                      width: 40, 
                      height: 40, 
                      borderRadius: 2,
                      bgcolor: '#F59E0B',
                      color: 'white',
              display: 'flex', 
              alignItems: 'center',
                      justifyContent: 'center',
                      mr: 3,
                      fontSize: '14px',
                      fontWeight: 'bold'
                    }}>
                      ES
                    </Box>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                        ES Fetch API (Vanilla Javascript)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        The official client library for JS applications, with full TypeScript support. 
                        Comes without any framework dependencies.
                      </Typography>
                    </Box>
                  </Box>
                  <Button
                    variant="outlined"
                    size="small"
                sx={{ 
                      textTransform: 'none',
                      borderRadius: 2
                }}
              >
                    enable
                  </Button>
            </Box>
                <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
                  <Button
                    variant="outlined"
                    startIcon={<LaunchIcon />}
                    size="small"
                    href="#"
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2
                    }}
                  >
                    npm Package
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<LaunchIcon />}
                    size="small"
                    href="#"
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2
                    }}
                  >
                    Github Repository
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Paper>

        {/* Features Grid */}
        <Box sx={{ mb: 6 }}>
          <Typography 
            variant="h3" 
            sx={{ 
              fontWeight: 700, 
              mb: 2,
              textAlign: 'center',
              color: 'text.primary'
            }}
          >
            Available Endpoints
            </Typography>
            
          <Typography 
            variant="h6" 
            color="text.secondary" 
            sx={{ 
              textAlign: 'center', 
              mb: 5, 
              maxWidth: '600px', 
              mx: 'auto' 
            }}
          >
              The AutoVerify API provides a comprehensive solution for identity verification, supporting user data collection, 
              government document verification, and biometric authentication methods.
            </Typography>

                     <Box sx={{ 
             display: 'grid', 
             gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, 
             gap: 4 
           }}>
             <FeatureCard
               icon={<AssignmentIcon />}
               title="/verification/sessions"
               description="Create verification sessions"
               color="#6366F1"
             />
             <FeatureCard
               icon={<PersonIcon />}
               title="/verification/sessions"
               description="List verification sessions"
               color="#06B6D4"
             />
             <FeatureCard
               icon={<VerifiedIcon />}
               title="/verification/sessions/{id}/government-data"
               description="Submit documents"
               color="#10B981"
             />
             <FeatureCard
               icon={<FingerprintIcon />}
               title="/verification/sessions/{id}/verification"
               description="Submit verification"
               color="#8B5CF6"
             />
              </Box>
              </Box>

        {/* Quick Example */}
        <Paper 
          elevation={0}
          sx={{ 
            p: { xs: 3, md: 5 }, 
            mb: 6, 
            borderRadius: 4,
            border: `1px solid ${alpha('#6366F1', 0.1)}`
          }}
        >
          <Typography 
            variant="h3" 
            sx={{ 
              fontWeight: 700, 
              mb: 2,
              color: 'text.primary'
            }}
          >
              Authentication
            </Typography>
            
          <Typography variant="h6" color="text.secondary" paragraph sx={{ mb: 4 }}>
              All API requests require authentication using your API key. Include your API key in the request headers:
            </Typography>

          <CodeBlock 
            title="cURL Example"
            copyText={`curl -H "x-api-key: your_api_key_here" \\
  https://your-domain.com/api/v1/verification/sessions`}
          >
{`curl -H "x-api-key: your_api_key_here" \\
  https://your-domain.com/api/v1/verification/sessions`}
            </CodeBlock>

          <Alert 
            severity="warning" 
            icon={<SecurityIcon />}
            sx={{ 
              mt: 3,
              borderRadius: 2,
              bgcolor: alpha('#F59E0B', 0.05),
              border: `1px solid ${alpha('#F59E0B', 0.2)}`
            }}
          >
              <Typography variant="body2">
              <strong>Alternative:</strong> You can also use the Authorization header:{' '}
              <code style={{ 
                backgroundColor: alpha('#F59E0B', 0.1), 
                padding: '2px 6px', 
                borderRadius: '4px' 
              }}>
                Authorization: Bearer your_api_key_here
              </code>
              </Typography>
            </Alert>
          </Paper>

        {/* Footer CTA */}
        <Paper 
          elevation={0}
          sx={{ 
            p: { xs: 4, md: 6 }, 
            textAlign: 'center',
            borderRadius: 4,
            background: `linear-gradient(135deg, 
              ${alpha('#6366F1', 0.05)} 0%, 
              ${alpha('#8B5CF6', 0.05)} 100%
            )`,
            border: `1px solid ${alpha('#6366F1', 0.1)}`
          }}
        >
          <CheckCircleIcon sx={{ fontSize: '48px', color: '#10B981', mb: 2 }} />
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 600, 
              mb: 2,
              color: 'text.primary'
            }}
          >
            Ready to Get Started?
            </Typography>
          <Typography variant="body1" color="text.secondary" paragraph sx={{ mb: 4 }}>
              Need help? Contact our support team or check out our integration guides.
            </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
            <Button
              variant="contained"
              startIcon={<PlayArrowIcon />}
              size="large"
              sx={{
                bgcolor: '#6366F1',
                '&:hover': { bgcolor: '#4F46E5' },
                borderRadius: 2,
                py: 1.5,
                px: 4,
                fontWeight: 600,
                textTransform: 'none'
              }}
            >
              Start Building
            </Button>
            <Button
              variant="outlined"
              startIcon={<LaunchIcon />}
              size="large"
              sx={{
                borderColor: '#6366F1',
                color: '#6366F1',
                borderRadius: 2,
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
              View Examples
            </Button>
          </Stack>
          </Paper>
      </Container>
    </Box>
  );
} 