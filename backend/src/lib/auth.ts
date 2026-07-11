import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';

const BCRYPT_ROUNDS = 12;
const TOKEN_TTL = '7d';

export interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(payload: { sub: string; email: string }): string {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET not configured');
  }
  return jwt.sign(payload, config.jwtSecret, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token: string): JwtPayload {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET not configured');
  }
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7);
}
