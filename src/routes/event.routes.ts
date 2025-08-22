import { Router } from "express";
import {
  listEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  attendEvent,
  listAttendanceForEvent,
} from "../controllers/event.controller";
import { requireAuth } from "../middleware/auth";

const router = Router();


router.get("/", listEvents);
router.get("/:id", getEvent);

router.post("/",  createEvent);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);


router.post("/:id/attend", attendEvent);

router.get("/:id/attendance",  listAttendanceForEvent);

export default router;
