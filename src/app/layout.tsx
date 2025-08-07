'use client';

import './globals.css';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import { ThemeProvider } from '@/theme/ThemeContext';
import { AuthProvider } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import NotificationsPanel from '@/components/NotificationsPanel';
import { Box } from '@mui/material';
import { usePathname } from 'next/navigation';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isOverviewPage = pathname === '/overview';
  const isAuthPage = pathname === '/' || pathname.startsWith('/signup') || pathname.startsWith('/login') || pathname === '/schedule-demo';
  const isVerifyPage = pathname.startsWith('/verify');
  const isDocsPage = pathname.startsWith('/docs');

  if (isAuthPage || isVerifyPage || isDocsPage) {
    return (
      <html lang="en">
        <body>
          <AppRouterCacheProvider options={{ enableCssLayer: true }}>
            <ThemeProvider>
              <AuthProvider>
                {children}
              </AuthProvider>
            </ThemeProvider>
          </AppRouterCacheProvider>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <ThemeProvider>
            <AuthProvider>
              <Sidebar />
              <Box
                component="main"
                sx={{
                  ml: '280px',
                  mr: isOverviewPage ? '300px' : 0,
                  minHeight: '100vh',
                  backgroundColor: 'background.default',
                  position: 'relative',
                  pt: '64px',
                  transition: 'margin-right 0.3s ease-in-out',
                }}
              >
                <Header />
                <Box sx={{ p: 3 }}>{children}</Box>
              </Box>
              {isOverviewPage && <NotificationsPanel />}
            </AuthProvider>
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
