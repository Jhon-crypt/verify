'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Box, Stepper, Step as MuiStep, StepLabel, styled, keyframes, Typography, Stack, Button, CircularProgress } from '@mui/material';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FaceIcon from '@mui/icons-material/Face';
import TurnRightIcon from '@mui/icons-material/TurnRight';
import TurnLeftIcon from '@mui/icons-material/TurnLeft';
import RefreshIcon from '@mui/icons-material/Refresh';

// Declare global face-api for TypeScript
declare global {
  interface Window {
    faceapi: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  }
}

// Define keyframes for the scanning animation
const scanAnimation = keyframes`
  0% {
    stroke-dashoffset: 0;
  }
  100% {
    stroke-dashoffset: -360;
  }
`;

// Define keyframes for the capture flash effect
const captureFlashAnimation = keyframes`
  0% {
    opacity: 0;
  }
  50% {
    opacity: 0.8;
  }
  100% {
    opacity: 0;
  }
`;

// Styled components
const CircleContainer = styled(Box)({
  position: 'relative',
  width: '300px',
  height: '300px',
  margin: '0 auto',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

const ImageContainer = styled(Box)({
  width: '250px',
  height: '250px',
  borderRadius: '50%',
  overflow: 'hidden',
  backgroundColor: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
  border: '4px solid #667eea',
  '& img': {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
});

const ScannerRing = styled('svg')({
  position: 'absolute',
  top: '0',
  left: '0',
  width: '100%',
  height: '100%',
  transform: 'rotate(-90deg)',
  '& circle': {
    fill: 'none',
    stroke: '#667eea',
    strokeWidth: '2',
    strokeDasharray: '10, 5',
    animation: `${scanAnimation} 3s linear infinite`,
  },
});

const StepperContainer = styled(Box)({
  marginTop: '32px',
  width: '100%',
  maxWidth: '600px',
  margin: '0 auto',
});

const CaptureFlash = styled(Box)({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'white',
  borderRadius: '50%',
  opacity: 0,
  pointerEvents: 'none',
  zIndex: 10,
});

interface StepIconProps {
  completed?: boolean;
  active?: boolean;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

// Custom StepIcon component
const CustomStepIcon = ({ completed, active, icon }: StepIconProps) => {
  return (
    <StepIcon completed={completed} active={active}>
      {completed ? <CheckCircleIcon sx={{ color: 'white' }} /> : icon}
    </StepIcon>
  );
};

// Step icons
const StepIcon = styled(Box)<StepIconProps>(({ completed, active }) => ({
  width: 40,
  height: 40,
  borderRadius: '50%',
  backgroundColor: completed ? '#4CAF50' : active ? '#667eea' : '#e0e0e0',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
}));

interface LivenessCheckProps {
  onComplete?: (images: Record<Step, string>) => void;
}

type Step = 'center' | 'right' | 'left';

const steps = [
  { label: 'Look Straight', icon: <FaceIcon />, key: 'center' as const },
  { label: 'Turn Right', icon: <TurnRightIcon />, key: 'right' as const },
  { label: 'Turn Left', icon: <TurnLeftIcon />, key: 'left' as const },
] as const;

const getStepIndex = (step: Step): number => steps.findIndex(s => s.key === step) || 0;

// Get verification ID from URL
const getVerificationId = () => {
  if (typeof window === 'undefined') return null;
  const pathParts = window.location.pathname.split('/');
  const verifyIndex = pathParts.indexOf('verify');
  return verifyIndex !== -1 ? pathParts[verifyIndex + 1] : null;
};

// Get storage key with verification ID prefix
const getStorageKey = (suffix: string) => {
  const verificationId = getVerificationId();
  return verificationId ? `verification_${verificationId}_${suffix}` : null;
};

export const LivenessCheck: React.FC<LivenessCheckProps> = ({ onComplete = () => {} }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [currentStep, setCurrentStep] = useState<Step>('center');
  const [completedSteps, setCompletedSteps] = useState<Set<Step>>(new Set());
  const [stepImages, setStepImages] = useState<Record<Step, string>>({
    center: '',
    left: '',
    right: ''
  });
  const stepImagesRef = useRef<Record<Step, string>>({
    center: '',
    left: '',
    right: ''
  });
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [poseDetected, setPoseDetected] = useState<string>('');
  const [autoCaptureCooldown, setAutoCaptureCooldown] = useState(false);

  const stopCurrentStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
  };

  // Load face-api.js models
  const loadFaceApiModels = useCallback(async () => {
    try {
      if (typeof window !== 'undefined' && !window.faceapi) {
        // Dynamically import face-api.js
        const faceapi = await import('face-api.js');
        window.faceapi = faceapi;
      }

      const MODEL_URL = '/models';
      await Promise.all([
        window.faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        window.faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      ]);
      
      setIsModelLoaded(true);
    } catch (err) {
      console.error('Error loading face detection models:', err);
      setError('Failed to load face detection models');
    }
  }, []);

  // Detect face pose from landmarks
  const detectFacePose = useCallback((landmarks: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!landmarks || !landmarks.positions) return 'unknown';

    // Get key facial landmarks
    const nose = landmarks.positions[30]; // Nose tip
    const leftEye = landmarks.positions[36]; // Left eye corner  
    const rightEye = landmarks.positions[45]; // Right eye corner

    if (!nose || !leftEye || !rightEye) {
      return 'unknown';
    }

    // Calculate face orientation based on relative positions
    const eyeCenter = {
      x: (leftEye.x + rightEye.x) / 2,
      y: (leftEye.y + rightEye.y) / 2
    };

    const noseToEyeDistance = Math.abs(nose.x - eyeCenter.x);
    const faceWidth = Math.abs(rightEye.x - leftEye.x);
    const threshold = faceWidth * 0.15; // 15% of face width

    // Determine pose based on nose position relative to eyes
    if (noseToEyeDistance < threshold) {
      return 'center'; // Looking straight
    } else if (nose.x < eyeCenter.x - threshold) {
      return 'right'; // Head turned right (nose moved left in mirrored feed)
    } else if (nose.x > eyeCenter.x + threshold) {
      return 'left'; // Head turned left (nose moved right in mirrored feed)  
    }

    return 'unknown';
  }, []);

  // Perform face detection and pose estimation
  const performFaceDetection = useCallback(async () => {
    if (!videoRef.current || !isModelLoaded || !hasCamera || autoCaptureCooldown) return;

    try {
      const detections = await window.faceapi
        .detectAllFaces(videoRef.current, new window.faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();

      if (detections && detections.length > 0) {
        const detection = detections[0];
        const pose = detectFacePose(detection.landmarks);
        setPoseDetected(pose);

        // Auto-capture if the detected pose matches the current step
        if (pose === currentStep && !isCapturing && !completedSteps.has(currentStep)) {
          setAutoCaptureCooldown(true);
          await captureAndUploadImage();
          
          // Reset cooldown after 2 seconds
          setTimeout(() => {
            setAutoCaptureCooldown(false);
          }, 2000);
        }
      } else {
        setPoseDetected('no-face');
      }
    } catch (err) {
      console.error('Face detection error:', err);
    }
  }, [videoRef, isModelLoaded, hasCamera, autoCaptureCooldown, currentStep, isCapturing, completedSteps, detectFacePose]);

  const initCamera = async () => {
    // Stop any existing stream first
    stopCurrentStream();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setHasCamera(true);
        setError(null);
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera. Please ensure camera permissions are granted and try again.');
      setHasCamera(false);
    }
  };

  useEffect(() => {
    initCamera();
    loadFaceApiModels();
    return () => {
      stopCurrentStream();
    };
  }, [loadFaceApiModels]);

  // Start face detection when camera and models are ready
  useEffect(() => {
    if (hasCamera && isModelLoaded && !isRedirecting) {
      detectionIntervalRef.current = setInterval(performFaceDetection, 500);
    } else {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
    }

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
    };
  }, [hasCamera, isModelLoaded, isRedirecting, performFaceDetection]);

  const handleRetry = async () => {
    // Reset states
    setError(null);
    setIsCapturing(false);
    setIsRedirecting(false);

    // Reinitialize camera
    await initCamera();
  };

  const captureAndUploadImage = async () => {
    if (!videoRef.current || !hasCamera) return;
    
    setIsCapturing(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Failed to create canvas context');
      }

      // Flip horizontally if using front camera
      ctx.scale(-1, 1);
      ctx.drawImage(videoRef.current, -canvas.width, 0, canvas.width, canvas.height);

      // Convert to blob
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Failed to create blob'));
          },
          'image/jpeg',
          0.8
        );
      });

      // Create file name with timestamp and pose
      const fileName = `liveness_${currentStep}_${Date.now()}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

        // Get verification data from localStorage
      const verificationId = getVerificationId();
      if (!verificationId) {
        throw new Error('Verification ID not found');
      }

      const sessionIdKey = `verification_${verificationId}_sessionId`;
      const verificationDataKey = `verification_${verificationId}_data`;
      const sessionId = localStorage.getItem(sessionIdKey);
      const verificationDataStr = localStorage.getItem(verificationDataKey);
      const organizationId = localStorage.getItem('organizationId');

      if (!sessionId || !verificationDataStr || !organizationId) {
          throw new Error('Missing session information');
        }

      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('poseType', currentStep);
      formData.append('sessionId', sessionId);
      formData.append('organizationId', organizationId);

      // Upload to liveness-checks bucket
      const response = await fetch('/api/liveness/upload', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to upload image');
      }

      const { url } = await response.json();

      // Update step images with the stored URL
      const newStepImages = {
        ...stepImages,
        [currentStep]: url
      };
      setStepImages(newStepImages);
      
      // Also update the ref for reliable access
      stepImagesRef.current = {
        ...stepImagesRef.current,
        [currentStep]: url
      };

      // Save completed step
      const newCompletedSteps = new Set(completedSteps);
      newCompletedSteps.add(currentStep);
      setCompletedSteps(newCompletedSteps);

      // Save to localStorage
      const completedStepsKey = getStorageKey('completedSteps');
      if (completedStepsKey) {
        localStorage.setItem(completedStepsKey, Array.from(newCompletedSteps).join(','));
      }

      // Check if all steps are completed
      const steps = [
        { key: 'center' as Step, label: 'Look Straight' },
        { key: 'right' as Step, label: 'Turn Right' },
        { key: 'left' as Step, label: 'Turn Left' }
      ];
      const currentIndex = steps.findIndex(step => step.key === currentStep);

      if (currentIndex < steps.length - 1) {
        // Move to next step
        const nextStep = steps[currentIndex + 1].key;
        setCurrentStep(nextStep);
      } else {
        // This is the last step (Turn Left)
        // Wait a moment to show the green checkmark before proceeding
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Call onComplete with all images from ref (ensures all steps are included)
        await onComplete(stepImagesRef.current);
        
        // Finally redirect
        setIsRedirecting(true);
        redirectToStatus();
      }
    } catch (error) {
      console.error('Error capturing and uploading image:', error);
      setError(error instanceof Error ? error.message : 'Failed to capture and upload images');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleCapture = () => {
    if (!hasCamera) return;
    captureAndUploadImage();
  };

  // Function to redirect to status page
  const redirectToStatus = () => {
    if (getVerificationId()) {
      // Clear the current step from localStorage
      localStorage.removeItem(`verification_${getVerificationId()}_currentStep`);
      localStorage.removeItem(`verification_${getVerificationId()}_completedSteps`);
      
      // Redirect to the success page
      window.location.href = `/verify/${getVerificationId()}?step=complete`;
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ mb: 1, textAlign: 'center', fontWeight: 600 }}>
          {isRedirecting ? 'Processing Verification...' : 'Start Face Verification'}
        </Typography>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 500 }}>
          {isRedirecting ? 'Please wait while we process your verification...' :
           'Please follow the instructions to complete face verification'}
        </Typography>
      </Box>

      {isRedirecting ? (
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
        }}>
          <CircularProgress size={60} sx={{ color: '#667eea', mb: 3 }} />
          <Typography variant="h6" sx={{ mb: 2, color: '#667eea' }}>
            Processing Your Verification
          </Typography>
          <Typography variant="body1" color="text.secondary" align="center">
            Please wait while we verify your photos.<br />
            You will be redirected automatically.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center',
          p: 4,
          minHeight: '80vh',
          justifyContent: 'center',
        }}>
          <CircleContainer>
            <ImageContainer>
              {error ? (
                <Box sx={{ 
                  width: '100%', 
                  height: '100%', 
                  display: 'flex', 
                  flexDirection: 'column',
                  alignItems: 'center', 
                  justifyContent: 'center',
                  bgcolor: 'grey.100',
                  p: 2,
                  textAlign: 'center'
                }}>
                  <CameraAltIcon sx={{ fontSize: 40, color: 'error.main', mb: 1 }} />
                  <Typography variant="caption" color="error" sx={{ mb: 2 }}>
                    {error}
                  </Typography>
                  <Button
                    variant="contained"
                    onClick={handleRetry}
                    sx={{
                      bgcolor: '#667eea',
                      '&:hover': { bgcolor: '#5a71d4' },
                    }}
                  >
                    Retry Camera
                  </Button>
                </Box>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transform: 'scaleX(-1)' // Mirror the video
                  }}
                />
              )}
            </ImageContainer>
            <ScannerRing>
              <circle cx="150" cy="150" r="145" />
            </ScannerRing>
            <CaptureFlash
              sx={{
                animation: isCapturing ? `${captureFlashAnimation} 0.3s ease-out` : 'none'
              }}
            />
          </CircleContainer>

          <Box sx={{ 
            textAlign: 'center', 
            mt: 2, 
            mb: 4,
            color: 'text.secondary',
          }}>
            <Typography variant="body1" sx={{ mb: 1 }}>
            {currentStep === 'center' && 'Please look straight at the camera'}
            {currentStep === 'right' && 'Please turn your head to the right'}
            {currentStep === 'left' && 'Please turn your head to the left'}
            </Typography>
            
            {isModelLoaded && (
              <Typography 
                variant="body2" 
                sx={{ 
                  color: poseDetected === currentStep ? 'success.main' : 
                         poseDetected === 'no-face' ? 'warning.main' : 'text.secondary',
                  fontWeight: poseDetected === currentStep ? 'bold' : 'normal'
                }}
              >
                                 {poseDetected === 'no-face' && '⚠️ No face detected'}
                 {poseDetected === 'center' && '✅ Looking straight'}
                 {poseDetected === 'right' && '✅ Head turned right'}
                 {poseDetected === 'left' && '✅ Head turned left'}
                 {poseDetected === 'unknown' && '🔄 Adjusting position...'}
                 {!poseDetected && '🤖 AI detection ready...'}
              </Typography>
            )}
          </Box>

          <StepperContainer>
            <Stepper activeStep={getStepIndex(currentStep)} alternativeLabel>
              {steps.map((step) => (
                <MuiStep key={step.key} completed={completedSteps.has(step.key)}>
                  <StepLabel
                    StepIconComponent={(props) => (
                      <CustomStepIcon
                        {...props}
                        completed={completedSteps.has(step.key)}
                        active={currentStep === step.key}
                        icon={step.icon}
                      />
                    )}
                  >
                    {step.label}
                  </StepLabel>
                </MuiStep>
              ))}
            </Stepper>
          </StepperContainer>

          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ mb: 2, color: 'success.main', fontWeight: 'bold' }}>
              🤖 AI Auto-Capture Enabled
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
              Photos will be captured automatically when you turn your head to the correct position
            </Typography>
            
            <Button
              variant="outlined"
              onClick={hasCamera && !isCapturing && !isRedirecting ? handleCapture : undefined}
              disabled={!hasCamera || isCapturing || isRedirecting}
              sx={{
                borderColor: '#667eea',
                color: '#667eea',
            '&:hover': {
                  borderColor: '#5a71d4',
                  bgcolor: 'rgba(102, 126, 234, 0.1)'
                }
              }}
            >
            {isCapturing ? 'Capturing...' : 
             isRedirecting ? 'Processing...' :
               'Manual Capture'}
            </Button>
          </Box>
        </Box>
      )}
    </Stack>
  );
};

export default LivenessCheck; 

interface StaticFaceMatchProps {
  onComplete?: (image: string) => void;
}

export const StaticFaceMatch: React.FC<StaticFaceMatchProps> = ({ onComplete = () => {} }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const stopCurrentStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const initCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setHasCamera(true);
        setError(null);
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera. Please ensure camera permissions are granted.');
      setHasCamera(false);
    }
  };

  useEffect(() => {
    initCamera();
    return () => {
      stopCurrentStream();
    };
  }, []);

  const captureAndUploadImage = async () => {
    if (!videoRef.current || !hasCamera) return;

    setIsCapturing(true);
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      setError('Failed to capture image');
      setIsCapturing(false);
      return;
    }

    // Flip horizontally if using front camera
    ctx.scale(-1, 1);
    ctx.drawImage(videoRef.current, -canvas.width, 0, canvas.width, canvas.height);

    // Convert to blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create blob'));
        },
        'image/jpeg',
        0.8
      );
    });

    // Get verification ID and session ID
    const pathParts = window.location.pathname.split('/');
    const verificationId = pathParts[pathParts.indexOf('verify') + 1];
    const sessionId = localStorage.getItem(`verification_${verificationId}_sessionId`);
    const organizationId = localStorage.getItem('organizationId');

    if (!sessionId || !organizationId) {
      setError('Session not found. Please try again.');
      return;
    }

    setIsUploading(true);
    try {
      // Create file name with timestamp
      const fileName = `static_face_${Date.now()}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('poseType', 'static');
      formData.append('sessionId', sessionId);
      formData.append('organizationId', organizationId);

      // Upload to liveness-checks bucket
      const response = await fetch('/api/liveness/upload', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to upload image');
      }

      const { url } = await response.json();
      const imageDataUrl = canvas.toDataURL('image/jpeg');
      setCapturedImage(imageDataUrl);
      onComplete(url);
    } catch (err) {
      console.error('Error uploading image:', err);
      setError('Failed to upload image. Please try again.');
      setCapturedImage(null);
    } finally {
      setIsUploading(false);
      setIsCapturing(false);
    }
  };

  const handleRetry = async () => {
    // Reset all states
    setCapturedImage(null);
    setError(null);
    setIsCapturing(false);
    setIsUploading(false);

    // Stop current stream if any
    stopCurrentStream();

    // Reinitialize camera
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setHasCamera(true);
      }
    } catch (err) {
      console.error('Error reinitializing camera:', err);
      setError('Unable to access camera. Please ensure camera permissions are granted and try again.');
      setHasCamera(false);
    }
  };

  return (
    <Stack spacing={3} alignItems="center">
      <CircleContainer>
        <ImageContainer>
          {capturedImage ? (
            <img src={capturedImage} alt="Captured face" style={{ transform: 'scaleX(-1)' }} />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{ transform: 'scaleX(-1)', width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}
        </ImageContainer>
        {!capturedImage && !error && (
          <ScannerRing>
            <circle cx="150" cy="150" r="145" />
          </ScannerRing>
        )}
        {isCapturing && (
          <CaptureFlash sx={{ animation: `${captureFlashAnimation} 0.5s ease-out` }} />
        )}
      </CircleContainer>

      {error && (
        <Stack spacing={2} alignItems="center">
        <Typography color="error" textAlign="center">
          {error}
        </Typography>
          <Button
            variant="outlined"
            onClick={handleRetry}
            startIcon={<RefreshIcon />}
            sx={{
              borderColor: '#6366F1',
              color: '#6366F1',
              '&:hover': {
                borderColor: '#4F46E5',
                bgcolor: 'rgba(79, 70, 229, 0.1)'
              }
            }}
          >
            Retry Camera
          </Button>
        </Stack>
      )}

      <Box sx={{ mt: 2 }}>
        {!capturedImage ? (
          <Button
            variant="contained"
            onClick={captureAndUploadImage}
            disabled={!hasCamera || isCapturing}
            startIcon={isCapturing ? <CircularProgress size={20} color="inherit" /> : <CameraAltIcon />}
            sx={{
              bgcolor: '#6366F1',
              '&:hover': { bgcolor: '#4F46E5' },
              minWidth: '150px'
            }}
          >
            {isCapturing ? 'Capturing...' : 'Capture Photo'}
          </Button>
        ) : (
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              onClick={handleRetry}
              disabled={isUploading}
              sx={{
                borderColor: '#6366F1',
                color: '#6366F1',
                '&:hover': {
                  borderColor: '#4F46E5',
                  bgcolor: 'rgba(79, 70, 229, 0.1)'
                }
              }}
            >
              Retake Photo
            </Button>
          </Stack>
        )}
      </Box>

      {isUploading && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={20} />
          <Typography>Uploading image...</Typography>
        </Box>
      )}
    </Stack>
  );
}; 