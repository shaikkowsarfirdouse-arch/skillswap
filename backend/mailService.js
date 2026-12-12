import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp-relay.brevo.com',
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === 'true' || String(process.env.EMAIL_PORT) === '465',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
    });
  }
  return transporter;
};

/**
 * Universal email sender:
 * 1. Uses Brevo REST API over HTTPS (Port 443) when BREVO_API_KEY is configured (immune to Render's SMTP block)
 * 2. Falls back to Nodemailer if BREVO_API_KEY is not set
 */
const sendEmail = async ({ to, subject, html }) => {
  if (process.env.BREVO_API_KEY) {
    const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER || 'helpskillswap@gmail.com';
    const senderName = process.env.BREVO_SENDER_NAME || 'SkillSwap';

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'api-key': process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Brevo API error (${response.status}): ${errorText}`);
    }

    return await response.json();
  }

  // Fallback to Nodemailer if SMTP credentials exist
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    return await getTransporter().sendMail({
      from: `"SkillSwap" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
  }

  // Local development fallback when no mail provider is configured
  console.log(`\n📧 [DEV MAIL SIMULATED] To: ${to} | Subject: ${subject}`);
  return { simulated: true };
};

export const sendVerificationEmail = async (to, token) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const verificationLink = `${frontendUrl}/verify-email?token=${token}`;

  const res = await sendEmail({
    to,
    subject: "Verify Your SkillSwap Account",
    html: `
      <div style="font-family: Arial, sans-serif; background-color:#f4f4f7; padding:40px 0;">
        <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.1);">
          
          <div style="background: linear-gradient(135deg,#7c3aed,#ec4899); padding:20px; text-align:center;">
            <h1 style="color:white; margin:0;">SkillSwap</h1>
          </div>

          <div style="padding:30px; text-align:center;">
            <h2 style="color:#333;">Welcome 👋</h2>
            <p style="color:#555; font-size:16px;">
              Thanks for signing up! Please verify your email to activate your account.
            </p>

            <a href="${verificationLink}" 
               style="display:inline-block; margin-top:20px; padding:12px 24px; 
                      background:linear-gradient(135deg,#7c3aed,#ec4899); 
                      color:#fff; text-decoration:none; border-radius:8px; 
                      font-weight:bold;">
              Verify Email
            </a>

            <p style="margin-top:20px; font-size:14px; color:#777;">
              This link will expire in 1 hour.
            </p>

            <p style="font-size:12px; color:#999; margin-top:20px;">
              If the button doesn’t work, copy and paste this link:
              <br/>
              <a href="${verificationLink}" style="color:#7c3aed;">
                ${verificationLink}
              </a>
            </p>
          </div>

          <div style="background:#f9f9f9; padding:15px; text-align:center; font-size:12px; color:#999;">
            © ${new Date().getFullYear()} SkillSwap. All rights reserved.
          </div>
        </div>
      </div>
    `,
  });

  if (res?.simulated) {
    console.log(`🔗 Verification link: ${verificationLink}\n`);
  }
  return { ...res, link: verificationLink };
};

export const sendResetPasswordEmail = async (to, token) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const resetLink = `${frontendUrl}/reset-password?token=${token}`;

  const res = await sendEmail({
    to,
    subject: "Reset Your Password",
    html: `
      <div style="font-family: Arial, sans-serif; background-color:#f4f4f7; padding:40px 0;">
        <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden;">
          
          <div style="background: linear-gradient(135deg,#7c3aed,#ec4899); padding:20px; text-align:center;">
            <h1 style="color:white;">SkillSwap</h1>
          </div>

          <div style="padding:30px; text-align:center;">
            <h2>Password Reset</h2>
            <p style="color:#555;">
              Click the button below to reset your password.
            </p>

            <a href="${resetLink}" 
               style="display:inline-block; margin-top:20px; padding:12px 24px; 
                      background:#ef4444; color:#fff; text-decoration:none; 
                      border-radius:8px; font-weight:bold;">
              Reset Password
            </a>

            <p style="margin-top:20px; font-size:14px; color:#777;">
              This link will expire in 1 hour.
            </p>

            <p style="font-size:12px; color:#999;">
              If you didn’t request this, you can safely ignore this email.
            </p>
          </div>

        </div>
      </div>
    `,
  });

  if (res?.simulated) {
    console.log(`🔗 Password reset link: ${resetLink}\n`);
  }
  return { ...res, link: resetLink };
};