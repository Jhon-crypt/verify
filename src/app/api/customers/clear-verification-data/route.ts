import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { customerId, dataTypes } = await request.json();
    
    if (!customerId) {
      return NextResponse.json(
        { success: false, error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    console.log('🧹 Starting verification data cleanup for customer:', customerId);
    console.log('📋 Data types to clear:', dataTypes);

    const results: Record<string, { success: boolean; deleted?: number; error?: string }> = {};

    // Clear customer avatar_url first
    const { error: avatarError } = await supabaseAdmin
      .from('customers')
      .update({ 
        avatar_url: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', customerId);

    if (avatarError) {
      console.warn('❌ Failed to clear avatar:', avatarError);
    } else {
      console.log('✅ Cleared customer avatar');
    }

    // Clear documents if requested
    if (dataTypes.includes('documents')) {
      // First check what exists before deletion
      const { data: existingDocs } = await supabaseAdmin
        .from('customer_documents')
        .select('id, document_type, created_at')
        .eq('customer_id', customerId);
        
      console.log('📄 Found existing documents to clear:', existingDocs?.length || 0);

      const { error: deleteDocsError, count: docsDeleted } = await supabaseAdmin
        .from('customer_documents')
        .delete({ count: 'exact' })
        .eq('customer_id', customerId);

      if (deleteDocsError) {
        console.warn('❌ Failed to delete documents:', deleteDocsError);
        results.documents = { success: false, error: deleteDocsError.message };
      } else {
        console.log('✅ Cleared documents:', docsDeleted, 'deleted');
        results.documents = { success: true, deleted: docsDeleted || 0 };
      }
    }

    // Clear liveness checks if requested
    if (dataTypes.includes('liveness_checks')) {
      // First check what exists before deletion
      const { data: existingLiveness } = await supabaseAdmin
        .from('liveness_checks')
        .select('id, check_type, created_at')
        .eq('customer_id', customerId);
        
      console.log('📸 Found existing liveness checks to clear:', existingLiveness?.length || 0);

      const { error: deleteLivenessError, count: livenessDeleted } = await supabaseAdmin
        .from('liveness_checks')
        .delete({ count: 'exact' })
        .eq('customer_id', customerId);

      if (deleteLivenessError) {
        console.warn('❌ Failed to delete liveness checks:', deleteLivenessError);
        results.liveness_checks = { success: false, error: deleteLivenessError.message };
      } else {
        console.log('✅ Cleared liveness checks:', livenessDeleted, 'deleted');
        results.liveness_checks = { success: true, deleted: livenessDeleted || 0 };
      }
    }

    console.log('🎯 Cleanup completed for customer:', customerId);

    return NextResponse.json({
      success: true,
      message: 'Verification data cleanup completed',
      results
    });

  } catch (error) {
    console.error('❌ Cleanup API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to clear verification data',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 