import { Router } from "express";
import { listMyAttendances } from "../controllers/event.controller";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.get("/mine",  listMyAttendances);
export default router;
