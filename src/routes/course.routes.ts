import { Router } from "express";
import {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  getMyProgress,
  completeChapter,
  uncompleteChapter,
  listDiscussions,
  postDiscussion,
} from "../controllers/course.controller.js";
import { requireAuth, ensureAdmin } from "../middleware/auth.js";

const router = Router();

// public (or protect if you prefer)
router.get("/", listCourses);
router.get("/:id", getCourseById);

// admin
router.post("/",  createCourse);
router.put("/:id",  updateCourse);

// progress
router.get("/:id/progress/mine",  getMyProgress);
router.post("/:id/progress/complete",  completeChapter);
router.post("/:id/progress/uncomplete",  uncompleteChapter);

// discussions
router.get("/:id/discussions",  listDiscussions);
router.post("/:id/discussions", postDiscussion);

export default router;
