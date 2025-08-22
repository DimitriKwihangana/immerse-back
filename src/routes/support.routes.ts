import { Router } from 'express';
import { createTicket, createTicketSchema, myTickets } from '../controllers/support.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/',  validate(createTicketSchema), createTicket);
router.get('/mine',  myTickets);

export default router;
