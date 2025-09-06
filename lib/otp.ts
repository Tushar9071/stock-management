import { hash, compare } from "bcryptjs";
import { randomInt } from "crypto";

export function generateOTP(): string {
  return randomInt(100000, 999999).toString();
}

export async function hashOTP(otp: string): Promise<string> {
  return hash(otp, 10);
}

export async function verifyOTP(
  otp: string,
  hashedOTP: string
): Promise<boolean> {
  return compare(otp, hashedOTP);
}
