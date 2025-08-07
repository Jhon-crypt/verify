# Dojah API Setup for BVN Verification

This guide explains how to set up the Dojah API integration for BVN verification in your AutoVerify application.

## 🔑 Getting Dojah API Credentials

### Step 1: Create a Dojah Account
1. Visit [Dojah Dashboard](https://app.dojah.io/) and create an account
2. Complete the onboarding process
3. Verify your email address

### Step 2: Create an App
1. Go to **Developers** → **Configuration** in the dashboard
2. Click **"Create App"**
3. Fill in your app details:
   - App Name: `AutoVerify BVN Verification`
   - Description: `BVN verification for identity verification`
   - App Type: `API Integration`
4. Click **"Create App"**

### Step 3: Get API Credentials
1. After creating the app, you'll see your credentials:
   - **App ID**: Used in the `AppId` header
   - **Private Key**: Used in the `Authorization` header
2. Copy these credentials for use in your environment variables

## 🔧 Environment Configuration

Add the following environment variables to your `.env.local` file:

```bash
# Dojah API Configuration for BVN Verification
DOJAH_APP_ID=your_app_id_here
DOJAH_API_KEY=your_private_key_here
DOJAH_BASE_URL=https://sandbox.dojah.io

# For production, use:
# DOJAH_BASE_URL=https://api.dojah.io
```

### Example Configuration:
```bash
# Dojah API Configuration
DOJAH_APP_ID=app_12345abcdef
DOJAH_API_KEY=sk_test_1234567890abcdef
DOJAH_BASE_URL=https://sandbox.dojah.io
```

## 💰 Fund Your Wallet (Required)

### Step 1: Add Funds to Your Account
1. In the Dojah dashboard, go to **Wallet**
2. Click **"Fund Wallet"**
3. Choose your payment method and add funds
4. BVN verification costs vary by plan - check current pricing

### Step 2: Enable BVN Services
1. Go to **Services** in the dashboard
2. Enable the following services:
   - **BVN Lookup (Basic)** - Returns name, phone, DOB, gender
   - **BVN Lookup (Advanced)** - Returns additional details
3. Review the pricing for each service

## 🧪 Testing in Sandbox

### Test BVN Number
For testing in the sandbox environment, use this test BVN:
```
BVN: 22222222222
```

### Sample API Response
```json
{
  "entity": {
    "bvn": "22222222222",
    "first_name": "JOHN",
    "last_name": "DOE",
    "middle_name": "AHMED",
    "gender": "Male",
    "date_of_birth": "1997-05-16",
    "phone_number1": "08012345678",
    "phone_number2": "08012345678"
  }
}
```

## 🔄 API Integration Flow

1. **User enters BVN** in the verification form
2. **Frontend validates** the 11-digit BVN format
3. **API call** is made to `/api/verify/bvn` with the BVN number
4. **Backend calls Dojah API** using the BVN lookup endpoint
5. **Response is processed** and BVN data is displayed to the user
6. **Data is saved** to the customer record and document table

## 📋 API Endpoints Used

### BVN Lookup (Basic)
- **Endpoint**: `GET /api/v1/kyc/bvn/full?bvn={bvn}`
- **Headers**: 
  - `AppId`: Your Dojah App ID
  - `Authorization`: Your Dojah Private Key
- **Response**: Basic BVN information (name, phone, DOB, gender)

## 🚨 Production Setup

### 1. Switch to Production Environment
```bash
# Update environment variables for production
DOJAH_BASE_URL=https://api.dojah.io
```

### 2. Get Production API Keys
1. In Dojah dashboard, switch to **Live** environment
2. Generate new API keys for production
3. Fund your live wallet
4. Test with real BVN numbers

### 3. Security Considerations
- Store API keys securely (never in frontend code)
- Use HTTPS for all API calls
- Implement rate limiting
- Log all verification attempts for audit trails
- Follow data protection regulations

## 🔍 Monitoring and Logs

### Transaction Logs
- All BVN verifications are logged in the Dojah dashboard
- Monitor usage and costs in the **Analytics** section
- Set up webhooks for real-time notifications

### Error Handling
Common error responses:
- `400 Bad Request`: Invalid BVN format or number
- `401 Unauthorized`: Invalid API credentials
- `402 Payment Required`: Insufficient wallet balance
- `404 Not Found`: BVN not found in bank records
- `429 Too Many Requests`: Rate limit exceeded

## 💡 Best Practices

1. **Cache Results**: Store verified BVN data to avoid repeated API calls
2. **Rate Limiting**: Implement client-side rate limiting
3. **User Feedback**: Provide clear error messages and loading states
4. **Data Privacy**: Follow GDPR/local privacy laws for storing personal data
5. **Monitoring**: Track verification success rates and response times

## 🆘 Support

For Dojah API support:
- **Documentation**: [https://api-docs.dojah.io/](https://api-docs.dojah.io/)
- **Email**: support@dojah.io
- **Slack Community**: Available in the dashboard

For AutoVerify integration issues:
- Check the console logs for detailed error messages
- Verify environment variables are correctly set
- Ensure wallet has sufficient funds 