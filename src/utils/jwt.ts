import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface JWTPayload {
  sub: string;
  email: string;
}

export function signToken(payload: JWTPayload, expiresIn: string = '7d') {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, env.JWT_SECRET) as JWTPayload;
}
