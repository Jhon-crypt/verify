import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

// Create a transporter using SMTP
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export async function POST(request: Request) {
  try {
    const { name, company, email, message, to } = await request.json();

    // Validate required fields
    if (!name || !company || !email || !message) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Email content
    const mailOptions = {
      from: process.env.SMTP_FROM,
      to: to || 'sherif@autocredit.ng',
      subject: `New Demo Request from ${company}`,
      html: `
        <h2>New Demo Request</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Company:</strong> ${company}</p>
        <p><strong>Email:</strong> ${email}</p>
        <h3>Message:</h3>
        <p>${message}</p>
      `,
      replyTo: email,
    };

    // Send email
    await transporter.sendMail(mailOptions);

    // Send confirmation email to the requester
    const confirmationMailOptions = {
      from: process.env.SMTP_FROM,
      to: email,
      subject: 'Thank you for requesting a demo',
      html: `
        <h2>Thank you for your interest in AutoVerify!</h2>
        <p>Dear ${name},</p>
        <p>We have received your demo request and will contact you shortly to schedule a personalized walkthrough of our verification solutions.</p>
        <p>In the meantime, if you have any questions, please don't hesitate to reply to this email.</p>
        <br>
        <p>Best regards,</p>
        <p>The AutoVerify Team</p>
      `,
    };

    await transporter.sendMail(confirmationMailOptions);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error sending email:', error);
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
} 