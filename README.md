This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## API Documentation - V1

### Overview

The AutoVerify V1 API provides comprehensive identity verification capabilities with support for:
- Document verification (Passports, Driver's Licenses, National IDs)
- Biometric verification (Face matching, Liveness detection) 
- Government data verification (BVN, NIN validation)
- Webhook notifications for real-time updates
- Configurable verification workflows
- User data prefilling and session management

### Quick Start

1. **Get API Key**: Generate an API key from your dashboard
2. **Create Configuration**: Set up verification workflow in dashboard 
3. **Create Session**: POST to `/verification/sessions` with user data
4. **Handle Webhook**: Receive completion notification at your webhook URL
5. **Process Results**: Use verification results in your application

### API Reference

#### Base URL

```
https://your-domain.com/api/v1
```

#### Authentication

All V1 API endpoints require authentication using an API key. You can provide the API key in either format:

**Option 1: x-api-key header (Recommended)**
```
x-api-key: your_api_key_here
```

**Option 2: Authorization Bearer header**
```
Authorization: Bearer your_api_key_here
```

#### Endpoint Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/verification/sessions` | Create new verification session |
| GET | `/verification/sessions` | List verification sessions |
| GET | `/verification/configurations` | List all configurations |
| GET | `/verification/configurations/{id}` | Get configuration details |

### Endpoints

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
    "middle_name": "string (required)", 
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
    "customer_id": "string - Customer UUID"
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
    "customer_id": "string - Customer UUID"
  }
}
```

**Notes:**
- When `redirect: true`, includes `verification_url` for immediate redirection
- When `redirect: false`, excludes `verification_url` - use `session_token` and `customer_id` for custom integration
- User data is prefilled on the verification page for sessions created via API
- Existing customers are updated, duplicates are prevented
- Session reuse: If customer has existing initiated session for same configuration, it's updated instead of creating new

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
```json
{
  "success": true,
  "data": {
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
    "manual_review_required": "boolean",
    "min_document_quality": "number - Minimum quality threshold (0-1)",
    "min_face_quality": "number - Minimum face quality threshold (0-1)",
    "session_timeout_minutes": "number",
    "max_retry_attempts": "number",
    "retry_delay_seconds": "number",
    "data_retention_days": "number",
    "encryption_required": "boolean",
    "compliance_level": "basic|standard|enhanced",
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
}
```

### Webhook Integration

When a verification is completed, a webhook is sent to the specified `webhook_url` with the following payload:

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

**Webhook Delivery:**
- Sent once per verification completion
- 30 second timeout
- Includes `User-Agent: AutoVerify-Webhook/1.0` header
- Delivery status tracked (delivered/failed)
- No retries (single delivery attempt)

### Error Responses

All endpoints return errors in the following format:

```json
{
  "error": "string - Error type",
  "message": "string - Human readable error message",
  "details": "object (optional) - Additional error context"
}
```

**HTTP Status Codes:**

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
| `502` | Bad Gateway | Service unavailable | Check service status |
| `503` | Service Unavailable | Temporary unavailable | Retry after delay |

### Rate Limiting

API requests are subject to rate limiting per organization:
- **Standard Plan**: 100 requests per minute
- **Pro Plan**: 500 requests per minute  
- **Enterprise**: Custom limits

Include proper error handling for `429 Too Many Requests` responses with exponential backoff.

### Integration Patterns

#### Pattern 1: Direct Redirect (Simplest)
```javascript
// 1. Create session with redirect=true
// 2. Redirect user to verification_url  
// 3. Handle webhook notification
```

#### Pattern 2: Custom Integration
```javascript
// 1. Get configuration options first
// 2. Create session with redirect=false
// 3. Build custom verification UI using session_token
// 4. Handle webhook notification
```

#### Pattern 3: Multi-step Verification
```javascript
// 1. Get configuration to see required steps
// 2. Create session for each verification step
// 3. Track progress using session status
// 4. Complete verification when all steps done
```

### Best Practices

#### Security
- **API Keys**: Store API keys securely, never in client-side code
- **HTTPS Only**: All API calls must use HTTPS in production
- **Webhook Validation**: Verify webhook authenticity using signatures
- **Rate Limiting**: Implement client-side rate limiting to avoid 429 errors

#### Performance
- **Caching**: Cache configuration data to reduce API calls
- **Batch Operations**: Group multiple operations when possible
- **Async Processing**: Handle webhooks asynchronously
- **Error Recovery**: Implement retry logic with exponential backoff

#### User Experience
- **Prefill Data**: Use user_data parameter to prefill verification forms
- **Progress Indicators**: Show verification progress to users
- **Error Handling**: Provide clear error messages to users
- **Mobile Optimization**: Ensure verification works well on mobile devices

### Troubleshooting

#### Common Issues

**Error: "Configuration not found"**
- Verify configuration ID is correct
- Ensure configuration is published (not draft)
- Check organization access permissions

**Error: "Invalid API key"**
- Verify API key is correct and active
- Check API key hasn't expired
- Ensure proper Authorization header format

**Webhook not receiving notifications**
- Verify webhook URL is publicly accessible
- Check webhook endpoint returns 200 status
- Ensure webhook URL uses HTTPS
- Check firewall/security group settings

**Session creation fails**
- Verify all required fields are provided
- Check user_data format matches requirements
- Ensure configuration supports requested verification types

#### Debug Mode

Enable debug logging by adding `X-Debug: true` header to requests:

```javascript
headers: {
  'x-api-key': 'your_api_key', // or 'Authorization': 'Bearer your_api_key'
  'Content-Type': 'application/json',
  'X-Debug': 'true'
}
```

### SDKs and Libraries

#### Official SDKs
- **Node.js**: `npm install @autoverify/node-sdk` *(Coming Soon)*
- **Python**: `pip install autoverify-python` *(Coming Soon)*
- **PHP**: `composer require autoverify/php-sdk` *(Coming Soon)*

#### Community Libraries
- Submit your SDK to be featured here

### API Versioning

- **Current Version**: v1
- **Versioning Scheme**: URL-based versioning (`/api/v1/`)
- **Backwards Compatibility**: v1 will remain stable and supported
- **Deprecation Policy**: 12 months notice before deprecating any version

### Support & Contact

#### Documentation & Resources
- **API Documentation**: This README and dashboard documentation
- **Status Page**: https://status.autoverify.com *(Coming Soon)*
- **Changelog**: Track API updates and changes in dashboard

#### Developer Support
- **Email**: support@autoverify.com
- **Discord Community**: https://discord.gg/autoverify *(Coming Soon)*
- **GitHub Issues**: Report bugs and feature requests
- **Response Time**: 24-48 hours for technical support

#### Enterprise Support
- **Dedicated Support**: Priority support for enterprise customers
- **Custom Integration**: Professional services for complex integrations
- **SLA Options**: 99.9% uptime guarantee with enterprise plans

---

*For the latest updates and detailed integration guides, visit your AutoVerify dashboard.*

### Example Usage

```javascript
// Create verification session with redirect
const response = await fetch('/api/v1/verification/sessions', {
  method: 'POST',
  headers: {
    'x-api-key': 'your_api_key', // or 'Authorization': 'Bearer your_api_key'
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    configuration_id: '9a90c682-8e84-4ae1-b382-ede68ab563ec',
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
    webhook_url: 'https://your-domain.com/webhook/verification',
    external_id: 'your-ref-123'
  })
});

const data = await response.json();
if (data.success) {
  // Redirect user to verification_url
  window.location.href = data.data.verification_url;
}
```

```javascript
// Create session for custom integration (no redirect)
const response = await fetch('/api/v1/verification/sessions', {
  method: 'POST',
  headers: {
    'x-api-key': 'your_api_key', // or 'Authorization': 'Bearer your_api_key'
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    configuration_id: '9a90c682-8e84-4ae1-b382-ede68ab563ec',
    redirect: false,
    user_data: { /* ... */ },
    webhook_url: 'https://your-domain.com/webhook/verification'
  })
});

const data = await response.json();
if (data.success) {
  // Use session_token and customer_id for custom integration
  const { session_token, customer_id } = data.data;
  // Handle verification flow in your application
}
```

```javascript
// Get configuration verification options
const configResponse = await fetch('/api/v1/verification/configurations/9a90c682-8e84-4ae1-b382-ede68ab563ec', {
  method: 'GET',
  headers: {
    'x-api-key': 'your_api_key', // or 'Authorization': 'Bearer your_api_key'
    'Content-Type': 'application/json'
  }
});

const configData = await configResponse.json();
if (configData.success) {
  const config = configData.data;
  
  // Check what verification options are enabled
  console.log('Configuration name:', config.name);
  console.log('Status:', config.status);
  console.log('Liveness required:', config.liveness_required);
  console.log('Face match required:', config.face_match_required);
  console.log('Required documents:', config.required_documents);
  console.log('Total documents:', config.total_documents);
  
  // Use configuration to customize your verification flow
  if (config.has_liveness) {
    console.log('Liveness type:', config.liveness_type);
  }
  
  if (config.has_document_verification) {
    console.log('Document verification enabled with OCR:', config.ocr_enabled);
  }
}
```

```javascript
// List all configurations for your organization
const listResponse = await fetch('/api/v1/verification/configurations?limit=20&status=published', {
  method: 'GET',
  headers: {
    'x-api-key': 'your_api_key', // or 'Authorization': 'Bearer your_api_key'
    'Content-Type': 'application/json'
  }
});

const listData = await listResponse.json();
if (listData.success) {
  const configs = listData.data.configurations;
  
  console.log(`Found ${configs.length} configurations`);
  console.log(`Total configurations: ${listData.data.pagination.total}`);
  
  // Find default configuration
  const defaultConfig = configs.find(config => config.is_default);
  if (defaultConfig) {
    console.log('Default configuration:', defaultConfig.name);
  }
  
  // List configurations with liveness enabled
  const livenessConfigs = configs.filter(config => config.has_liveness);
  console.log(`Configurations with liveness: ${livenessConfigs.length}`);
}
```
