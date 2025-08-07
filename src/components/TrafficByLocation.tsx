'use client';

import { Card, CardContent, Typography, Box } from '@mui/material';
import dynamic from 'next/dynamic';
import { ApexOptions } from 'apexcharts';

// Dynamically import ApexCharts to avoid SSR issues
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const chartOptions: ApexOptions = {
  chart: {
    type: 'donut',
  },
  colors: ['#4318FF', '#6AD2FF', '#82D616', '#A3AED0'],
  labels: ['United States', 'Canada', 'Mexico', 'Other'],
  legend: {
    show: true,
    position: 'right',
    fontSize: '14px',
    labels: {
      colors: '#707EAE',
    },
    markers: {
      offsetX: -5,
      size: 8,
    },
    itemMargin: {
      horizontal: 10,
      vertical: 5,
    },
  },
  plotOptions: {
    pie: {
      donut: {
        size: '70%',
        labels: {
          show: true,
          name: {
            show: true,
            fontSize: '14px',
            color: '#707EAE',
          },
          value: {
            show: true,
            fontSize: '14px',
            color: '#2B3674',
            formatter: (val) => `${val}%`,
          },
          total: {
            show: false,
          },
        },
      },
    },
  },
  dataLabels: {
    enabled: false,
  },
  responsive: [{
    breakpoint: 480,
    options: {
      legend: {
        position: 'bottom',
      },
    },
  }],
};

const series = [52.1, 22.8, 13.9, 11.2];

export default function TrafficByLocation() {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 3, color: 'text.primary' }}>
          Traffic by Location
        </Typography>
        <Box sx={{ height: 350, display: 'flex', alignItems: 'center' }}>
          <Chart
            options={chartOptions}
            series={series}
            type="donut"
            height="100%"
          />
        </Box>
      </CardContent>
    </Card>
  );
} 