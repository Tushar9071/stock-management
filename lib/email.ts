import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendOTPEmail(email: string, otp: string): Promise<void> {
  const mailOptions = {
    from: process.env.SMTP_USER,
    to: email,
    subject: "NextStock - Your Login Code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333; text-align: center;">NextStock Login Verification</h2>
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="font-size: 16px; margin-bottom: 20px;">Your verification code is:</p>
          <div style="text-align: center; font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 8px; background-color: #fff; padding: 20px; border: 2px dashed #007bff; border-radius: 8px;">
            ${otp}
          </div>
          <p style="font-size: 14px; color: #666; margin-top: 20px; text-align: center;">
            This code expires in 5 minutes. Don't share this code with anyone.
          </p>
        </div>
        <p style="font-size: 12px; color: #999; text-align: center;">
          If you didn't request this code, please ignore this email.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
}

export async function sendWelcomeEmail(
  email: string,
  name: string
): Promise<void> {
  const mailOptions = {
    from: process.env.SMTP_USER,
    to: email,
    subject: "Welcome to NextStock!",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333; text-align: center;">Welcome to NextStock!</h2>
        <p style="font-size: 16px;">Hi ${name},</p>
        <p style="font-size: 16px;">Welcome to NextStock - your comprehensive stock management solution.</p>
        <p style="font-size: 16px;">Get started by logging into your dashboard and setting up your first products and suppliers.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${
            process.env.NEXTAUTH_URL || "http://localhost:3000"
          }" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
            Access Dashboard
          </a>
        </div>
        <p style="font-size: 14px; color: #666;">
          Best regards,<br>
          The NextStock Team
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
}
