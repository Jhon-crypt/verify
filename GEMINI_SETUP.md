# Google Gemini Setup Guide for AutoVerify

## 🔑 Google Gemini API Key Configuration

The document analysis feature uses Google Gemini's vision capabilities to extract information from uploaded NIN documents.

### Step 1: Get Google Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click **"Get API Key"** in the left sidebar
4. Click **"Create API Key"** 
5. Select a Google Cloud project (or create a new one)
6. Copy the generated API key

### Step 2: Configure Environment Variables

Create a `.env.local` file in your project root with the following:

```bash
# Google Gemini Configuration for Document Analysis
GEMINI_API_KEY=your_gemini_api_key_here

# Example:
# GEMINI_API_KEY=AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz1234567
```

### Step 3: Set Up Supabase Storage Bucket

1. **Go to your Supabase Dashboard:**
   - Visit [https://supabase.com/dashboard](https://supabase.com/dashboard)
   - Select your AutoVerify project

2. **Create Storage Bucket:**
   - Go to **Storage** in the left sidebar
   - Click **"New bucket"**
   - Name: `verification-documents`
   - Make it **Public** (we'll handle security via RLS)
   - Click **"Create bucket"**

3. **Set Up Storage Policies:**
   Go to **Storage** → **Policies** and create these policies:

   **Allow authenticated users to upload documents:**
   ```sql
   CREATE POLICY "Users can upload verification documents" ON storage.objects
   FOR INSERT WITH CHECK (
     bucket_id = 'verification-documents' AND
     auth.role() = 'authenticated'
   );
   ```

   **Allow public read access to documents:**
   ```sql
   CREATE POLICY "Public read access to verification documents" ON storage.objects
   FOR SELECT USING (bucket_id = 'verification-documents');
   ```

   **Allow authenticated users to delete their own documents:**
   ```sql
   CREATE POLICY "Users can delete their verification documents" ON storage.objects
   FOR DELETE USING (
     bucket_id = 'verification-documents' AND
     auth.role() = 'authenticated'
   );
   ```

### Step 4: Restart Development Server

After adding the API key, restart your development server:

```bash
npm run dev
```

## 🧪 Testing the Integration

1. Go to the verification page
2. Upload a NIN document image
3. You should see "Analyzing document..." appear
4. The file gets uploaded to Supabase Storage
5. Form fields should auto-populate if analysis is successful
6. Document metadata is stored in the database

## 📋 API Usage & Costs

- **Model Used**: Gemini 1.5 Flash
- **Estimated Cost**: Free tier with generous limits, then pay-per-use
- **Features**: High-accuracy vision analysis, fast processing, multimodal understanding
- **Rate Limits**: 15 requests per minute (free tier)
- **Storage**: Supabase Storage with automatic file organization

## 🗂️ File Organization

Documents are automatically organized in Supabase Storage as:
```
verification-documents/
├── {organization-id}/
│   ├── {session-id}/
│   │   ├── nin_1234567890.jpg
│   │   ├── passport_1234567891.jpg
│   │   └── bvn_1234567892.jpg
```

## 🚨 Troubleshooting

### Error: "Google Gemini API key not configured"
- Make sure `.env.local` file exists in project root
- Verify the key starts with `AIza`
- Restart the development server

### Error: 400 Bad Request
- Check if the API key is correctly copied
- Ensure you have enabled the Generative AI API in Google Cloud Console
- Verify the key hasn't expired or been revoked

### Error: 429 Too Many Requests
- You've exceeded the rate limit (15 requests/minute for free tier)
- Wait a few minutes before trying again
- Consider upgrading to paid tier for higher limits

### Storage Upload Issues
- Verify the `verification-documents` bucket exists in Supabase
- Check that storage policies are correctly configured
- Ensure your Supabase service role key has storage permissions

### Analysis Not Working
- Check browser console for errors
- Ensure image is in supported format (JPG, PNG, WebP)
- Verify image is clear and readable
- Make sure image file size is under 20MB

## 🔒 Security Notes

- Never commit `.env.local` to version control
- Keep your API key secure and private
- Use environment variables in production
- Monitor API usage on Google AI Studio dashboard
- Consider setting up API key restrictions in Google Cloud Console
- Document files are stored securely in Supabase Storage
- Access is controlled via Row Level Security (RLS) policies

## 🌟 Advantages of Google Gemini + Supabase

- **Cost Effective**: More affordable than OpenAI
- **Fast Processing**: Gemini 1.5 Flash is optimized for speed
- **Generous Free Tier**: Great for development and testing
- **Multimodal**: Built for handling images and text together
- **Secure Storage**: Supabase provides enterprise-grade security
- **Automatic Organization**: Files are automatically organized by organization and session
- **Database Integration**: Document metadata is automatically stored
- **Real-time Updates**: Instant feedback on upload and analysis status 