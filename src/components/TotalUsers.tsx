'use client';

import { Card, CardContent, Typography, Box, useTheme } from '@mui/material';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { ApexOptions } from 'apexcharts';
import { useApiClient } from '@/hooks/useApiClient';

// Dynamically import ApexCharts to avoid SSR issues
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

interface ChartData {
  categories: string[];
  series: {
    name: string;
    data: number[];
  }[];
}

export default function TotalUsers() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { get } = useApiClient();
  const [chartData, setChartData] = useState<ChartData>({
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    series: [
      { name: 'This Year', data: [0, 0, 0, 0, 0, 0, 0] },
      { name: 'Last Year', data: [0, 0, 0, 0, 0, 0, 0] },
    ]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const { data, error } = await get<{ chartData: ChartData }>('/api/dashboard/users-chart');
        
        if (error) {
          console.error('Error fetching chart data:', error);
          return;
        }
        
        if (data.chartData) {
          setChartData(data.chartData);
        }
      } catch (error) {
        console.error('Error fetching chart data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();
  }, [get]);

const chartOptions: ApexOptions = {
  chart: {
    type: 'area',
    toolbar: {
      show: false,
    },
    zoom: {
      enabled: false,
    },
  },
  colors: ['#4318FF', '#A3AED0'],
  dataLabels: {
    enabled: false,
  },
  stroke: {
    curve: 'smooth',
    width: 2,
  },
  grid: {
    show: true,
    borderColor: '#E2E8F0',
    strokeDashArray: 0,
    xaxis: {
      lines: {
        show: false,
      },
    },
    yaxis: {
      lines: {
        show: true,
      },
    },
    padding: {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
  },
  tooltip: {
    theme: 'light',
    x: {
      show: true,
    },
  },
  xaxis: {
      categories: chartData.categories,
    labels: {
      style: {
        colors: '#707EAE',
        fontSize: '12px',
        fontWeight: 500,
      },
    },
    axisBorder: {
      show: false,
    },
    axisTicks: {
      show: false,
    },
  },
  yaxis: {
    show: true,
      min: 0,
    tickAmount: 4,
    labels: {
      style: {
        colors: '#707EAE',
        fontSize: '12px',
        fontWeight: 500,
      },
      formatter: (value) => value.toFixed(0),
    },
  },
  fill: {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: 0.4,
      opacityTo: 0.1,
      stops: [0, 100],
    },
  },
  legend: {
    show: true,
    position: 'bottom',
    horizontalAlign: 'left',
    markers: {
        size: 8,
        shape: 'circle',
    },
    itemMargin: {
      horizontal: 10,
    },
    labels: {
      colors: '#707EAE',
    },
  },
};

  return (
    <Card>
      <CardContent>
        <Box sx={{ 
          width: '100%',
          maxWidth: '100%',
          '& .recharts-wrapper': {
            width: '100% !important',
            height: '400px !important',
          },
          '& .recharts-surface': {
            width: '100% !important',
          }
        }}>
          <Typography variant="h6" sx={{ 
            fontSize: '1.25rem',
            fontWeight: 600,
            color: isDark ? '#fff' : 'text.primary',
            mb: 2
          }}>
            Total Users
          </Typography>
          <Box sx={{ height: 350 }}>
            {loading ? (
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                height: '100%' 
              }}>
                <Typography variant="body2" color="text.secondary">
                  Loading chart data...
                </Typography>
              </Box>
            ) : (
            <Chart
              options={chartOptions}
                series={chartData.series}
              type="area"
              height="100%"
            />
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
} 