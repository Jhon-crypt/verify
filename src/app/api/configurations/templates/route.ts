import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// GET - Fetch configuration templates
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') || ''
    const industry = searchParams.get('industry') || ''

    let query = supabaseAdmin
      .from('configuration_templates')
      .select(`
        id,
        name,
        description,
        category,
        industry,
        template_config,
        usage_count,
        rating,
        version,
        is_public,
        created_at,
        updated_at
      `)
      .eq('is_active', true)
      .order('usage_count', { ascending: false })

    // Apply category filter
    if (category) {
      query = query.eq('category', category)
    }

    // Apply industry filter
    if (industry) {
      query = query.eq('industry', industry)
    }

    // Get public templates and organization-specific templates
    // For now, just get public templates
    query = query.eq('is_public', true)

    const { data: templates, error } = await query

    if (error) {
      console.error('Error fetching templates:', error)
      return NextResponse.json({ error: 'Failed to fetch templates' }, { status: 500 })
    }

    // Transform templates to include parsed config
    const transformedTemplates = templates?.map(template => ({
      ...template,
      template_config: typeof template.template_config === 'string' 
        ? JSON.parse(template.template_config)
        : template.template_config
    })) || []

    return NextResponse.json({ templates: transformedTemplates })
  } catch (error) {
    console.error('Templates API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create a new template
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      description,
      category,
      industry,
      template_config,
      is_public = false,
      organization_id
    } = body

    // Validate required fields
    if (!name || !template_config) {
      return NextResponse.json({ 
        error: 'Name and template configuration are required' 
      }, { status: 400 })
    }

    const { data: template, error } = await supabaseAdmin
      .from('configuration_templates')
      .insert({
        name,
        description,
        category,
        industry,
        template_config: JSON.stringify(template_config),
        is_public,
        organization_id: organization_id || null,
        usage_count: 0,
        version: '1.0',
        is_latest: true,
        is_active: true
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating template:', error)
      return NextResponse.json({ 
        error: 'Failed to create template' 
      }, { status: 500 })
    }

    return NextResponse.json({ 
      message: 'Template created successfully',
      template 
    }, { status: 201 })
  } catch (error) {
    console.error('Create template error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 