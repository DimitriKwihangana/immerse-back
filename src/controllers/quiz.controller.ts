import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Quiz } from "../models/Quiz";
import { Attempt } from "../models/Attempt";

/**
 * Helper: compute dueAt if not provided
 */
function computeDueAt(scheduledAt?: string, durationMins?: number) {
  if (!scheduledAt || !durationMins) return undefined;
  const start = new Date(scheduledAt).getTime();
  if (isNaN(start)) return undefined;
  return new Date(start + durationMins * 60 * 1000).toISOString();
}

/**
 * GET /api/quizzes
 */
export const listQuizzes = async (_req: Request, res: Response) => {
  const quizzes = await Quiz.find({})
    .populate("course", "title")
    .lean();
  res.json({ quizzes });
};

/**
 * GET /api/quizzes/:id
 */
export const getQuiz = async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id))
    return res.status(400).json({ error: "Invalid id" });

  const quiz = await Quiz.findById(id)
    .populate("course", "title")
    .lean();

  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  res.json(quiz);
};

/**
 * POST /api/quizzes
 */
export const createQuiz = async (req: Request, res: Response) => {
  const {
    title,
    course,
    description,
    scheduledAt,
    dueAt,
    durationMins,
    type,
    location,
    virtualLink,
    maxAttendees,
    questions,
  } = req.body ?? {};

  if (!title) return res.status(400).json({ error: "title is required" });

  const payload: any = {
    title,
    description,
    course: course || null,
    scheduledAt: scheduledAt || null,
    durationMins: typeof durationMins === "number" ? durationMins : undefined,
    dueAt: dueAt || computeDueAt(scheduledAt, durationMins),
    type,
    location,
    virtualLink,
    maxAttendees,
  };

  if (Array.isArray(questions)) payload.questions = questions;

  const created = await Quiz.create(payload);
  const populated = await created.populate("course", "title");
  res.status(201).json(populated.toObject());
};

/**
 * PUT /api/quizzes/:id
 */
export const updateQuiz = async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id))
    return res.status(400).json({ error: "Invalid id" });

  const {
    title,
    course,
    description,
    scheduledAt,
    dueAt,
    durationMins,
    type,
    location,
    virtualLink,
    maxAttendees,
    questions,
  } = req.body ?? {};

  const patch: any = {};
  if (title !== undefined) patch.title = title;
  if (description !== undefined) patch.description = description;
  if (course !== undefined) patch.course = course || null;
  if (scheduledAt !== undefined) patch.scheduledAt = scheduledAt;
  if (durationMins !== undefined) patch.durationMins = durationMins;
  if (type !== undefined) patch.type = type;
  if (location !== undefined) patch.location = location;
  if (virtualLink !== undefined) patch.virtualLink = virtualLink;
  if (maxAttendees !== undefined) patch.maxAttendees = maxAttendees;

  // Allow replacing the whole questions array (for Quiz type)
  if (questions !== undefined) {
    if (!Array.isArray(questions)) {
      return res
        .status(400)
        .json({ error: "questions must be an array when provided" });
    }
    patch.questions = questions;
  }

  // dueAt: accept explicit, otherwise recompute if schedule/duration changed
  if (dueAt !== undefined) {
    patch.dueAt = dueAt;
  } else if (patch.scheduledAt || patch.durationMins) {
    const scheduled = patch.scheduledAt ?? (await Quiz.findById(id))?.scheduledAt;
    const dur = patch.durationMins ?? (await Quiz.findById(id))?.durationMins;
    patch.dueAt = computeDueAt(
      scheduled ? String(scheduled) : undefined,
      typeof dur === "number" ? dur : undefined
    );
  }

  const updated = await Quiz.findByIdAndUpdate(id, patch, {
    new: true,
    runValidators: true,
  }).populate("course", "title");

  if (!updated) return res.status(404).json({ error: "Quiz not found" });
  res.json(updated.toObject());
};

/**
 * DELETE /api/quizzes/:id
 */
export const deleteQuiz = async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id))
    return res.status(400).json({ error: "Invalid id" });

  const deleted = await Quiz.findByIdAndDelete(id);
  if (!deleted) return res.status(404).json({ error: "Quiz not found" });

  // Optionally also delete attempts for this quiz
  await Attempt.deleteMany({ quiz: id });

  res.json({ ok: true });
};

/**
 * POST /api/quizzes/:id/attempts
 * Body: { answers: [{questionId, answerIndex}], startedAt?: string }
 * Scoring: counts correct choices in QuizModel.questions[*].options[*].isCorrect
 */
export const submitAttempt = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = (req as any).user?._id; // depends on your auth middleware
  const { answers, startedAt } = req.body ?? {};

  if (!mongoose.isValidObjectId(id))
    return res.status(400).json({ error: "Invalid id" });
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const quiz = await Quiz.findById(id).lean();
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });

  const qArr: any[] = Array.isArray(quiz.questions) ? quiz.questions : [];

  // simple scoring
  let score = 0;
  const maxScore = qArr.length || 0;

  const answerMap = new Map<string, number>();
  if (Array.isArray(answers)) {
    for (const a of answers) {
      if (a && a.questionId) answerMap.set(String(a.questionId), Number(a.answerIndex));
    }
  }

  qArr.forEach((q: any) => {
    const ansIdx = answerMap.get(String(q._id)) ?? -1;
    const opt = Array.isArray(q.options) ? q.options[ansIdx] : undefined;
    if (opt && (opt.isCorrect === true || opt.correct === true)) score += 1;
  });

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const passed = percentage >= 50; // tweak threshold as needed

  const attempt = await Attempt.create({
    quiz: id,
    user: userId,
    answers: Array.isArray(answers) ? answers : [],
    score,
    maxScore,
    percentage,
    passed,
    startedAt: startedAt ? new Date(startedAt) : undefined,
    finishedAt: new Date(),
  });

  res.status(201).json({ attempt });
};

/**
 * GET /api/attempts/mine
 */
export const listMyAttempts = async (req: Request, res: Response) => {
  const userId = (req as any).user?._id;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const attempts = await Attempt.find({ user: userId })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ attempts });
};

/**
 * GET /api/quizzes/:id/attempts  (admin view per quiz)
 */
export const listAttemptsForQuiz = async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id))
    return res.status(400).json({ error: "Invalid id" });

  const attempts = await Attempt.find({ quiz: id })
    .populate("user", "email first_name last_name")
    .sort({ createdAt: -1 })
    .lean();

  res.json({ attempts });
};
