import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyOTP } from "@/lib/otp";
import { createAuthResponse } from "@/lib/auth";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(request: NextRequest) {
  try {
    const { email, otp } = await request.json();

    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and OTP are required" },
        { status: 400 }
      );
    }

    // Find the OTP record
    const otpRecord = await prisma.emailOtp.findFirst({
      where: { email },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      return NextResponse.json(
        { error: "No OTP found for this email" },
        { status: 404 }
      );
    }

    // Check if OTP has expired
    if (otpRecord.expiresAt < new Date()) {
      await prisma.emailOtp.delete({ where: { id: otpRecord.id } });
      return NextResponse.json({ error: "OTP has expired" }, { status: 400 });
    }

    // Check attempt limit
    if (otpRecord.attempts >= 3) {
      await prisma.emailOtp.delete({ where: { id: otpRecord.id } });
      return NextResponse.json(
        { error: "Too many invalid attempts" },
        { status: 400 }
      );
    }

    // Verify OTP
    const isValid = await verifyOTP(otp, otpRecord.otpHash);

    if (!isValid) {
      // Increment attempts
      await prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { attempts: otpRecord.attempts + 1 },
      });

      return NextResponse.json({ error: "Invalid OTP" }, { status: 401 });
    }

    // OTP is valid, delete it
    await prisma.emailOtp.delete({ where: { id: otpRecord.id } });

    // Find or create user
    let user = await prisma.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = await prisma.user.create({
        data: {
          email,
          provider: "EMAIL",
          isVerified: true,
        },
      });

      // Send welcome email
      try {
        await sendWelcomeEmail(email, user.name || "User");
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
        // Don't fail the login if welcome email fails
      }
    } else if (!user.isVerified) {
      // Mark user as verified
      user = await prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
      });
    }

    // Log the authentication event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: isNewUser ? "USER_REGISTERED" : "USER_LOGIN",
        details: {
          provider: "EMAIL",
          email,
          userAgent: request.headers.get("user-agent"),
        },
      },
    });

    return createAuthResponse({
      id: user.id,
      email: user.email,
      name: user.name || undefined,
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json(
      { error: "Failed to verify OTP" },
      { status: 500 }
    );
  }
}
