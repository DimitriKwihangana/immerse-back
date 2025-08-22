import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthedRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';

export async function me(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.user!.sub).select('-password');
    res.json({ user });
  } catch (err) { next(err); }
}

// UPDATED schema
export const updateMeSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    bio: z.string().max(2000).optional(),
    university: z.string().max(200).optional(),
    graduationYear: z.string().max(10).optional(),
    avatarUrl: z.string().url().optional()
  })
});

export async function updateMe(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const updates = req.body;
    const user = await User.findByIdAndUpdate(
      req.user!.sub,
      { $set: updates },
      { new: true }
    ).select('-password');
    res.json({ user });
  } catch (err) { next(err); }
}
