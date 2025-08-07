import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/logs/test - Test endpoint to check database tables and data
export async function GET() {
  try {
    const results = [];
    
    // Check each log table for data
    const tables = [
      'activity_logs',
      'system_logs', 
      'security_events',
      'performance_logs',
      'error_logs',
      'webhook_logs'
    ];

    for (const table of tables) {
      try {
        // Get count of records in each table
        const { count, error } = await supabaseAdmin
          .from(table)
          .select('*', { count: 'exact', head: true });
        
        if (error) {
          results.push({
            table,
            status: 'error',
            error: error.message,
            count: 0
          });
        } else {
          results.push({
            table,
            status: 'success',
            count: count || 0
          });
        }
      } catch (e) {
        results.push({
          table,
          status: 'error',
          error: e instanceof Error ? e.message : 'Unknown error',
          count: 0
        });
      }
    }

    // Also test a simple query on activity_logs
    let sampleData = null;
    try {
      const { data, error } = await supabaseAdmin
        .from('activity_logs')
        .select('*')
        .limit(1);
      
      if (!error && data && data.length > 0) {
        sampleData = data[0];
      }
    } catch {
      // Ignore error for sample data
    }

    return NextResponse.json({
      success: true,
      tableStatus: results,
      totalRecords: results.reduce((sum, r) => sum + r.count, 0),
      sampleData,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in logs test API:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 