import { Router } from "express";
import { listMyAttempts } from "../controllers/attempt.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/mine", listMyAttempts);

export default router;
