# Supabase Email Template Customization for AutoVerify

This guide shows you how to customize the email templates in Supabase to match AutoVerify's branding and messaging.

## 📧 Customize Email Templates

1. **Go to your Supabase Dashboard:**
   - Visit [https://supabase.com/dashboard](https://supabase.com/dashboard)
   - Select your AutoVerify project

2. **Navigate to Authentication Settings:**
   - Go to **Authentication** → **Settings** → **Email Templates**

3. **Customize the Invite User Template:**
   
   **Subject Line:**
   ```
   Welcome to AutoVerify - Complete Your Account Setup
   ```
   
   **Email Body (HTML):**
   ```html
   <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
     <div style="background-color: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
       <!-- Header with Logo -->
       <div style="text-align: center; margin-bottom: 32px;">
         <div style="display: inline-flex; align-items: center; gap: 8px;">
           <div style="width: 32px; height: 32px; background-color: #6366F1; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
             <span style="color: white; font-weight: bold; font-size: 18px;">✓</span>
           </div>
           <span style="font-size: 24px; font-weight: 700; color: #1f2937;">AutoVerify</span>
         </div>
       </div>
       
       <!-- Welcome Message -->
       <h1 style="color: #6366F1; font-size: 28px; font-weight: 600; text-align: center; margin-bottom: 16px;">
         Welcome to AutoVerify!
       </h1>
       
       <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
         Hi <strong>{{ .Data.first_name }}</strong>,
       </p>
       
       <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
         Congratulations! Your AutoVerify account for <strong>{{ .Data.business_name }}</strong> has been created successfully. 
         You're now ready to start setting up your identity verification system.
       </p>
       
       <!-- Features List -->
       <div style="background-color: #f3f4f6; padding: 24px; border-radius: 8px; margin-bottom: 32px;">
         <h3 style="color: #1f2937; font-size: 18px; font-weight: 600; margin-bottom: 16px;">What you can do with AutoVerify:</h3>
         <ul style="color: #374151; font-size: 14px; line-height: 1.6; margin: 0; padding-left: 20px;">
           <li style="margin-bottom: 8px;">Verify customer identities in real-time</li>
           <li style="margin-bottom: 8px;">Process documents and run liveness checks</li>
           <li style="margin-bottom: 8px;">Set up custom verification workflows</li>
           <li style="margin-bottom: 8px;">Monitor verification analytics and logs</li>
           <li>Manage API keys and billing</li>
         </ul>
       </div>
       
       <!-- Call to Action Button -->
       <div style="text-align: center; margin-bottom: 32px;">
         <a href="{{ .ConfirmationURL }}" 
            style="display: inline-block; background-color: #6366F1; color: white; text-decoration: none; padding: 16px 32px; border-radius: 12px; font-weight: 600; font-size: 16px;">
           Complete Account Setup
         </a>
       </div>
       
       <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">
         If the button doesn't work, copy and paste this link into your browser:
       </p>
       <p style="color: #6366F1; font-size: 14px; word-break: break-all; margin-bottom: 32px;">
         {{ .ConfirmationURL }}
       </p>
       
       <!-- Footer -->
       <div style="border-top: 1px solid #e5e7eb; padding-top: 24px; text-align: center;">
         <p style="color: #6b7280; font-size: 12px; line-height: 1.5; margin: 0;">
           You're receiving this email because you signed up for AutoVerify.<br>
           If you didn't create this account, please ignore this email.
         </p>
         <p style="color: #6b7280; font-size: 12px; margin-top: 16px;">
           © 2024 AutoVerify. All rights reserved.
         </p>
       </div>
     </div>
   </div>
   ```

## 🎨 Branding Options

You can also update:

- **Email From Name:** `AutoVerify`
- **Email From Address:** `noreply@yourdomain.com` (replace with your domain)
- **Site URL:** Your production domain
- **Redirect URLs:** Add your production URL to allowed redirect URLs

## 📱 SMS Templates (Optional)

If you're using phone verification, customize SMS templates:

**Subject:** `AutoVerify Verification Code`

**Body:**
```
Your AutoVerify verification code is: {{ .Token }}

This code expires in 10 minutes.
```

## 🔧 Additional Settings

1. **Email Rate Limiting:** Adjust if needed for your volume
2. **Email Provider:** Configure custom SMTP if desired
3. **Domain Authentication:** Set up DKIM for better deliverability

## ✅ Testing

After setting up:
1. Test the signup flow from your application
2. Check that emails are delivered properly
3. Verify the redirect works to the overview dashboard
4. Confirm the welcome message appears

The email will now have proper AutoVerify branding and will redirect users directly to the overview dashboard with a welcome message! 