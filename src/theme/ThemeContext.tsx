'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { createTheme, ThemeOptions } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

declare module '@mui/material/styles' {
  interface TypeBackground {
    neutral: string;
  }

  interface PaletteColor {
    lighter?: string;
  }
}

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  mode: ThemeMode;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    const savedMode = localStorage.getItem('themeMode') as ThemeMode;
    if (savedMode) {
      setMode(savedMode);
    }
  }, []);

  const theme = createTheme({
    palette: {
      mode,
      primary: {
        main: '#4318FF',
        light: '#6AD2FF',
        dark: '#2B3674',
      },
      secondary: {
        main: '#707EAE',
        light: '#A3AED0',
      },
      success: {
        main: '#01B574',
        light: '#C6F6D5',
        lighter: '#E6FFFA',
      },
      error: {
        main: '#FF5252',
        light: '#FFE2E5',
        lighter: '#FFF5F5',
      },
      background: {
        default: mode === 'light' ? '#F4F7FE' : '#111',
        paper: mode === 'light' ? '#FFFFFF' : '#1A1A1A',
        neutral: mode === 'light' ? '#E9EDF7' : '#242535',
      },
      text: {
        primary: mode === 'light' ? '#2B3674' : '#FFFFFF',
        secondary: mode === 'light' ? '#707EAE' : '#A0AEC0',
      },
      divider: mode === 'light' ? '#E9EDF7' : '#242535',
    },
    typography: {
      fontFamily: '"DM Sans", sans-serif',
      h1: {
        fontWeight: 700,
        fontSize: '32px',
        lineHeight: 1.2,
      },
      h2: {
        fontWeight: 700,
        fontSize: '24px',
        lineHeight: 1.2,
      },
      h4: {
        fontWeight: 700,
        fontSize: '20px',
        lineHeight: 1.2,
      },
      h6: {
        fontWeight: 600,
        fontSize: '16px',
      },
      body1: {
        fontSize: '14px',
      },
      body2: {
        fontSize: '14px',
      },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: '16px',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: '20px',
            boxShadow: mode === 'light' 
              ? '0px 2px 5.5px rgba(0, 0, 0, 0.02)'
              : '0px 2px 5.5px rgba(0, 0, 0, 0.1)',
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            borderRadius: '6px',
          },
          bar: {
            borderRadius: '6px',
          },
        },
      },
    },
  } as ThemeOptions);

  const toggleTheme = () => {
    const newMode = mode === 'light' ? 'dark' : 'light';
    setMode(newMode);
    localStorage.setItem('themeMode', newMode);
  };

  return (
    <ThemeContext.Provider value={{ mode, toggleTheme }}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
} 