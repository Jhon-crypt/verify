# AutoVerify V1 API Documentation

## Overview

The AutoVerify V1 API provides comprehensive identity verification capabilities designed for seamless integration into your applications. This RESTful API supports:

- **Document Verification**: Passports, Driver's Licenses, National IDs, BVN, NIN
- **Biometric Verification**: Face matching and liveness detection
- **Government Data Verification**: Nigerian BVN and NIN validation
- **Webhook Integration**: Real-time verification completion notifications
- **Configurable Workflows**: Customizable verification steps and requirements
- **Session Management**: Stateful verification sessions with prefilled user data

## Quick Start Guide

### 1. Authentication Setup
Generate an API key from your dashboard and use it in requests:

```bash
# All endpoints (API Key only)
curl -H "x-api-key: your_api_key" \
     https://your-domain.com/api/v1/verification/sessions

# Session operations
curl -H "x-api-key: your_api_key" \
     https://your-domain.com/api/v1/verification/sessions/SESSION_ID
```

### 2. Create Your First Verification Session

```javascript
const response = await fetch('/api/v1/verification/sessions', {
  method: 'POST',
  headers: {
    'x-api-key': 'your_api_key',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    configuration_id: 'your-config-id',
    redirect: true,
    user_data: {
      first_name: 'John',
      middle_name: 'Michael',
      last_name: 'Doe',
      email: 'john@example.com',
      phone: '+1234567890',
      date_of_birth: '1990-01-01',
      address: '123 Main St, City, State'
    },
    webhook_url: 'https://your-domain.com/webhook/verification'
  })
});

const data = await response.json();
if (data.success) {
  // Redirect user to verification URL
  window.location.href = data.data.verification_url;
}
```

### 3. Handle Verification Completion
Set up a webhook endpoint to receive completion notifications:

```javascript
// Your webhook endpoint
app.post('/webhook/verification', (req, res) => {
  const { event_type, session_id, status, verification_result } = req.body;
  
  if (event_type === 'verification_completed') {
    console.log(`Verification ${status} for session ${session_id}`);
    console.log('Overall score:', verification_result.overall_score);
    
    // Process the verification result
    if (status === 'passed') {
      // User verification successful
    } else {
      // User verification failed
    }
  }
  
  res.status(200).send('OK');
});
```

## API Reference

### Base URL
```
https://your-domain.com/api/v1
```

### Authentication
All endpoints require only API key authentication. Organization ID is automatically extracted from your API key.

**API Key Authentication (Required for ALL endpoints)**
```
x-api-key: your_api_key_here
```

**Alternative Authentication Format**
```
Authorization: Bearer your_api_key_here
```

**🎉 Simplified Authentication:** No need to provide `x-organization-id` header - it's automatically determined from your API key for proper data isolation and security.

### Recent API Improvements ✨

**Enhanced Session Details (Latest)**
- 🔥 **Comprehensive Response**: GET `/verification/sessions/{id}` now returns complete detailed information including:
  - **Customer Data**: Full name, email, phone, address with proper schema (`full_name` not separate first/middle/last)
  - **Document Details**: All uploaded documents (NIN, passport, driver's license) with verification scores
  - **Progress Tracking**: Real-time progress percentage, completed steps, and next step guidance
  - **Biometric Results**: Liveness checks and face match results with confidence scores
  - **Government Data**: Structured BVN and NIN verification results with extracted data
  - **Session Steps**: Detailed workflow progress with status and timestamps

**Verification Methods Clarification**
- 📄 **File Uploads**: NIN, Passport, Driver's License use `/documents` endpoint with multipart/form-data
- 🔢 **Number Input**: BVN uses separate `/bvn-verification` endpoint with JSON payload (11-digit number)
- ✅ **Both Supported**: Session response includes all verification results regardless of input method

**Schema Improvements**
- ✅ **Correct Column Names**: Using proper schema fields (`external_reference`, `verification_score`, `full_name`)
- ✅ **Unified Authentication**: All endpoints use single API key authentication (no more organization ID headers)
- ✅ **Enhanced Error Handling**: Better validation and debugging for session retrieval
- ✅ **Relationship Fixes**: Proper database relationships for documents and customer data

### Common Authentication Errors

**Invalid API Key (401 Unauthorized)**
```json
{
  "error": "Authentication failed",
  "message": "Invalid API key"
}
```

**API Key Missing (401 Unauthorized)**
```json
{
  "error": "Authentication failed",
  "message": "Missing API key. Provide x-api-key header or Authorization: Bearer header"
}
```

## Endpoints

### Endpoint Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/verification/sessions` | Create new verification session |
| GET | `/verification/sessions` | List verification sessions |
| GET | `/verification/sessions/{id}` | Get session details |
| PATCH | `/verification/sessions/{id}` | Update session metadata |
| POST | `/verification/sessions/{id}/documents` | **Upload NIN, Passport, or Driver's License** |
| POST | `/verification/sessions/{id}/bvn-verification` | **Verify BVN using external API** |
| POST | `/verification/sessions/{id}/email-verification` | **Email verification with OTP** |
| POST | `/verification/sessions/{id}/liveness-check` | **Upload liveness gesture photos (head movements)** |
| POST | `/verification/sessions/{id}/static-face-match` | **Upload single face photo** |
| POST | `/verification/sessions/{id}/utility-bills` | **Upload utility bills for address verification** |
| POST | `/verification/sessions/{id}/complete` | **Complete verification and get analysis results** |
| GET | `/verification/sessions/{id}/complete` | **Get verification completion status and results** |
| GET | `/verification/configurations` | List all configurations |
| GET | `/verification/configurations/{id}` | Get configuration details |

### Verification Sessions

#### Create Verification Session
**POST** `/verification/sessions`

Creates a new verification session with user data prefilling and webhook integration.

**Request Body:**
```json
{
  "configuration_id": "string (required) - UUID of the verification configuration",
  "redirect": "boolean (required) - Whether to return verification URL",
  "user_data": {
    "first_name": "string (required)",
    "middle_name": "string (required) - YYYY-MM-DD format",
    "last_name": "string (required)",
    "email": "string (required)",
    "phone": "string (required)",
    "date_of_birth": "string (required) - YYYY-MM-DD format",
    "address": "string (required)"
  },
  "webhook_url": "string (required) - URL to receive verification completion webhook",
  "external_id": "string (optional) - Your reference ID",
  "redirect_url": "string (optional) - URL to redirect after verification"
}
```

**Response (redirect: true):**
```json
{
  "success": true,
  "data": {
    "id": "string - Session UUID",
    "session_token": "string - Session token (avs_...)",
    "external_reference": "string|null - Your external ID",
    "status": "initiated",
    "expires_at": "string - ISO timestamp",
    "created_at": "string - ISO timestamp",
    "result_data": {
      "redirect": true,
      "user_data": { ... },
      "unique_short_id": "string - 8 character ID"
    },
    "external_id": "string|null",
    "verification_level": "none",
    "webhook_url": "string",
    "verification_url": "string - Full verification URL",
    "redirect_url": "string|null",
    "customer_id": "string - Customer UUID",
    "organization_id": "string - Organization UUID"
  }
}
```

**Response (redirect: false):**
```json
{
  "success": true,
  "data": {
    "id": "string - Session UUID",
    "session_token": "string - Session token (avs_...)",
    "external_reference": "string|null",
    "status": "initiated", 
    "expires_at": "string - ISO timestamp",
    "created_at": "string - ISO timestamp",
    "result_data": {
      "redirect": false,
      "user_data": { ... },
      "unique_short_id": "string"
    },
    "external_id": "string|null",
    "verification_level": "none",
    "webhook_url": "string",
    "customer_id": "string - Customer UUID",
    "organization_id": "string - Organization UUID"
  }
}
```

**Key Features:**
- When `redirect: true`, includes `verification_url` for immediate redirection
- When `redirect: false`, excludes `verification_url` - use `session_token` and `customer_id` for custom integration
- Always includes `organization_id` in response for client identification
- User data is automatically prefilled on the verification page
- Existing customers are updated, duplicates are prevented
- Session reuse: If customer has existing initiated session for same configuration, it's updated

#### List Verification Sessions
**GET** `/verification/sessions`

Lists verification sessions for your organization.

**Query Parameters:**
- `limit` (optional): Number of sessions to return (default: 50, max: 100)
- `offset` (optional): Number of sessions to skip (default: 0)
- `status` (optional): Filter by status (`initiated`, `completed`, `expired`)

**Response:**
```json
{
  "success": true,
  "data": {
    "sessions": [
      {
        "id": "string",
        "session_token": "string", 
        "external_reference": "string|null",
        "status": "string",
        "expires_at": "string",
        "created_at": "string",
        "result_data": { ... },
        "customer_id": "string"
      }
    ],
    "total": "number",
    "limit": "number",
    "offset": "number"
  }
 }
 ```

#### Get Session Details
**GET** `/verification/sessions/{id}`

Retrieves comprehensive detailed information for a specific verification session, including customer data, documents, verification progress, and biometric results.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Response:**
**Example Usage:**
```javascript
// Get comprehensive session details
const response = await fetch(`/api/v1/verification/sessions/${sessionId}`, {
  headers: { 'x-api-key': 'your_api_key' }
});

const { data: session } = await response.json();

// Check verification progress
console.log(`Progress: ${session.progress.percentage}%`);
console.log(`Next step: ${session.progress.next_step?.name || 'Complete!'}`);

// Check document verification status
if (session.government_data.bvn) {
  console.log(`BVN Status: ${session.government_data.bvn.status}`);
  console.log(`BVN Score: ${session.government_data.bvn.verification_score}/100`);
}

// Check biometric verification
if (session.verification_methods.liveness_checks.length > 0) {
  const liveness = session.verification_methods.liveness_checks[0];
  console.log(`Liveness: ${liveness.status} (${liveness.confidence_score}% confidence)`);
}
```

**Full Response Schema:**
```json
{
  "success": true,
  "data": {
    "id": "string - Session UUID",
    "external_id": "string|null - External reference ID",
    "session_token": "string - Session token",
    "status": "initiated|in_progress|completed|failed|expired",
    "verification_level": "standard|enhanced|premium",
    "overall_score": "number|null - Overall verification score (0-100)",
    "webhook_url": "string|null - Webhook URL for notifications",
    "redirect_url": "string|null - Redirect URL after completion",
    "expires_at": "string - ISO timestamp when session expires",
    "completed_at": "string|null - ISO timestamp when completed",
    "created_at": "string - ISO timestamp when created",
    "updated_at": "string - ISO timestamp when last updated",
    "metadata": "object|null - Custom metadata",

    "progress": {
      "percentage": "number - Completion percentage (0-100)",
      "completed_steps": "number - Number of completed steps",
      "total_steps": "number - Total number of verification steps",
      "next_step": {
        "type": "string - Next step type",
        "name": "string - Next step display name"
      } | null
    },

    "customer": {
      "id": "string - Customer UUID",
      "full_name": "string - Customer full name",
      "email": "string - Customer email",
      "phone": "string|null - Customer phone number",
      "date_of_birth": "string|null - Date of birth (YYYY-MM-DD)",
      "nationality": "string|null - Customer nationality",
      "avatar_url": "string|null - Profile picture URL",
      "status": "string - Customer verification status",
      "overall_score": "number|null - Customer overall score",
      "verification_level": "string - Customer verification level",
      "address": {
        "address_line_1": "string - Street address",
        "address_line_2": "string|null - Additional address info",
        "city": "string - City name",
        "state_province": "string - State or province",
        "postal_code": "string|null - ZIP/postal code",
        "country": "string - Country code"
      } | null
    } | null,

    "government_data": {
      "bvn": {
        "document_id": "string - Document UUID",
        "document_number": "string - BVN number",
        "status": "pending|verified|failed - Verification status",
        "extracted_data": "object|null - Extracted BVN data",
        "verification_score": "number|null - Verification score (0-100)",
        "submitted_at": "string - ISO timestamp when submitted"
      } | null,
      "nin": {
        "document_id": "string - Document UUID",
        "document_number": "string|null - NIN number if extracted",
        "status": "pending|verified|failed - Verification status",
        "file_url": "string - Document image URL",
        "extracted_data": "object|null - Extracted NIN data",
        "verification_score": "number|null - Verification score (0-100)",
        "submitted_at": "string - ISO timestamp when submitted"
      } | null,
      "passport": {
        "document_id": "string - Document UUID",
        "document_number": "string|null - Passport number if extracted",
        "status": "pending|verified|failed - Verification status",
        "file_url": "string - Document image URL",
        "extracted_data": "object|null - Extracted passport data",
        "verification_score": "number|null - Verification score (0-100)",
        "submitted_at": "string - ISO timestamp when submitted"
      } | null,
      "drivers_license": {
        "document_id": "string - Document UUID",
        "document_number": "string|null - License number if extracted",
        "status": "pending|verified|failed - Verification status",
        "file_url": "string - Document image URL",
        "extracted_data": "object|null - Extracted license data",
        "verification_score": "number|null - Verification score (0-100)",
        "submitted_at": "string - ISO timestamp when submitted"
      } | null
    },

    "verification_methods": {
      "liveness_checks": [
        {
          "id": "string - Check UUID",
          "type": "string - Liveness check type",
          "status": "pending|completed|failed - Check status",
          "confidence_score": "number|null - Confidence score (0-100)",
          "result": "object|null - Detailed liveness result",
          "completed_at": "string - ISO timestamp when completed"
        }
      ],
      "face_matches": [
        {
          "id": "string - Match UUID",
          "type": "string - Face match type",
          "status": "pending|completed|failed - Match status",
          "confidence_score": "number|null - Confidence score (0-100)",
          "similarity_score": "number|null - Similarity score (0-100)",
          "result": "object|null - Detailed match result",
          "completed_at": "string - ISO timestamp when completed"
        }
      ]
    },

    "steps": [
      {
        "id": "string - Step UUID",
        "type": "string - Step type identifier",
        "name": "string - Step display name",
        "status": "pending|completed|failed|skipped - Step status",
        "order": "number - Step execution order",
        "completed_at": "string|null - ISO timestamp when completed",
        "created_at": "string - ISO timestamp when created"
      }
    ]
  }
}
```



#### Submit Documents
**POST** `/verification/sessions/{id}/documents`

Uploads verification documents (NIN, Passport, or Driver's License) for a session.

**Note:** BVN verification uses a separate endpoint `/verification/sessions/{id}/bvn-verification` with an 11-digit number payload, not file upload.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:** (multipart/form-data)
```
file: File (required) - The document image file (JPG, PNG only, max 10MB)
documentType: string (required) - Document type: "nin", "passport", or "driversLicense"
```

**Response:**
```json
{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "document_id": "string",
    "document_type": "nin|passport|driversLicense",
    "file_url": "string",
    "status": "pending",
    "uploaded_at": "string"
  }
}
```

**Error Response (Document type not enabled):**
```json
{
  "success": false,
  "error": "NIN verification not enabled",
  "message": "NIN verification is not enabled for this verification configuration"
}
```

**Supported Document Types:**
- `nin` - National Identity Number slip/card
- `passport` - International Passport data page  
- `driversLicense` - Driver's License card

**Usage Example:**
```javascript
// Upload NIN document
const formData = new FormData();
formData.append('file', ninImageFile);
formData.append('documentType', 'nin');

const response = await fetch(`/api/v1/verification/sessions/${sessionId}/documents`, {
  method: 'POST',
  headers: { 
    'x-api-key': 'your_api_key'
  },
  body: formData
});

if (response.ok) {
  const result = await response.json();
  console.log('Document uploaded:', result.data.document_id);
}
```

## Additional Verification Endpoints

### BVN Verification
**POST** `/verification/sessions/{id}/bvn-verification`

Verifies Bank Verification Number (BVN) using external API integration.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:** (multipart/form-data)
```
file: File (required) - The liveness check image file
poseType: string (required) - Type of pose (center, left, right, etc.)
```

**Response:**
```json
{
  "success": true,
  "message": "Liveness check image uploaded successfully",
  "data": {
    "liveness_check_id": "string",
    "pose_type": "string",
    "status": "processing"
  }
}
```

#### Submit Government Data
**POST** `/verification/sessions/{id}/government-data`

Submits government data verification (BVN, NIN, etc.).

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:**
```json
{
  "nin": {
    "document_number": "string (required) - NIN number",
    "document_file": "string (required) - Base64 encoded image or file URL",
    "extracted_data": {
      "date_of_birth": "string - YYYY-MM-DD format",
      "gender": "string - Male/Female",
      "full_name": "string - Full name from document"
    }
  },
  "passport": {
    "document_number": "string (required) - Passport number",
    "document_file": "string (required) - Base64 encoded image or file URL",
    "extracted_data": {
      "date_of_birth": "string - YYYY-MM-DD format",
      "gender": "string - Male/Female",
      "full_name": "string - Full name from document",
      "nationality": "string - Nationality",
      "issue_date": "string - YYYY-MM-DD format",
      "expiry_date": "string - YYYY-MM-DD format"
    }
  },
  "drivers_license": {
    "document_number": "string (required) - License number",
    "document_file": "string (required) - Base64 encoded image or file URL",
    "extracted_data": {
      "date_of_birth": "string - YYYY-MM-DD format",
      "gender": "string - Male/Female",
      "full_name": "string - Full name from document",
      "issue_date": "string - YYYY-MM-DD format",
      "expiry_date": "string - YYYY-MM-DD format"
    }
  }
}
```

**Note:** Include only the document types you want to submit in the request body.

**Response:**
```json
{
  "success": true,
  "message": "Government data submitted successfully",
  "data": {
    "documents_created": [
      {
        "document_id": "string",
        "document_type": "string",
        "status": "pending"
      }
    ]
  }
}
```

#### Get Verification Status
**GET** `/verification/sessions/{id}/verification`

Retrieves the current verification status and results for a session.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Response:**
```json
{
  "success": true,
  "data": {
    "session_id": "string",
    "status": "initiated|in_progress|passed|failed|expired|cancelled",
    "verification_level": "string",
    "overall_score": "number - 0-100",
    "customer": {
      "id": "string",
      "first_name": "string",
      "last_name": "string", 
      "email": "string",
      "phone": "string",
      "date_of_birth": "string",
      "address": "string",
      "city": "string",
      "state_province": "string",
      "country": "string",
      "created_at": "string"
    },
    "verification_methods": {
      "email_verification": null,
      "phone_verification": null,
      "liveness_check": [
        {
          "id": "string",
          "status": "string",
          "created_at": "string",
          "updated_at": "string"
        }
      ],
      "face_match": [],
      "documents": [
        {
          "id": "string",
          "document_type": "string",
          "status": "string",
          "created_at": "string",
          "updated_at": "string"
        }
      ],
      "government_data": []
    }
  }
}
```

## Additional Verification Endpoints

### BVN Verification
**POST** `/verification/sessions/{id}/bvn-verification`

Verifies Bank Verification Number (BVN) using external API integration.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:**
```json
{
  "bvn": "string (required) - 11-digit BVN number"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "bvn": "string",
    "verification_status": "verified",
    "bvn_data": {
      "bvn": "string",
      "first_name": "string",
      "last_name": "string",
      "middle_name": "string",
      "full_name": "string",
      "gender": "string",
      "date_of_birth": "string",
      "phone_number": "string",
      "phone_number_alt": "string"
    },
    "verified_at": "string"
  }
}
```

**Error Response (BVN not enabled):**
```json
{
  "success": false,
  "error": "BVN verification not enabled",
  "message": "BVN verification is not enabled for this verification configuration"
}
```

### Email Verification
**POST** `/verification/sessions/{id}/email-verification`

Handles email verification using OTP (One-Time Password) system.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body for sending OTP:**
```json
{
  "action": "send_otp",
  "email": "string (required) - Email address to verify"
}
```

**Request Body for verifying OTP:**
```json
{
  "action": "verify_otp",
  "email": "string (required) - Email address",
  "otp": "string (required) - 6-digit OTP code"
}
```

**Response (OTP sent):**
```json
{
  "success": true,
  "message": "Verification code sent to your email address",
  "data": {
    "email": "string",
    "expires_in": 600
  }
}
```

**Response (OTP verified):**
```json
{
  "success": true,
  "message": "Email verified successfully",
  "data": {
    "email": "string",
    "verified_at": "string"
  }
}
```

**Error Response (Email not enabled):**
```json
{
  "success": false,
  "error": "Email verification not enabled",
  "message": "Email verification is not enabled for this verification configuration"
}
```

### Static Face Match
**POST** `/verification/sessions/{id}/static-face-match`

Uploads a single face photo for static face verification.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:** (multipart/form-data)
```
file: File (required) - The face photo image file
```

**Response:**
```json
{
  "success": true,
  "message": "Static face match photo uploaded and processed successfully",
  "data": {
    "liveness_check_id": "string",
    "file_url": "string",
    "status": "passed",
    "confidence_score": 0.85,
    "processed_at": "string"
  }
}
```

**Error Response (Static face match not enabled):**
```json
{
  "success": false,
  "error": "Static face match not enabled",
  "message": "Static face match verification is not enabled for this verification configuration"
}
```

### Utility Bills Upload
**POST** `/verification/sessions/{id}/utility-bills`

Uploads utility bills for address verification.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:** (multipart/form-data)
```
file: File (required) - The utility bill file (image or PDF)
```

**Response:**
```json
{
  "success": true,
  "message": "Utility bill uploaded successfully",
  "data": {
    "document_id": "string",
    "document_type": "utility_bill",
    "file_url": "string",
    "status": "pending",
    "uploaded_at": "string"
  }
}
```

**Error Response (Utility bills not enabled):**
```json
{
  "success": false,
  "error": "Utility bills verification not enabled",
  "message": "Utility bills verification is not enabled for this verification configuration"
}
```

### Liveness Check (Gesture)
**POST** `/verification/sessions/{id}/liveness-check`

Uploads liveness gesture photos for active liveness verification with head movements.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:** (multipart/form-data)
```
file: File (required) - The liveness photo image file
poseType: string (required) - Type of pose (center, left, right)
```

**Response:**
```json
{
  "success": true,
  "message": "Liveness photo uploaded and processed successfully",
  "data": {
    "liveness_check_id": "string",
    "pose_type": "center",
    "url": "string",
    "file_size": 1234567,
    "file_type": "image/jpeg"
  }
}
```

**Error Response (Liveness check not enabled):**
```json
{
  "success": false,
  "error": "Liveness check not enabled",
  "message": "Liveness gesture verification is not enabled for this verification configuration"
}
```

**Error Response (Invalid pose type):**
```json
{
  "success": false,
  "error": "Invalid pose type",
  "message": "Valid pose types are: center, left, right"
}
```

### Verification Configurations

#### List Configurations
**GET** `/verification/configurations`

Lists all verification configurations for your organization.

**Query Parameters:**
- `limit` (optional): Number of configurations to return (default: 50, max: 100)
- `offset` (optional): Number of configurations to skip (default: 0)
- `status` (optional): Filter by status (`draft`, `published`, `archived`)

**Response:**
```json
{
  "success": true,
  "data": {
    "configurations": [
      {
        "id": "string - Configuration UUID",
        "name": "string - Configuration name",
        "description": "string - Configuration description",
        "status": "draft|published|archived",
        "version": "string - Version number",
        "is_default": "boolean - Whether this is the default configuration",
        "verification_steps": { ... },
        "required_documents": ["string"] - Array of required document types,
        "optional_documents": ["string"] - Array of optional document types,
        "liveness_required": "boolean",
        "liveness_type": "active|passive|hybrid|none",
        "face_match_required": "boolean",
        "face_match_threshold": "number",
        "document_verification_enabled": "boolean",
        "ocr_enabled": "boolean",
        "session_timeout_minutes": "number",
        "usage_count": "number - Times this configuration was used",
        "success_rate": "number - Success rate (0-1)",
        "avg_completion_time_minutes": "number - Average completion time",
        "public_url": "string|null - Public verification URL",
        "total_documents": "number - Total number of document types",
        "has_liveness": "boolean - Whether liveness detection is enabled",
        "has_face_match": "boolean - Whether face matching is enabled", 
        "has_document_verification": "boolean - Whether document verification is enabled",
        "created_at": "string - ISO timestamp",
        "updated_at": "string - ISO timestamp"
      }
    ],
    "pagination": {
      "total": "number - Total number of configurations",
      "limit": "number - Current page size",
      "offset": "number - Current offset",
      "has_more": "boolean - Whether more results are available"
    }
  }
}
```

#### Get Configuration Details
**GET** `/verification/configurations/{id}`

Retrieves detailed information for a specific configuration. Returns the same format as the list configurations endpoint.

**Path Parameters:**
- `id` (required): UUID of the verification configuration

**Response:**
Same structure as a single configuration from the list endpoint.

### Complete Verification
**POST** `/verification/sessions/{id}/complete`

Completes the verification process by analyzing all submitted data using AI and calculating verification scores.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Request Body:** Empty (no body required)

**Response:**
```json
{
  "overall_score": 100,
  "matches": {
    "face_match": {
      "score": 100,
      "status": "matched",
      "details": "Face verification successful"
    },
    "document_match": {
      "score": 100,
      "status": "matched", 
      "details": "Document information matches"
    },
    "liveness_check": {
      "score": 100,
      "status": "matched",
      "details": "Liveness verification successful"
    },
    "personal_info": {
      "score": 100,
      "status": "matched",
      "details": "Personal information consistent"
    }
  },
  "analysis_details": {
    "face_match": {
      "verified": true,
      "confidence": 5,
      "details": "Strong match between document and liveness photos"
    }
  }
}
```

### Get Verification Result
**GET** `/verification/sessions/{id}/complete`

Retrieves the completion status and results of a verification session.

**Path Parameters:**
- `id` (required): UUID of the verification session

**Response (Completed):**
```json
{
  "overall_score": 100,
  "matches": {
    "face_match": { "score": 100, "status": "matched", "details": "..." },
    "document_match": { "score": 100, "status": "matched", "details": "..." },
    "liveness_check": { "score": 100, "status": "matched", "details": "..." },
    "personal_info": { "score": 100, "status": "matched", "details": "..." }
  }
}
```

**Response (Pending):**
```json
{
  "overall_score": 0,
  "matches": {
    "face_match": { "score": 0, "status": "pending" },
    "document_match": { "score": 0, "status": "pending" },
    "liveness_check": { "score": 0, "status": "pending" },
    "personal_info": { "score": 0, "status": "pending" }
  }
}
```

## Webhook Integration

### Verification Completed Webhook

When a verification is completed, a webhook is sent to the specified `webhook_url`:

```json
{
  "event_type": "verification_completed",
  "session_id": "string - Session UUID", 
  "customer_id": "string - Customer UUID",
  "status": "passed|failed",
  "completed_at": "string - ISO timestamp",
  "verification_result": {
    "overall_score": "number - 0-100",
    "matches": {
      "face_match": { "score": "number", "status": "matched|unmatched" },
      "document_match": { "score": "number", "status": "matched|unmatched" },
      "liveness_check": { "score": "number", "status": "matched|unmatched" },
      "personal_info": { "score": "number", "status": "matched|unmatched" }
    }
  },
  "customer_data": {
    "id": "string",
    "full_name": "string",
    "email": "string", 
    "phone": "string",
    "date_of_birth": "string",
    "status": "verified|failed",
    "verification_level": "enhanced|basic",
    "verified_at": "string|null"
  }
}
```

### Webhook Delivery Guarantees
- **Single Delivery**: Sent once per verification completion
- **Timeout**: 30 second timeout per attempt
- **Headers**: Includes `User-Agent: AutoVerify-Webhook/1.0`
- **Status Tracking**: Delivery status is tracked (delivered/failed)
- **No Retries**: Single delivery attempt only

## Integration Patterns

### Pattern 1: Direct Redirect (Simplest)
```javascript
// 1. Create session with redirect=true
// 2. Redirect user to verification_url  
// 3. Handle webhook notification

const session = await createSession({
  redirect: true,
  // ... other params
});

// Redirect immediately
window.location.href = session.data.verification_url;
```

### Pattern 2: Custom Integration
```javascript
// 1. Get configuration options first
// 2. Create session with redirect=false
// 3. Build custom verification UI using session_token
// 4. Use step-specific endpoints for verification process
// 5. Handle webhook notification

const config = await getConfiguration(configId);
const session = await createSession({
  redirect: false,
  // ... other params
});

const sessionId = session.data.id;

// Step 1: Upload documents if required
if (config.nin_enabled) {
  const formData = new FormData();
  formData.append('file', documentFile);
  formData.append('documentType', 'nin'); // or 'passport' or 'driversLicense'
  
  await fetch(`/api/v1/verification/sessions/${sessionId}/documents`, {
    method: 'POST',
    headers: { 
      'x-api-key': 'your_api_key'
    },
    body: formData
  });
}

// Step 2: BVN verification if required
if (config.bvn_enabled) {
  await fetch(`/api/v1/verification/sessions/${sessionId}/bvn-verification`, {
    method: 'POST',
    headers: { 
      'x-api-key': 'your_api_key',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      bvn: '12345678901'
    })
  });
}

// Step 3: Email verification if required
if (config.email_enabled) {
  // Send OTP
  await fetch(`/api/v1/verification/sessions/${sessionId}/email-verification`, {
    method: 'POST',
    headers: { 
      'x-api-key': 'your_api_key',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'send_otp',
      email: 'user@example.com'
    })
  });
  
  // Then verify OTP
  await fetch(`/api/v1/verification/sessions/${sessionId}/email-verification`, {
    method: 'POST',
    headers: { 
      'x-api-key': 'your_api_key',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'verify_otp',
      email: 'user@example.com',
      otp: '123456'
    })
  });
}

// Step 4: Check session status
const sessionResponse = await fetch(`/api/v1/verification/sessions/${sessionId}`, {
  method: 'GET',
  headers: { 
    'x-api-key': 'your_api_key'
  }
});

const sessionData = await sessionResponse.json();
if (sessionData.success) {
  console.log('Session status:', sessionData.data.status);
  console.log('Overall score:', sessionData.data.overall_score);
}
```

### Pattern 3: Multi-step Verification
```javascript
// 1. Get configuration to see required steps
// 2. Create session for each verification step
// 3. Track progress using session status
// 4. Complete verification when all steps done

const configs = await listConfigurations();
const defaultConfig = configs.data.configurations.find(c => c.is_default);

// Check what's required
if (defaultConfig.has_liveness) {
  // Liveness verification required
}
if (defaultConfig.has_document_verification) {
  // Document verification required
}
```

## Error Handling

### Error Response Format
```json
{
  "error": "string - Error type",
  "message": "string - Human readable error message",
  "details": "object (optional) - Additional error context"
}
```

### HTTP Status Codes

| Code | Status | Description | Action |
|------|--------|-------------|---------|
| `200` | OK | Request successful | Continue processing |
| `201` | Created | Resource created successfully | Continue processing |
| `400` | Bad Request | Invalid request data | Fix request parameters |
| `401` | Unauthorized | Invalid/missing API key | Check API key |
| `403` | Forbidden | Access denied | Check permissions |
| `404` | Not Found | Resource not found | Verify resource ID |
| `409` | Conflict | Resource conflict | Handle conflict |
| `422` | Unprocessable Entity | Validation errors | Fix validation errors |
| `429` | Too Many Requests | Rate limit exceeded | Implement backoff |
| `500` | Internal Server Error | Server error | Retry request |

### Common Error Scenarios

**"Configuration not found"**
- Verify configuration ID is correct
- Ensure configuration is published (not draft)
- Check organization access permissions

**"Invalid API key"**  
- Verify API key is correct and active
- Check API key hasn't expired
- Ensure proper header format

**"Webhook not receiving notifications"**
- Verify webhook URL is publicly accessible
- Check webhook endpoint returns 200 status
- Ensure webhook URL uses HTTPS
- Check firewall/security group settings

## Rate Limiting

API requests are subject to rate limiting per organization:
- **Standard Plan**: 100 requests per minute
- **Pro Plan**: 500 requests per minute  
- **Enterprise**: Custom limits

Implement exponential backoff for `429` responses:

```javascript
async function apiCallWithRetry(url, options, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    const response = await fetch(url, options);
    
    if (response.status !== 429) {
      return response;
    }
    
    // Exponential backoff: 1s, 2s, 4s
    await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
  }
  
  throw new Error('Max retries exceeded');
}
```

## Best Practices

### Security
- **API Keys**: Store securely, never in client-side code
- **HTTPS Only**: All API calls must use HTTPS in production
- **Webhook Validation**: Verify webhook authenticity
- **Rate Limiting**: Implement client-side rate limiting

### Performance
- **Caching**: Cache configuration data to reduce API calls
- **Batch Operations**: Group multiple operations when possible
- **Async Processing**: Handle webhooks asynchronously
- **Error Recovery**: Implement retry logic with exponential backoff

### User Experience
- **Prefill Data**: Use user_data parameter to prefill verification forms
- **Progress Indicators**: Show verification progress to users
- **Error Handling**: Provide clear error messages to users
- **Mobile Optimization**: Ensure verification works well on mobile devices

## Debugging

### Debug Mode
Enable debug logging by adding `X-Debug: true` header:

```javascript
const response = await fetch('/api/v1/verification/sessions', {
  headers: {
    'x-api-key': 'your_api_key',
    'Content-Type': 'application/json',
    'X-Debug': 'true'
  }
});
```

### Common Debug Steps
1. **Check API Key**: Verify format and permissions
2. **Validate Payload**: Ensure all required fields are present
3. **Test Webhook**: Use tools like ngrok for local webhook testing
4. **Check Logs**: Monitor server logs for detailed error information
5. **Verify Configuration**: Ensure configuration is published and accessible

## SDK Support

### Official SDKs (Coming Soon)
- **Node.js**: `npm install @autoverify/node-sdk`
- **Python**: `pip install autoverify-python`
- **PHP**: `composer require autoverify/php-sdk`

### Community Libraries
- Submit your SDK to be featured here

## API Versioning

- **Current Version**: v1
- **Versioning Scheme**: URL-based versioning (`/api/v1/`)
- **Backwards Compatibility**: v1 will remain stable and supported
- **Deprecation Policy**: 12 months notice before deprecating any version

## Support & Contact

### Developer Support
- **Email**: support@autoverify.com
- **Discord Community**: https://discord.gg/autoverify *(Coming Soon)*
- **GitHub Issues**: Report bugs and feature requests
- **Response Time**: 24-48 hours for technical support

### Enterprise Support
- **Dedicated Support**: Priority support for enterprise customers
- **Custom Integration**: Professional services for complex integrations
- **SLA Options**: 99.9% uptime guarantee with enterprise plans

  ---
  
*For the latest updates and detailed integration guides, visit your AutoVerify dashboard.* 