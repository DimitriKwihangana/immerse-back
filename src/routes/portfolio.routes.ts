import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  upsertPortfolioSchema,
  addArtifactSchema,
  createPortfolio,
  myPortfolios,
  getById,
  updateById,
  addArtifact,
  removeArtifact,
  getPublicBySlug,
  listPublic
} from '../controllers/portfolio.controller.js';

const router = Router();

// Authenticated (owner) endpoints
router.post('/', validate(upsertPortfolioSchema), createPortfolio);
router.get('/mine',  myPortfolios);
router.get('/:id',  getById);
router.put('/:id',  validate(upsertPortfolioSchema), updateById);
router.post('/:id/artifacts',  validate(addArtifactSchema), addArtifact);
router.delete('/:id/artifacts/:artifactTitle',  removeArtifact);

// Public endpoints
router.get('/public/slug/:slug', getPublicBySlug);
router.get('/public', listPublic);

export default router;
