export async function uploadDocument(
  file: File,
  documentType: 'nin' | 'passport' | 'driversLicense' | 'utilityBills',
  sessionId: string,
  email: string
) {
  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/pjpeg'];
  if (!file.type || !allowedTypes.includes(file.type.toLowerCase())) {
    throw new Error(`File type must be one of: ${allowedTypes.join(', ')}`);
  }

  // Get organization ID from local storage
  const organizationId = localStorage.getItem('organizationId');
  if (!organizationId) {
    throw new Error('Organization ID not found. Please refresh the page and try again.');
  }

  // Create FormData
  const formData = new FormData();
  // Append the file directly without converting to Blob
  formData.append('file', file);
  formData.append('documentType', documentType);
  formData.append('email', email);
  formData.append('organizationId', organizationId);
  formData.append('sessionId', sessionId);

  try {
    // Use different endpoints based on document type
    let uploadResponse;
    if (documentType === 'utilityBills') {
      // Utility bills use the general documents upload endpoint
      uploadResponse = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });
    } else {
      // Government documents use the original documents upload endpoint
      uploadResponse = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });
    }

    if (!uploadResponse.ok) {
      let errorMessage = 'Failed to upload the document';
      try {
        const errorData = await uploadResponse.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // If JSON parsing fails, use status text
        errorMessage = `Upload failed: ${uploadResponse.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const result = await uploadResponse.json();
    if (!result.success) {
      throw new Error(result.message || result.error || 'Upload failed');
    }

    return result;
  } catch (error) {
    console.error('Document upload error:', error);
    throw error instanceof Error ? error : new Error('Failed to upload document');
  }
}

export async function analyzeDocument(
  imageData: string,
  documentType: 'nin' | 'passport'
) {
  try {
    const analysisResponse = await fetch('/api/documents/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageData,
        documentType
      }),
    });

    if (!analysisResponse.ok) {
      let errorMessage = 'Analysis failed';
      try {
        const errorData = await analysisResponse.json();
        errorMessage = errorData.message || errorData.error || `Analysis failed with status ${analysisResponse.status}`;
      } catch {
        errorMessage = `Analysis failed: ${analysisResponse.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const analysisResult = await analysisResponse.json();
    if (!analysisResult.success) {
      throw new Error(analysisResult.message || analysisResult.error || 'Analysis failed');
    }

    return analysisResult.extracted_data;
  } catch (error) {
    console.error('Analysis failed:', error);
    throw error instanceof Error ? error : new Error('Document analysis failed');
  }
} 