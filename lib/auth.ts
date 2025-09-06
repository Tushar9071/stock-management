import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  role: Role;
}

export function generateToken(payload: AuthUser): string {
  return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: "1h" });
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser;
    return decoded;
  } catch (error) {
    return null;
  }
}

export function getAuthCookie(request: NextRequest): string | null {
  return request.cookies.get("token")?.value || null;
}

export function createAuthResponse(user: AuthUser) {
  const token = generateToken(user);

  const response = NextResponse.json({ ok: true, user }, { status: 200 });
  response.cookies.set("token", token, {
    httpOnly: true,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // Changed from 'strict' to 'lax' for better compatibility
    maxAge: 3600,
  });

  return response;
}

export async function verifyAuth(request: Request): Promise<AuthUser | null> {
  try {
    const cookieHeader = request.headers.get("cookie");
    if (!cookieHeader) return null;

    const cookies = cookieHeader.split(";").reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split("=");
      if (key && value) acc[key] = value;
      return acc;
    }, {} as Record<string, string>);

    const token = cookies.token;
    if (!token) return null;

    const user = verifyToken(token);
    if (!user) return null;

    // If the JWT doesn't have role information, fetch it from database
    if (!user.role) {
      const { prisma } = await import("@/lib/prisma");
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { role: true },
      });
      if (dbUser) {
        user.role = dbUser.role;
      }
    }

    return user;
  } catch (error) {
    return null;
  }
}
