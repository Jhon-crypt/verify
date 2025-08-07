'use client';

import React, { useState, useRef } from 'react';
import { Box, Paper, Typography, CircularProgress } from '@mui/material';
import { uploadDocument } from '@/utils/upload';

interface UploadResult {
  success: boolean;
  document: {
    id: string;
    file_url: string;
    document_type: string;
    status: string;
  };
}

interface FileUploadProps {
  onUploadSuccess: (result: UploadResult) => void;
  onUploadError: (error: string) => void;
  onFileSelected: (file: File) => void;
  documentType: 'nin' | 'passport' | 'driversLicense' | 'utilityBills';
  sessionId: string;
  email: string;
  isPreview?: boolean;
}

export function FileUpload({
  onUploadSuccess,
  onUploadError,
  onFileSelected,
  documentType,
  sessionId,
  email,
  isPreview = false
}: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (selectedFile: File) => {
    try {
      setFile(selectedFile);
      onFileSelected(selectedFile);
      setError(null);
      setUploading(true);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);

      // Upload file
      const result = await uploadDocument(selectedFile, documentType, sessionId, email);
      onUploadSuccess(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload document';
      setError(errorMessage);
      onUploadError(errorMessage);
      // Reset file state on error
      setFile(null);
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;
    await handleUpload(selectedFile);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const droppedFile = event.dataTransfer.files?.[0];
    if (!droppedFile) return;
    await handleUpload(droppedFile);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleRetry = () => {
    setError(null);
    setFile(null);
    setPreview(null);
    fileInputRef.current?.click();
  };

  return (
    <Box>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/pjpeg,image/webp,image/bmp,image/tiff,image/tif,image/gif,image/heic,image/heif"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {!file ? (
        <Paper 
          variant="outlined" 
          sx={{ 
            height: 300, 
            display: 'flex', 
            flexDirection: 'column',
            alignItems: 'center', 
            justifyContent: 'center',
            bgcolor: 'background.paper',
            borderColor: error ? 'error.main' : 'divider',
            borderStyle: 'dashed',
            borderWidth: '2px',
            borderRadius: 2,
            cursor: isPreview ? 'default' : 'pointer',
            transition: 'all 0.2s ease',
            '&:hover': !isPreview ? {
              borderColor: error ? 'error.main' : '#6366F1',
              bgcolor: error ? 'error.light' : 'rgba(99, 102, 241, 0.04)'
            } : {}
          }}
          onClick={() => !isPreview && fileInputRef.current?.click()}
          onDrop={!isPreview ? handleDrop : undefined}
          onDragOver={!isPreview ? handleDragOver : undefined}
        >
          {uploading ? (
            <Box sx={{ textAlign: 'center' }}>
              <CircularProgress size={40} sx={{ mb: 2 }} />
              <Typography>Uploading document...</Typography>
            </Box>
          ) : (
            <>
              <Typography variant="subtitle1" color={error ? 'error' : 'text.secondary'} sx={{ mb: 1 }}>
                {error ? 'Upload failed - Click to try again' : 'Click to upload or drag and drop'}
              </Typography>
              <Typography variant="body2" color={error ? 'error' : 'text.secondary'}>
                {error || 'Supported formats: JPG, PNG'}
              </Typography>
            </>
          )}
        </Paper>
      ) : (
        <Box sx={{ position: 'relative' }}>
          {preview && (
            <Box
              component="img"
              src={preview}
              alt={`${documentType} preview`}
              sx={{
                width: '100%',
                height: 300,
                objectFit: 'contain',
                borderRadius: 2,
                bgcolor: 'background.paper'
              }}
            />
          )}
          {!isPreview && (
            <Box
              onClick={handleRetry}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'error.main',
                color: 'white',
                borderRadius: '50%',
                cursor: 'pointer',
                '&:hover': {
                  bgcolor: 'error.dark'
                }
              }}
            >
              ×
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
} 