import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { User } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'fleetcore-super-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

const loginAttempts = new Map<string, { count: number; lockUntil?: number }>();

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  tenantId?: string | null;
  name: string;
}

export type StoredUserRecord = User;

export function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

export const generatePasswordSalt = generateSalt;

export function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const hash = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}

export function issueAccessToken(user: Pick<User, 'id' | 'email' | 'role' | 'tenantId' | 'name'>): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

export function verifyAccessToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export function sanitizeUser(user: User) {
  const { passwordHash, salt, ...safeUser } = user;
  return safeUser;
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec?: number } {
  const record = loginAttempts.get(key);
  if (!record) return { allowed: true };

  if (record.lockUntil && Date.now() < record.lockUntil) {
    const retryAfterSec = Math.ceil((record.lockUntil - Date.now()) / 1000);
    return { allowed: false, retryAfterSec };
  }

  if (record.lockUntil && Date.now() >= record.lockUntil) {
    loginAttempts.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordLoginFailure(key: string): { locked: boolean; remaining: number; retryAfterSec?: number } {
  const record = loginAttempts.get(key) || { count: 0 };
  record.count += 1;

  if (record.count >= 5) {
    const lockTimeMs = 15 * 60 * 1000;
    record.lockUntil = Date.now() + lockTimeMs;
    loginAttempts.set(key, record);
    return { locked: true, remaining: 0, retryAfterSec: 900 };
  }

  loginAttempts.set(key, record);
  return { locked: false, remaining: 5 - record.count };
}

export function clearLoginFailures(key: string): void {
  loginAttempts.delete(key);
}