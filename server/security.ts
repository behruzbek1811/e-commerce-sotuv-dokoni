import crypto from 'crypto';
import type { UserRole } from '../src/shared/types.ts';

const TOKEN_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export interface SessionPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signSessionToken(userId: string, role: UserRole): string {
  const payload: SessionPayload = {
    userId,
    role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed.userId || !parsed.role || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface OtpRecord {
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

const otpRecords = new Map<string, OtpRecord>();

export function issueOtp(phone: string): { code: string; expiresInSec: number } {
  const code = crypto.randomInt(100000, 999999).toString();
  const codeHash = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`${phone}:${code}`)
    .digest('hex');
  otpRecords.set(phone, {
    codeHash,
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0,
  });
  return { code, expiresInSec: 300 };
}

export function verifyOtpCode(phone: string, code: string): { ok: boolean; error?: string } {
  const record = otpRecords.get(phone);
  if (!record) {
    return { ok: false, error: 'Verification code not requested or expired.' };
  }
  if (Date.now() > record.expiresAt) {
    otpRecords.delete(phone);
    return { ok: false, error: 'Verification code has expired. Request a new code.' };
  }
  if (record.attempts >= 5) {
    otpRecords.delete(phone);
    return { ok: false, error: 'Too many invalid attempts. Request a new code.' };
  }
  record.attempts += 1;
  const candidateHash = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`${phone}:${code.trim()}`)
    .digest('hex');
  const valid = timingSafeEqualString(candidateHash, record.codeHash);
  if (!valid) {
    return { ok: false, error: 'Invalid verification code.' };
  }
  otpRecords.delete(phone);
  return { ok: true };
}
