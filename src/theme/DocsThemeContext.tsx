'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { createTheme, ThemeOptions } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { IconButton } from '@mui/material';
import { Brightness4 as DarkModeIcon, Brightness7 as LightModeIcon } from '@mui/icons-material';

declare module '@mui/material/styles' {
  interface TypeBackground {
    codeBlock?: string;
    sidebar?: string;
  }
}

type DocsThemeMode = 'light' | 'dark';

interface DocsThemeContextType {
  mode: DocsThemeMode;
  toggleTheme: () => void;
}

const DocsThemeContext = createContext<DocsThemeContextType | undefined>(undefined);

export function useDocsTheme() {
  const context = useContext(DocsThemeContext);
  if (!context) {
    throw new Error('useDocsTheme must be used within a DocsThemeProvider');
  }
  return context;
}

export function DocsThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<DocsThemeMode>('light');

  useEffect(() => {
    const savedMode = localStorage.getItem('docsThemeMode') as DocsThemeMode;
    if (savedMode) {
      setMode(savedMode);
    }
  }, []);

  const theme = createTheme({
    palette: {
      mode,
      primary: {
        main: '#6366F1', // Indigo for docs
        light: '#818CF8',
        dark: '#4F46E5',
      },
      secondary: {
        main: '#8B5CF6', // Purple accent
        light: '#A78BFA',
        dark: '#7C3AED',
      },
      success: {
        main: '#10B981',
        light: '#34D399',
        dark: '#059669',
      },
      warning: {
        main: '#F59E0B',
        light: '#FBBF24',
        dark: '#D97706',
      },
      error: {
        main: '#EF4444',
        light: '#F87171',
        dark: '#DC2626',
      },
      background: {
        default: mode === 'light' ? '#FFFFFF' : '#0F172A',
        paper: mode === 'light' ? '#FFFFFF' : '#1E293B',
        codeBlock: mode === 'light' ? '#F8FAFC' : '#0F172A',
        sidebar: mode === 'light' ? '#F8FAFC' : '#1E293B',
      },
      text: {
        primary: mode === 'light' ? '#1E293B' : '#F1F5F9',
        secondary: mode === 'light' ? '#64748B' : '#94A3B8',
      },
      divider: mode === 'light' ? '#E2E8F0' : '#334155',
    },
    typography: {
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      h1: {
        fontWeight: 800,
        fontSize: '2.5rem',
        lineHeight: 1.2,
        letterSpacing: '-0.025em',
      },
      h2: {
        fontWeight: 700,
        fontSize: '2rem',
        lineHeight: 1.25,
        letterSpacing: '-0.025em',
      },
      h3: {
        fontWeight: 600,
        fontSize: '1.5rem',
        lineHeight: 1.3,
        letterSpacing: '-0.025em',
      },
      h4: {
        fontWeight: 600,
        fontSize: '1.25rem',
        lineHeight: 1.4,
      },
      h5: {
        fontWeight: 600,
        fontSize: '1.125rem',
        lineHeight: 1.4,
      },
      h6: {
        fontWeight: 600,
        fontSize: '1rem',
        lineHeight: 1.4,
      },
      body1: {
        fontSize: '1rem',
        lineHeight: 1.7,
      },
      body2: {
        fontSize: '0.875rem',
        lineHeight: 1.6,
      },
      code: {
        fontFamily: '"Fira Code", "JetBrains Mono", Menlo, Monaco, "Courier New", monospace',
        fontSize: '0.875rem',
      },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: '8px',
            fontWeight: 500,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: '12px',
            boxShadow: mode === 'light' 
              ? '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)'
              : '0 1px 3px 0 rgb(0 0 0 / 0.3), 0 1px 2px -1px rgb(0 0 0 / 0.3)',
            border: mode === 'light' ? '1px solid #E2E8F0' : '1px solid #334155',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: '6px',
          },
        },
      },
    },
  } as ThemeOptions);

  const toggleTheme = () => {
    const newMode = mode === 'light' ? 'dark' : 'light';
    setMode(newMode);
    localStorage.setItem('docsThemeMode', newMode);
  };

  return (
    <DocsThemeContext.Provider value={{ mode, toggleTheme }}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </DocsThemeContext.Provider>
  );
}

// Dark Mode Toggle Componen
export function DocsThemeToggle() {
  const { mode, toggleTheme } = useDocsTheme();

  return (
    <IconButton
      onClick={toggleTheme}
      sx={{
        color: 'text.primary',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        width: 40,
        height: 40,
        '&:hover': {
          bgcolor: 'action.hover',
        },
        transition: 'all 0.2s ease',
      }}
      title={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
    >
      {mode === 'light' ? <DarkModeIcon fontSize="small" /> : <LightModeIcon fontSize="small" />}
    </IconButton>
  );
} 