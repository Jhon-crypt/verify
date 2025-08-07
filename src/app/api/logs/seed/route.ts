import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/logs/seed - Create test log data
export async function GET() {
  try {
    // Get a test organization ID (using the first organization)
    const { data: orgs } = await supabaseAdmin
      .from('organizations')
      .select('id')
      .limit(1);
    
    if (!orgs || orgs.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No organizations found. Please create an organization first.'
      });
    }

    const orgId = orgs[0].id;
    
    // Create some test log entries
    const results = [];

    // Activity log
    try {
      const { data, error } = await supabaseAdmin
        .from('activity_logs')
        .insert({
          organization_id: orgId,
          actor_type: 'system',
          actor_name: 'Test System',
          action: 'test_action',
          resource_type: 'test_resource',
          event_type: 'test_event',
          event_category: 'testing',
          severity: 'info',
          title: 'Test Activity Log',
          description: 'This is a test activity log entry created by the seed endpoint',
          status: 'completed'
        })
        .select();
      
      results.push({
        table: 'activity_logs',
        success: !error,
        error: error?.message,
        data: data?.[0]?.id
      });
    } catch (e) {
      results.push({
        table: 'activity_logs',
        success: false,
        error: e instanceof Error ? e.message : 'Unknown error'
      });
    }

    // System log
    try {
      const { data, error } = await supabaseAdmin
        .from('system_logs')
        .insert({
          level: 'INFO',
          logger_name: 'test.logger',
          message: 'Test system log message',
          timestamp: new Date().toISOString()
        })
        .select();
      
      results.push({
        table: 'system_logs',
        success: !error,
        error: error?.message,
        data: data?.[0]?.id
      });
    } catch (e) {
      results.push({
        table: 'system_logs',
        success: false,
        error: e instanceof Error ? e.message : 'Unknown error'
      });
    }

    // Security event
    try {
      const { data, error } = await supabaseAdmin
        .from('security_events')
        .insert({
          organization_id: orgId,
          event_type: 'test_security_event',
          event_subtype: 'test',
          severity: 'low',
          actor_identifier: 'test@example.com',
          ip_address: '127.0.0.1',
          description: 'Test security event from seed endpoint'
        })
        .select();
      
      results.push({
        table: 'security_events',
        success: !error,
        error: error?.message,
        data: data?.[0]?.id
      });
    } catch (e) {
      results.push({
        table: 'security_events',
        success: false,
        error: e instanceof Error ? e.message : 'Unknown error'
      });
    }

    // Error log
    try {
      const { data, error } = await supabaseAdmin
        .from('error_logs')
        .insert({
          organization_id: orgId,
          error_type: 'test_error',
          error_code: 'TEST_001',
          error_message: 'Test error message from seed endpoint',
          component: 'test_component',
          operation: 'test_operation'
        })
        .select();
      
      results.push({
        table: 'error_logs',
        success: !error,
        error: error?.message,
        data: data?.[0]?.id
      });
    } catch (e) {
      results.push({
        table: 'error_logs',
        success: false,
        error: e instanceof Error ? e.message : 'Unknown error'
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Test log data seeded',
      organizationId: orgId,
      results,
      successCount: results.filter(r => r.success).length,
      totalCount: results.length
    });

  } catch (error) {
    console.error('Error in logs seed API:', error);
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