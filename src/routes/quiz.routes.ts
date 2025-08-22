import { Router } from "express";
import {
  listQuizzes,
  getQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitAttempt,
  listMyAttempts,
  listAttemptsForQuiz,
} from "../controllers/quiz.controller";

const router = Router();

// Quizzes (events)
router.get("/", listQuizzes);
router.get("/:id", getQuiz);
router.post("/", createQuiz);
router.put("/:id", updateQuiz);
router.delete("/:id", deleteQuiz);

// Attempts
router.get("/:id/attempts", listAttemptsForQuiz); // admin per-quiz
router.post("/:id/attempts", submitAttempt);      // student submits
router.get("/..//mine", (_req, res) => res.status(404).end()); // guard if someone hits /api/quizzes/mine by mistake

export default router;
