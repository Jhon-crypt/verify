import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getUserFromRequest } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
  try {
    // Get user and organization from authentication
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;
    const eventCategory = searchParams.get('category') || '';
    const resourceType = searchParams.get('resource_type') || '';
    const severity = searchParams.get('severity') || '';
    const search = searchParams.get('search') || '';

    // Build the query for activity_logs table
    let query = supabaseAdmin
      .from('activity_logs')
      .select('*')
      .eq('organization_id', user.organizationId);

    // Apply filters - simplified for customer_verification
    if (resourceType === 'customer_verification') {
      // For customer verification, only filter by resource_type and organization_id
      query = query.eq('resource_type', resourceType);
    } else {
      // Apply all filters for other resource types
      if (eventCategory) {
        query = query.eq('event_category', eventCategory);
      }

      if (resourceType) {
        query = query.eq('resource_type', resourceType);
      }

      if (severity) {
        query = query.eq('severity', severity);
      }

      if (search) {
        query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%,action.ilike.%${search}%`);
      }
    }

    // Execute query with pagination
    const { data: logs, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching activity logs:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch activity logs' },
        { status: 500 }
      );
    }

    // Get total count for pagination with same filtering
    let countQuery = supabaseAdmin
      .from('activity_logs')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', user.organizationId);

    // Apply same filters as main query
    if (resourceType === 'customer_verification') {
      countQuery = countQuery.eq('resource_type', resourceType);
    } else {
      if (eventCategory) {
        countQuery = countQuery.eq('event_category', eventCategory);
      }
      if (resourceType) {
        countQuery = countQuery.eq('resource_type', resourceType);
      }
      if (severity) {
        countQuery = countQuery.eq('severity', severity);
      }
      if (search) {
        countQuery = countQuery.or(`title.ilike.%${search}%,description.ilike.%${search}%,action.ilike.%${search}%`);
      }
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      console.error('Error getting count:', countError);
    }

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      success: true,
      logs: logs || [],
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Activity logs GET API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get user and organization from authentication
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { 
      action, 
      user_email, 
      customer_id, 
      session_id, 
      message, 
      details, 
      page, 
      element, 
      metadata 
    } = await request.json();

    // Get client IP and user agent
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip');
    const userAgent = request.headers.get('user-agent');

    // Map the old format to the new activity_logs schema
    const activityData = {
      organization_id: user.organizationId,
      user_id: user.userId,
      actor_type: 'user',
      actor_name: user_email || user.email,
      action: action || 'unknown',
      resource_type: page === 'customers' ? 'customer' : 
                    page === 'sessions' ? 'verification_session' :
                    page === 'configurations' ? 'verification_configuration' :
                    page === 'api-keys' ? 'api_key' :
                    page === 'billing' ? 'billing' :
                    page === 'logs' ? 'activity_log' :
                    page === 'verify' ? 'customer_verification' :
                    'system',
      resource_id: customer_id || session_id || null,
      resource_name: null, // Can be filled in from context if needed
      event_type: action === 'page_viewed' ? 'page_access' :
                  action === 'button_clicked' ? 'user_interaction' :
                  action === 'search_performed' ? 'search_query' :
                  action === 'form_submitted' ? 'form_submission' :
                  action === 'data_exported' ? 'data_export' :
                  action.includes('customer') ? 'customer_management' :
                  action.includes('session') ? 'verification_activity' :
                  action.includes('configuration') ? 'configuration_management' :
                  action.includes('api_key') ? 'api_key_management' :
                  'user_activity',
      event_category: page === 'customers' ? 'customer_management' :
                     page === 'sessions' ? 'verification' :
                     page === 'configurations' ? 'configuration' :
                     page === 'api-keys' ? 'api_management' :
                     page === 'billing' ? 'billing' :
                     page === 'logs' ? 'audit' :
                     'general',
      severity: 'info',
      title: message || `${action} performed`,
      description: details || `User performed ${action} on ${page} page`,
      context: {
        page,
        element,
        customer_id,
        session_id,
        user_email,
        ...metadata
      },
      metadata: metadata ? JSON.stringify(metadata) : null,
      ip_address: ip,
      user_agent: userAgent,
      status: 'completed'
    };

    // Create activity log entry
    const { data, error } = await supabaseAdmin
      .from('activity_logs')
      .insert(activityData)
      .select()
      .single();

    if (error) {
      console.error('Error creating activity log:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to create activity log' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      log: data 
    });

  } catch (error) {
    console.error('Activity log API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 