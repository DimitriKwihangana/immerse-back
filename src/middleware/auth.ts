import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";

declare module "express-serve-static-core" {
  interface Request {
    user?: { _id: string; role?: string; email?: string; name?: string };
  }
}

function getBearerToken(req: Request): string | null {
  const raw = (req.headers.authorization || req.headers.Authorization) as string | undefined;
  if (!raw || typeof raw !== "string") return null;
  const [scheme, token] = raw.split(" ");
  if ((scheme || "").toLowerCase() !== "bearer" || !token) return null;
  return token.trim();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ error: "Unauthorized: missing token" });

    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ error: "Server misconfiguration" });

    const decoded = jwt.verify(token, secret) as { id?: string; role?: string };
    if (!decoded?.id) return res.status(401).json({ error: "Unauthorized: invalid token" });

    const user = await User.findById(decoded.id).lean();
    if (!user) return res.status(401).json({ error: "Unauthorized: user not found" });

    req.user = { _id: String(user._id), role: (user as any).role || "student", email: (user as any).email, name: (user as any).name };
    next();
  } catch {
    return res.status(401).json({ error: "Unauthorized: invalid or expired token" });
  }
}

export function ensureRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    if (!roles.includes(req.user.role || "student")) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

export const ensureAdmin = ensureRole("admin");
