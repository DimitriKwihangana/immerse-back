import { Request, Response, NextFunction } from "express";
import { Attempt } from "../models/Attempt.js";
import { Quiz } from "../models/Quiz.js";
import { AuthedRequest } from "../middleware/auth.js";

/** GET /api/attempts/mine */
export async function listMyAttempts(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const attempts = await Attempt.find({ user: req.user!.sub })
      .populate({ path: "quiz", select: "title course" })
      .sort({ createdAt: -1 });
    res.json({ attempts });
  } catch (err) { next(err); }
}

/** GET /api/quizzes/:id/attempts  (admin view) */
export async function listAttemptsForQuiz(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const quizId = req.params.id;
    const quiz = await Quiz.findById(quizId).select("_id title");
    if (!quiz) return res.status(404).json({ error: "Quiz not found" });

    // If you have role checks, enforce admin here.
    // e.g. if (!req.user?.roles?.includes('admin')) return res.status(403).json({error:'Forbidden'});

    const attempts = await Attempt.find({ quiz: quizId })
      .populate({ path: "user", select: "first_name last_name email" })
      .sort({ createdAt: -1 });

    res.json({ quiz, attempts });
  } catch (err) { next(err); }
}
