// controllers/enrollment.controller.ts
import { Request, Response, NextFunction } from 'express';
import createError from 'http-errors';
import { z } from 'zod';
import { Enrollment } from '../models/Enrollment.js';
import { Course } from '../models/course.model.js';

export const enrollSchema = z.object({
  body: z.object({
    courseId: z.string(),
    userId: z.string().min(1, 'Required'),
  }),
});

export const updateProgressSchema = z.object({
  body: z.object({
    chapterIndex: z.number().int().nonnegative(),
    completed: z.boolean(),
  }),
});

function computePercent(e: any, totalChapters: number): number {
  if (!totalChapters) return 0;
  const done = (e.lessonStatuses || []).filter((s: any) => s.completed).length;
  return Math.round((done / totalChapters) * 100);
}

export async function enroll(req: Request, res: Response, next: NextFunction) {
  try {
    const { courseId, userId } = enrollSchema.parse(req).body;

    const course = await Course.findById(courseId);
    if (!course) throw createError(404, 'Course not found');

    const totalChapters = Array.isArray(course.chapters) ? course.chapters.length : 0;

    const enrollment = await Enrollment.findOneAndUpdate(
      { user: userId, course: courseId },
      { $setOnInsert: { status: 'active', startedAt: new Date() } },
      { new: true, upsert: true }
    );

    res.status(201).json({ enrollment, percent: computePercent(enrollment, totalChapters) });
  } catch (err) { next(err); }
}

export async function myEnrollments(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = String(req.query.userId || '');
    const filter: any = userId ? { user: userId } : {};
    const enrollments = await Enrollment.find(filter).populate('course', 'title coverImage chapters');

    const items = enrollments.map((e: any) => ({
      enrollment: e,
      percent: computePercent(e, e.course?.chapters?.length ?? 0),
    }));

    res.json({ items });
  } catch (err) { next(err); }
}

export async function getEnrollment(req: Request, res: Response, next: NextFunction) {
  try {
    const e = await Enrollment.findById(req.params.id).populate('course', 'title coverImage chapters');
    if (!e) return res.status(404).json({ error: 'Not found' });
    res.json({ enrollment: e, percent: computePercent(e, (e as any).course?.chapters?.length ?? 0) });
  } catch (err) { next(err); }
}

export async function updateProgress(req: Request, res: Response, next: NextFunction) {
  try {
    const { chapterIndex, completed } = updateProgressSchema.parse(req).body;
    const e: any = await Enrollment.findById(req.params.id);
    if (!e) return res.status(404).json({ error: 'Not found' });

    const course = await Course.findById(e.course);
    const totalChapters = course?.chapters?.length ?? 0;
    if (chapterIndex >= totalChapters) return res.status(400).json({ error: 'Invalid chapter index' });

    e.lessonStatuses ??= [];
    const idx = e.lessonStatuses.findIndex((ls: any) => ls.lessonIndex === chapterIndex);
    if (idx === -1) {
      e.lessonStatuses.push({ lessonIndex: chapterIndex, completed, completedAt: completed ? new Date() : undefined });
    } else {
      e.lessonStatuses[idx].completed = completed;
      e.lessonStatuses[idx].completedAt = completed ? new Date() : undefined;
    }

    const done = e.lessonStatuses.filter((s: any) => s.completed).length;
    e.status = totalChapters > 0 && done >= totalChapters ? 'completed' : 'active';
    e.completedAt = e.status === 'completed' ? new Date() : undefined;

    await e.save();
    res.json({ enrollment: e, percent: computePercent(e, totalChapters) });
  } catch (err) { next(err); }
}

export async function unenroll(req: Request, res: Response, next: NextFunction) {
  try {
    const e = await Enrollment.findByIdAndDelete(req.params.id);
    if (!e) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
}
