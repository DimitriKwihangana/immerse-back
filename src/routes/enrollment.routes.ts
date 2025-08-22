import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  enroll, enrollSchema,
  myEnrollments,
  getEnrollment,
  updateProgress, updateProgressSchema,
  unenroll
} from '../controllers/enrollment.controller.js';

const router = Router();

router.post('/',validate(enrollSchema), enroll);
router.get('/mine',  myEnrollments);
router.get('/:id',  getEnrollment);
router.post('/:id/progress',  validate(updateProgressSchema), updateProgress);
router.delete('/:id',  unenroll);

export default router;
