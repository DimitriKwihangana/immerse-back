import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthedRequest } from '../middleware/auth.js';
import { SupportTicket } from '../models/SupportTicket.js';

export const createTicketSchema = z.object({
  body: z.object({
    subject: z.string().min(3),
    message: z.string().min(3)
  })
});

export async function createTicket(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const ticket = await SupportTicket.create({ user: req.user!.sub, ...req.body });
    res.status(201).json({ ticket });
  } catch (err) { next(err); }
}

export async function myTickets(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const tickets = await SupportTicket.find({ user: req.user!.sub }).sort({ createdAt: -1 });
    res.json({ tickets });
  } catch (err) { next(err); }
}
