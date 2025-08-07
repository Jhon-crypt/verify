import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: customerId } = await params;

    // Get all liveness checks for this customer with result field containing images
    const { data: livenessChecks, error: livenessError } = await supabaseAdmin
      .from('liveness_checks')
      .select('id, result, check_type, detection_method, created_at')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (livenessError) {
      console.error('Error fetching liveness checks:', livenessError);
      return NextResponse.json(
        {
          success: false,
          error: 'Liveness checks not found',
          message: 'No liveness checks found for this customer'
        },
        { status: 404 }
      );
    }

    if (!livenessChecks || livenessChecks.length === 0) {
      return NextResponse.json({
        success: true,
        files: []
      });
    }

    console.log('Found liveness checks:', livenessChecks.length);

    // Extract images from result field of each liveness check
    const files: Array<{ file_type: string; file_path: string }> = [];
    
    livenessChecks.forEach(check => {
      console.log('Processing liveness check:', check.id, 'result:', check.result);
      
      if (check.result?.images) {
        const images = check.result.images;
        
        // Map image types to file types for consistency with frontend expectations
        if (images.center) {
          files.push({
            file_type: 'center_pose',
            file_path: images.center
          });
        }
        if (images.left) {
          files.push({
            file_type: 'left_pose', 
            file_path: images.left
          });
        }
        if (images.right) {
          files.push({
            file_type: 'right_pose',
            file_path: images.right
          });
        }
        if (images.static || images.static_face) {
          files.push({
            file_type: 'selfie',
            file_path: images.static || images.static_face
          });
        }
        if (images.front) {
          files.push({
            file_type: 'center_pose',
            file_path: images.front
          });
        }
      }
    });

    // Deduplicate files by type, keeping the latest one for each type
    const uniqueFiles = files.reduce((acc, file) => {
      const existingIndex = acc.findIndex(f => f.file_type === file.file_type);
      if (existingIndex === -1) {
        acc.push(file);
      } else {
        // Replace with newer file
        acc[existingIndex] = file;
      }
      return acc;
    }, [] as typeof files);

    console.log('Final unique files being returned:', JSON.stringify(uniqueFiles, null, 2));

    return NextResponse.json({
      success: true,
      files: uniqueFiles
    });

  } catch (error) {
    console.error('Error in liveness files API:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        message: 'An error occurred while fetching liveness check files'
      },
      { status: 500 }
    );
  }
} 