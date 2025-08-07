'use client';

import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import { DocsThemeProvider } from '@/theme/DocsThemeContext';

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <DocsThemeProvider>
            {children}
          </DocsThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
} 