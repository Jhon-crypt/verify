'use client';

import { Box } from '@mui/material';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ 
      minHeight: '100vh',
      width: '100vw',
      overflow: 'hidden'
    }}>
      {children}
    </Box>
  );
} 