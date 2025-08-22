import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import slugify from 'slugify';
import { Portfolio } from '../models/Portfolio.js';
import { AuthedRequest } from '../middleware/auth.js';

export const upsertPortfolioSchema = z.object({
  body: z.object({
    title: z.string().min(2),
    summary: z.string().optional(),
    skills: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    slug: z.string().optional(),
    isPublic: z.boolean().optional(),
    artifacts: z.array(z.object({
      title: z.string(),
      url: z.string().url(),
      kind: z.enum(['link','image','file','video','code']).default('link'),
      description: z.string().optional(),
      label: z.string().optional(),
      category: z.enum(['project','certificate','volunteer']).optional()
    })).default([])
  })
});

export async function createPortfolio(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const data = req.body;
    const slug = (data.slug || slugify(data.title, { lower: true, strict: true })).toLowerCase();
    const exists = await Portfolio.findOne({ slug });
    if (exists) return res.status(409).json({ error: 'Slug already in use' });
    const portfolio = await Portfolio.create({ ...data, slug, owner: req.user!.sub });
    res.status(201).json({ portfolio });
  } catch (err) { next(err); }
}

export async function myPortfolios(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const portfolios = await Portfolio.find({ owner: req.user!.sub }).sort({ updatedAt: -1 });
    res.json({ portfolios });
  } catch (err) { next(err); }
}

export async function getById(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const p = await Portfolio.findOne({ _id: req.params.id, owner: req.user!.sub });
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.json({ portfolio: p });
  } catch (err) { next(err); }
}

export async function updateById(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const p = await Portfolio.findOneAndUpdate(
      { _id: req.params.id, owner: req.user!.sub },
      { $set: req.body },
      { new: true }
    );
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.json({ portfolio: p });
  } catch (err) { next(err); }
}

export const addArtifactSchema = z.object({
  body: z.object({
    title: z.string(),
    url: z.string().url(),
    kind: z.enum(['link','image','file','video','code']).default('link'),
    description: z.string().optional(),
    //NEW
    label: z.string().optional(),
    category: z.enum(['project','certificate','volunteer']).optional()
  })
});

export async function addArtifact(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const p = await Portfolio.findOneAndUpdate(
      { _id: req.params.id, owner: req.user!.sub },
      { $push: { artifacts: req.body } },
      { new: true }
    );
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.status(201).json({ portfolio: p });
  } catch (err) { next(err); }
}

export async function removeArtifact(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const p = await Portfolio.findOneAndUpdate(
      { _id: req.params.id, owner: req.user!.sub },
      { $pull: { artifacts: { title: req.params.artifactTitle } } },
      { new: true }
    );
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.json({ portfolio: p });
  } catch (err) { next(err); }
}


// Public endpoints
export async function getPublicBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const p = await Portfolio.findOne({ slug: req.params.slug, isPublic: true }).populate('owner','name');
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.json({ portfolio: p });
  } catch (err) { next(err); }
}

export async function listPublic(req: Request, res: Response, next: NextFunction) {
  try {
    const q = (req.query.q as string || '').trim();
    const filter: any = { isPublic: true };
    if (q) filter.$text = { $search: q };
    const items = await Portfolio.find(filter).sort({ updatedAt: -1 }).limit(50);
    res.json({ portfolios: items });
  } catch (err) { next(err); }
}
