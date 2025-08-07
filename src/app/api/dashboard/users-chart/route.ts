import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(request: Request) {
  try {
    // Get organization ID from headers
    const organizationId = request.headers.get('x-organization-id');
    
    if (!organizationId) {
      return NextResponse.json({ error: 'Organization ID required' }, { status: 400 });
    }

    // Get ALL users for this organization to calculate cumulative totals
    const { data: users, error: usersError } = await supabaseAdmin
      .from('users')
      .select('id, created_at, email, full_name')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: true })

    if (usersError) {
      console.error('Error fetching users:', usersError)
      return NextResponse.json({ error: 'Failed to fetch user data' }, { status: 500 })
    }

    console.log('Organization ID:', organizationId);
    console.log('Found users:', users?.length);

    const currentYear = new Date().getFullYear()
    const lastYear = currentYear - 1
    const currentMonth = new Date().getMonth()

    // Get month names for current display (June to December for current year trend)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const chartMonths = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

    // Calculate cumulative user counts up to each month
    const calculateCumulativeData = (year: number) => {
      return chartMonths.map((month) => {
        const monthIndex = months.indexOf(month)
        const cutoffDate = new Date(year, monthIndex + 1, 0, 23, 59, 59) // End of the month
        
        // Count all users created up to this date for this organization
        const cumulativeCount = users?.filter(user => {
          const userDate = new Date(user.created_at)
          return userDate <= cutoffDate
        }).length || 0
        
        return cumulativeCount
      })
    }

    const thisYearData = calculateCumulativeData(currentYear)
    const lastYearData = calculateCumulativeData(lastYear)

    // Get current total users (all time)
    const totalUsers = users?.length || 0

    // Update series names to be more descriptive
    const chartData = {
      categories: chartMonths,
      series: [
        {
          name: `This Year (${currentYear})`,
          data: thisYearData
        },
        {
          name: `Last Year (${lastYear})`, 
          data: lastYearData
        }
      ],
      // Add metadata for current totals
      metadata: {
        totalUsers,
        currentMonthUsers: thisYearData[currentMonth >= 5 ? currentMonth - 5 : 0], // Adjust for June start
        organizationId
      }
    }

    return NextResponse.json({ chartData })
  } catch (error) {
    console.error('Users chart error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 