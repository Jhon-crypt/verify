'use client';

import { Card, CardContent, Typography, Box, LinearProgress } from '@mui/material';

interface WebsiteTraffic {
  name: string;
  value: number;
  progress: number;
}

const websites: WebsiteTraffic[] = [
  {
    name: 'Google',
    value: 3.5,
    progress: 70,
  },
  {
    name: 'YouTube',
    value: 2.8,
    progress: 56,
  },
  {
    name: 'Instagram',
    value: 2.1,
    progress: 42,
  },
  {
    name: 'Pinterest',
    value: 1.5,
    progress: 30,
  },
  {
    name: 'Facebook',
    value: 1.2,
    progress: 24,
  },
  {
    name: 'Twitter',
    value: 0.8,
    progress: 16,
  },
];

export default function TrafficByWebsite() {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 3 }}>
          Traffic by Website
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {websites.map((website) => (
            <Box key={website.name} sx={{ width: '100%' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {website.name}
                </Typography>
                <Typography variant="body2" color="text.primary">
                  {website.value}K
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={website.progress}
                sx={{
                  height: 6,
                  borderRadius: 3,
                  bgcolor: 'background.neutral',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 3,
                    bgcolor: 'primary.main',
                  },
                }}
              />
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
} 