import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }

  return transporter;
}

export async function sendVerificationEmail({ to, name, token }) {
  const verificationUrl = `${env.clientUrl}/verify-email?token=${token}`;
  const activeTransporter = getTransporter();

  if (!activeTransporter) {
    // Clearly labelled development mode
    console.log('================================================================');
    console.log('📢 [EMAIL DEV MODE] SMTP credentials not configured.');
    console.log(`   Recipient: ${to} (${name})`);
    console.log(`   Verification Link: ${verificationUrl}`);
    console.log(`   Verification Token: ${token}`);
    console.log('   In production, set SMTP_HOST, SMTP_USER, SMTP_PASS in backend/.env');
    console.log('================================================================');

    return {
      success: true,
      mode: 'development',
      message: 'Email service in development mode. Verification link logged to server console.',
      verificationUrl,
      token,
    };
  }

  const mailOptions = {
    from: `"Secure Online Examination Portal" <${env.smtp.from}>`,
    to,
    subject: 'Verify your Student Email - Secure Online Examination Portal',
    text: `Hello ${name},\n\nPlease verify your email address by opening the following link:\n${verificationUrl}\n\nThis verification link expires in 24 hours. After verifying your email, college administrators will review and approve your account for examination access.\n\nBest regards,\nExamination Cell`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #dde3ea; border-radius: 8px;">
        <h2 style="color: #0f2747; margin-bottom: 8px;">Verify Your Email Address</h2>
        <p style="color: #2f3b4c; font-size: 15px;">Hello <strong>${name}</strong>,</p>
        <p style="color: #58687d; font-size: 15px; line-height: 1.5;">
          Thank you for registering on the Secure Online Examination System. To complete your registration and enable administrator review, please verify your email address:
        </p>
        <div style="margin: 24px 0;">
          <a href="${verificationUrl}" style="background-color: #0f2747; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; display: inline-block;">
            Verify Email Address
          </a>
        </div>
        <p style="color: #58687d; font-size: 13px;">Or copy and paste this URL into your browser:<br/>
          <a href="${verificationUrl}" style="color: #3b7dd8; word-break: break-all;">${verificationUrl}</a>
        </p>
        <hr style="border: none; border-top: 1px solid #dde3ea; margin: 24px 0;" />
        <p style="color: #58687d; font-size: 12px;">This single-use link expires in 24 hours. If you did not create this account, please ignore this email.</p>
      </div>
    `,
  };

  const info = await activeTransporter.sendMail(mailOptions);
  return {
    success: true,
    mode: 'smtp',
    messageId: info.messageId,
  };
}

export async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${env.clientUrl}/login?resetToken=${token}`;
  const activeTransporter = getTransporter();

  if (!activeTransporter) {
    console.log('================================================================');
    console.log('📢 [PASSWORD RESET DEV MODE] SMTP not configured.');
    console.log(`   Recipient: ${to} (${name})`);
    console.log(`   Reset Link: ${resetUrl}`);
    console.log(`   Reset Token: ${token}`);
    console.log('================================================================');

    return {
      success: true,
      mode: 'development',
      resetUrl,
      token,
    };
  }

  const mailOptions = {
    from: `"Secure Online Examination Portal" <${env.smtp.from}>`,
    to,
    subject: 'Password Reset Request - Secure Online Examination Portal',
    text: `Hello ${name},\n\nYou requested to reset your password. Use the following link within 1 hour:\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #dde3ea; border-radius: 8px;">
        <h2 style="color: #0f2747; margin-bottom: 8px;">Password Reset Request</h2>
        <p style="color: #2f3b4c; font-size: 15px;">Hello <strong>${name}</strong>,</p>
        <p style="color: #58687d; font-size: 15px; line-height: 1.5;">
          We received a request to reset your password. Click the button below to choose a new password:
        </p>
        <div style="margin: 24px 0;">
          <a href="${resetUrl}" style="background-color: #0f2747; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #58687d; font-size: 12px;">This single-use link expires in 1 hour.</p>
      </div>
    `,
  };

  const info = await activeTransporter.sendMail(mailOptions);
  return {
    success: true,
    mode: 'smtp',
    messageId: info.messageId,
  };
}
