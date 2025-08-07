'use client';

import { Box, Typography, Paper } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';

interface AddressMapProps {
  address: string;
}

export default function AddressMap({ address }: AddressMapProps) {
  // Split address into parts for better formatting
  const addressParts = address.split(',').map(part => part.trim());

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        mt: 2,
        border: '1px solid',
        borderColor: 'divider',
          borderRadius: 1,
        bgcolor: '#f8fafc',
        transition: 'all 0.2s ease-in-out',
            '&:hover': {
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          transform: 'translateY(-2px)'
            }
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
        <LocationOnIcon
          sx={{
            color: 'primary.main',
            fontSize: 28,
            mt: 0.5
      }}
        />
        <Box>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 600,
              color: 'text.primary',
              mb: 1
            }}
          >
            Primary Address
          </Typography>
          {addressParts.map((part, index) => (
            <Typography
              key={index}
              variant="body1"
              sx={{
                color: 'text.secondary',
                lineHeight: 1.6
              }}
            >
              {part}
            </Typography>
          ))}
        </Box>
    </Box>
    </Paper>
  );
} 