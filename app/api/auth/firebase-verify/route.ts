import { NextRequest, NextResponse } from "next/server";
import { admin } from "@/lib/firebase-admin";
import { prisma } from "@/lib/prisma";
import { createAuthResponse } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json();

    if (!idToken) {
      return NextResponse.json(
        { error: "Firebase ID token is required" },
        { status: 400 }
      );
    }

    // Verify Firebase ID token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const { email, name, uid } = decodedToken;

    if (!email) {
      return NextResponse.json(
        { error: "Email not found in Firebase token" },
        { status: 400 }
      );
    }

    // Find or create user
    let user = await prisma.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = await prisma.user.create({
        data: {
          email,
          name: name || null,
          provider: "GOOGLE",
          isVerified: true,
        },
      });
    } else if (!user.isVerified) {
      // Mark user as verified and update provider if needed
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          provider: "GOOGLE",
          name: name || user.name,
        },
      });
    }

    // Log the authentication event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: isNewUser ? "USER_REGISTERED" : "USER_LOGIN",
        details: {
          provider: "GOOGLE",
          email,
          firebaseUid: uid,
          userAgent: request.headers.get("user-agent"),
        },
      },
    });

    return createAuthResponse({
      id: user.id,
      email: user.email,
      name: user.name || undefined,
      role: user.role,
    });
  } catch (error) {
    console.error("Firebase verify error:", error);
    return NextResponse.json(
      { error: "Failed to verify Firebase token" },
      { status: 401 }
    );
  }
}
