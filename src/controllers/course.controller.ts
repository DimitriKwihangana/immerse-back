import { Request, Response } from "express";
import { Types } from "mongoose";
import { Course } from "../models/course.model.js";
import { Progress } from "../models/progress.model.js";
import { Discussion } from "../models/discussion.model.js";

/** Utility: normalize chapters ordering */
function sortChapters(chapters: any[] = []) {
  return [...chapters].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Helper: get userId from query/body (no auth middleware required) */
function resolveUserId(req: Request): string | null {
  const q = (req.query.userId as string) || undefined;
  const b = (req.body as any)?.userId as string | undefined;
  const cand = q || b;
  if (cand && Types.ObjectId.isValid(cand)) return cand;
  return null;
}

/** ===== Courses ===== */

export async function listCourses(req: Request, res: Response) {
  const courses = await Course.find().sort({ createdAt: -1 }).lean();
  res.json({ courses });
}

export async function getCourseById(req: Request, res: Response) {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) return res.status(400).json({ error: "Invalid course id" });

  const course = await Course.findById(id).lean();
  if (!course) return res.status(404).json({ error: "Course not found" });
  (course as any).chapters = sortChapters(course.chapters);
  res.json(course);
}

/** POST /api/courses (admin) */
export async function createCourse(req: Request, res: Response) {
  const body = req.body;
  const course = await Course.create({
    ...body,
    chapters: (body.chapters || []).map((c: any, idx: number) => ({
      title: c.title,
      videoUrl: c.videoUrl ?? null,
      pdfUrl: c.pdfUrl ?? null,
      xrLabLink: c.xrLabLink ?? null,
      downloadableVideoUrl: c.downloadableVideoUrl ?? null,
      surveyLink: c.surveyLink ?? null,
      downloadEnabled: !!c.downloadEnabled,
      order: typeof c.order === "number" ? c.order : idx,
    })),
  });
  res.status(201).json(course);
}

/** PUT /api/courses/:id (admin) */
export async function updateCourse(req: Request, res: Response) {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) return res.status(400).json({ error: "Invalid course id" });

  const body = req.body;
  const course = await Course.findById(id);
  if (!course) return res.status(404).json({ error: "Course not found" });

  course.title = body.title;
  course.description = body.description;
  course.image = body.image;
  course.instructor = body.instructor;
  course.level = body.level;
  course.category = body.category;
  course.duration = body.duration;

  course.chapters = (body.chapters || []).map((c: any, idx: number) => ({
    _id: c._id ? new Types.ObjectId(c._id) : new Types.ObjectId(),
    title: c.title,
    videoUrl: c.videoUrl ?? null,
    pdfUrl: c.pdfUrl ?? null,
    xrLabLink: c.xrLabLink ?? null,
    downloadableVideoUrl: c.downloadableVideoUrl ?? null,
    surveyLink: c.surveyLink ?? null,
    downloadEnabled: !!c.downloadEnabled,
    order: typeof c.order === "number" ? c.order : idx,
  })) as any;

  await course.save();
  res.json(course);
}

/** ===== Progress (no req.user, accept userId) ===== */

/** GET /api/courses/:id/progress/mine?userId=<ObjectId> */
export async function getMyProgress(req: Request, res: Response) {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) return res.status(400).json({ error: "Invalid course id" });

  const course = await Course.findById(id).lean();
  if (!course) return res.status(404).json({ error: "Course not found" });

  const userId = resolveUserId(req);

  // No userId? Return a safe "guest" zero-progress payload so the page renders.
  if (!userId) {
    const total = course.chapters?.length || 0;
    return res.json({
      completedChapterIds: [],
      totalChapters: total,
      completedCount: 0,
      percentage: 0,
    });
  }

  let progress = await Progress.findOne({ user: userId, course: id }).lean();
  if (!progress) progress = { completedChapterIds: [] } as any;

  const total = course.chapters?.length || 0;
  const completed = progress.completedChapterIds?.length || 0;
  const percentage = total ? Math.round((completed / total) * 100) : 0;

  res.json({
    completedChapterIds: progress.completedChapterIds || [],
    totalChapters: total,
    completedCount: completed,
    percentage,
  });
}

/** POST /api/courses/:id/progress/complete { chapterId, userId } */
export async function completeChapter(req: Request, res: Response) {
  const { id } = req.params;
  const { chapterId } = req.body || {};
  if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(chapterId)) {
    return res.status(400).json({ error: "Invalid ids" });
  }

  const userId = resolveUserId(req);
  if (!userId) return res.status(401).json({ error: "userId required" });

  const course = await Course.findById(id).lean();
  if (!course) return res.status(404).json({ error: "Course not found" });

  const isValid = (course.chapters || []).some((c: any) => c._id.toString() === chapterId);
  if (!isValid) return res.status(400).json({ error: "Invalid chapterId" });

  const updated = await Progress.findOneAndUpdate(
    { user: userId, course: id },
    { $addToSet: { completedChapterIds: new Types.ObjectId(chapterId) } },
    { upsert: true, new: true }
  ).lean();

  const total = course.chapters?.length || 0;
  const completed = updated.completedChapterIds?.length || 0;
  const percentage = total ? Math.round((completed / total) * 100) : 0;

  res.json({ ok: true, completedChapterIds: updated.completedChapterIds, percentage });
}

/** POST /api/courses/:id/progress/uncomplete { chapterId, userId } */
export async function uncompleteChapter(req: Request, res: Response) {
  const { id } = req.params;
  const { chapterId } = req.body || {};
  if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(chapterId)) {
    return res.status(400).json({ error: "Invalid ids" });
  }

  const userId = resolveUserId(req);
  if (!userId) return res.status(401).json({ error: "userId required" });

  const course = await Course.findById(id).lean();
  if (!course) return res.status(404).json({ error: "Course not found" });

  const updated = await Progress.findOneAndUpdate(
    { user: userId, course: id },
    { $pull: { completedChapterIds: new Types.ObjectId(chapterId) } },
    { new: true }
  ).lean();

  const total = course.chapters?.length || 0;
  const completed = updated?.completedChapterIds?.length || 0;
  const percentage = total ? Math.round((completed / total) * 100) : 0;

  res.json({ ok: true, completedChapterIds: updated?.completedChapterIds || [], percentage });
}

/** ===== Discussion ===== */

/** GET /api/courses/:id/discussions?limit=20&before=<ISO> */
export async function listDiscussions(req: Request, res: Response) {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) return res.status(400).json({ error: "Invalid course id" });

  const limit = Math.min(parseInt((req.query.limit as string) || "20", 10), 100);
  const before = req.query.before ? new Date(req.query.before as string) : undefined;

  const match: any = { course: id };
  if (before) match.createdAt = { $lt: before };

  const items = await Discussion.find(match)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("user", "name email")
    .lean();

  res.json({ messages: items.reverse() });
}

/** POST /api/courses/:id/discussions { message, userId } */
export async function postDiscussion(req: Request, res: Response) {
  const { id } = req.params;
  const { message } = req.body || {};
  if (!Types.ObjectId.isValid(id)) return res.status(400).json({ error: "Invalid course id" });
  const userId = resolveUserId(req);
  if (!userId) return res.status(401).json({ error: "userId required" });
  if (!message || !String(message).trim()) return res.status(400).json({ error: "Message is required" });

  const item = await Discussion.create({
    course: id,
    user: userId,
    message: String(message).trim(),
  });

  const populated = await item.populate("user", "name email");
  res.status(201).json(populated);
}
