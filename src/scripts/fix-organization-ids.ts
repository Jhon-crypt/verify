import { supabaseAdmin } from '@/lib/supabase'

// Script to fix organization IDs in the database
// Run this to update configurations from hardcoded org ID to actual user org ID

const HARDCODED_ORG_ID = '00000000-0000-0000-0000-000000000001'
const ACTUAL_ORG_ID = '97759475-4168-4239-85ee-7e178ea373ea' // From JWT debugging

async function fixOrganizationIds() {
  console.log('Starting organization ID fix...')
  
  try {
    // Update verification_configurations
    const { data: configurations, error: configError } = await supabaseAdmin
      .from('verification_configurations')
      .select('id, name, organization_id')
      .eq('organization_id', HARDCODED_ORG_ID)

    if (configError) {
      throw new Error(`Error fetching configurations: ${configError.message}`)
    }

    console.log(`Found ${configurations?.length || 0} configurations with hardcoded org ID`)

    if (configurations && configurations.length > 0) {
      const { error: updateError } = await supabaseAdmin
        .from('verification_configurations')
        .update({ organization_id: ACTUAL_ORG_ID })
        .eq('organization_id', HARDCODED_ORG_ID)

      if (updateError) {
        throw new Error(`Error updating configurations: ${updateError.message}`)
      }

      console.log(`✅ Updated ${configurations.length} configurations`)
    }

    // Update verification_sessions
    const { data: sessions, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, organization_id')
      .eq('organization_id', HARDCODED_ORG_ID)

    if (sessionError) {
      throw new Error(`Error fetching sessions: ${sessionError.message}`)
    }

    console.log(`Found ${sessions?.length || 0} sessions with hardcoded org ID`)

    if (sessions && sessions.length > 0) {
      const { error: updateSessionError } = await supabaseAdmin
        .from('verification_sessions')
        .update({ organization_id: ACTUAL_ORG_ID })
        .eq('organization_id', HARDCODED_ORG_ID)

      if (updateSessionError) {
        throw new Error(`Error updating sessions: ${updateSessionError.message}`)
      }

      console.log(`✅ Updated ${sessions.length} sessions`)
    }

    // Update api_keys
    const { data: apiKeys, error: apiKeyError } = await supabaseAdmin
      .from('api_keys')
      .select('id, organization_id')
      .eq('organization_id', HARDCODED_ORG_ID)

    if (apiKeyError) {
      throw new Error(`Error fetching API keys: ${apiKeyError.message}`)
    }

    console.log(`Found ${apiKeys?.length || 0} API keys with hardcoded org ID`)

    if (apiKeys && apiKeys.length > 0) {
      const { error: updateApiKeyError } = await supabaseAdmin
        .from('api_keys')
        .update({ organization_id: ACTUAL_ORG_ID })
        .eq('organization_id', HARDCODED_ORG_ID)

      if (updateApiKeyError) {
        throw new Error(`Error updating API keys: ${updateApiKeyError.message}`)
      }

      console.log(`✅ Updated ${apiKeys.length} API keys`)
    }

    console.log('🎉 Organization ID fix completed successfully!')

  } catch (error) {
    console.error('❌ Error fixing organization IDs:', error)
    throw error
  }
}

// Export for use in API route
export { fixOrganizationIds }

// Allow running directly
if (require.main === module) {
  fixOrganizationIds().catch(console.error)
} 