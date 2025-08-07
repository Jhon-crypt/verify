'use client';

import { Box, Typography } from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';

interface LogoProps {
  iconColor?: string;
  textColor?: string;
  textHighlightColor?: string;
  href?: string;
}

export default function Logo({ 
  iconColor = '#6366F1',
  textColor = 'text.primary',
  textHighlightColor = '#6366F1',
  href
}: LogoProps = {}) {
  const pathname = usePathname();
  const isHomePage = pathname === '/';
  
  // If href is not provided and we're not on the homepage, link to homepage
  const logoHref = href || (!isHomePage ? '/' : undefined);
  
  const LogoContent = (
    <Box sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      gap: 1,
      cursor: logoHref ? 'pointer' : 'default',
      '&:hover': logoHref ? {
        opacity: 0.9,
        transform: 'translateY(-1px)',
        transition: 'all 0.2s ease-in-out'
      } : {}
    }}>
      <VerifiedUserIcon
        sx={{
          fontSize: 32,
          color: iconColor,
        }}
      />
      <Typography
        variant="h5"
        sx={{
          fontWeight: 700,
          color: textColor,
          '& span': {
            color: textHighlightColor,
          },
        }}
      >
        Auto<span>Verify</span>
      </Typography>
    </Box>
  );

  if (logoHref) {
    return (
      <NextLink href={logoHref} style={{ textDecoration: 'none' }}>
        {LogoContent}
      </NextLink>
    );
  }

  return LogoContent;
} 