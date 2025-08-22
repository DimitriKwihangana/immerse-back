import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { me, updateMe, updateMeSchema } from '../controllers/user.controller.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/me', me);
router.put('/me',  validate(updateMeSchema), updateMe);

export default router;
