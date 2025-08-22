// src/controllers/event.controller.ts
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import EventModel from "../models/event.model.js";
import AttendanceModel from "../models/attendance.model.js";

/** ---------- Auth helpers (no middleware) ---------- */
const JWT_SECRET = process.env.JWT_SECRET || ""; // set in your env

type JWTPayload = {
  sub?: string;
  userId?: string;
  _id?: string;
  [k: string]: any;
};

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization || "";
  const [scheme, token] = auth.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

function verifyTokenGetUserId(req: Request): { userId: string } | { error: string } {
  if (!JWT_SECRET) return { error: "Server misconfigured: missing JWT secret" };

  const token = extractBearerToken(req);
  if (!token) return { error: "Missing Bearer token" };

  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"], // adjust if you use RS256, etc.
      // issuer: "your-issuer",
      // audience: "your-audience",
      // clockTolerance: 5,
    }) as JWTPayload;

    const userId = payload.sub || payload.userId || payload._id;
    if (!userId) return { error: "Token missing subject (user id)" };

    return { userId };
  } catch (e: any) {
    return { error: "Invalid or expired token" };
  }
}

/** ---------- Types you likely already have on your models ----------
 * Event:
 *  - _id
 *  - title: string
 *  - description?: string
 *  - type?: string            // e.g., "Webinar", "Workshop"
 *  - course?: ObjectId|null   // optional relation
 *  - scheduledAt?: Date|null  // start time
 *  - endsAt?: Date|null       // explicit end
 *  - durationMins?: number|null // alt end: scheduledAt + durationMins
 *  - location?: string|null
 *  - virtualLink?: string|null
 *
 * Attendance:
 *  - _id
 *  - event: ObjectId (Event)
 *  - user: ObjectId (User)
 *  - joinedAt: Date
 * ------------------------------------------------------------------ */

/** Utility: parse number safely */
function toInt(v: any, fallback: number | null = null): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Utility: ensures endsAt based on duration if needed (non-mutating) */
function normalizeEventWindow(evt: any) {
  const scheduledAt = evt?.scheduledAt ? new Date(evt.scheduledAt) : null;
  const endsAt =
    evt?.endsAt
      ? new Date(evt.endsAt)
      : scheduledAt && evt?.durationMins
      ? new Date(scheduledAt.getTime() + Number(evt.durationMins) * 60 * 1000)
      : null;

  return { scheduledAt, endsAt };
}

/**
 * Decide if the event is joinable now.
 * Rules:
 *  - If no scheduledAt: allow join (treat as open).
 *  - If endsAt present: now must be within [scheduledAt, endsAt].
 *  - Else if durationMins present: use [scheduledAt, scheduledAt+duration].
 *  - Else: allow join at or after scheduledAt.
 */
function isJoinWindowOpen(evt: any, nowMs = Date.now()) {
  const { scheduledAt, endsAt } = normalizeEventWindow(evt);

  if (!scheduledAt) return true; // liberal when no schedule at all

  const startMs = scheduledAt.getTime();
  const endMs = endsAt ? endsAt.getTime() : undefined;

  if (nowMs < startMs) return false; // not started yet
  if (typeof endMs === "number" && nowMs > endMs) return false; // ended
  return true; // within window or open-ended after start
}

/** -------------------- CRUD -------------------- **/

export async function listEvents(req: Request, res: Response) {
  try {
    const q = EventModel.find();

    // populate course title if you have a ref
    q.populate({ path: "course", select: "_id title" });

    // Newest first by scheduledAt (fallback createdAt)
    q.sort({ scheduledAt: -1, createdAt: -1 });

    const events = await q.lean();
    return res.json({ events });
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to list events" });
  }
}

export async function getEvent(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const event = await EventModel.findById(id)
      .populate({ path: "course", select: "_id title" })
      .lean();

    if (!event) return res.status(404).json({ error: "Event not found" });
    return res.json(event);
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to get event" });
  }
}

export async function createEvent(req: Request, res: Response) {
  try {
    // Basic sanitization
    const {
      title,
      description,
      type,
      course,
      scheduledAt,
      endsAt,
      durationMins,
      location,
      virtualLink,
    } = req.body || {};

    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "title is required" });
    }

    const payload: any = {
      title: title.trim(),
      description: description?.toString().trim() || undefined,
      type: type?.toString().trim() || undefined,
      course: course || undefined,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      endsAt: endsAt ? new Date(endsAt) : undefined,
      durationMins: durationMins != null ? toInt(durationMins) : undefined,
      location: location?.toString().trim() || undefined,
      virtualLink: virtualLink?.toString().trim() || undefined,
    };

    const doc = await EventModel.create(payload);
    const populated = await EventModel.findById(doc._id)
      .populate({ path: "course", select: "_id title" });
    return res.status(201).json(populated);
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to create event" });
  }
}

export async function updateEvent(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      type,
      course,
      scheduledAt,
      endsAt,
      durationMins,
      location,
      virtualLink,
    } = req.body || {};

    const patch: any = {};
    if (title !== undefined) patch.title = String(title).trim();
    if (description !== undefined) patch.description = description?.toString().trim() || undefined;
    if (type !== undefined) patch.type = type?.toString().trim() || undefined;
    if (course !== undefined) patch.course = course || undefined;
    if (scheduledAt !== undefined) patch.scheduledAt = scheduledAt ? new Date(scheduledAt) : undefined;
    if (endsAt !== undefined) patch.endsAt = endsAt ? new Date(endsAt) : undefined;
    if (durationMins !== undefined) patch.durationMins = durationMins != null ? toInt(durationMins) : undefined;
    if (location !== undefined) patch.location = location?.toString().trim() || undefined;
    if (virtualLink !== undefined) patch.virtualLink = virtualLink?.toString().trim() || undefined;

    const updated = await EventModel.findByIdAndUpdate(id, patch, { new: true })
      .populate({ path: "course", select: "_id title" });

    if (!updated) return res.status(404).json({ error: "Event not found" });
    return res.json(updated);
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to update event" });
  }
}

export async function deleteEvent(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const deleted = await EventModel.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: "Event not found" });

    // Optionally cascade delete attendance
    await AttendanceModel.deleteMany({ event: id });

    return res.json({ ok: true });
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to delete event" });
  }
}

/** -------------------- Attendance -------------------- **/

/**
 * POST /api/events/:id/attend
 * Requires Bearer token (validated here).
 * Returns 200 with { ok: true, virtualLink } when joined.
 * Returns 403 when outside the allowed window.
 */
export async function attendEvent(req: Request, res: Response) {
  try {
    const auth = verifyTokenGetUserId(req);
    if ("error" in auth) return res.status(401).json({ error: auth.error });
    const userId = auth.userId;

    const { id } = req.params;
    const evt = await EventModel.findById(id).lean();
    if (!evt) return res.status(404).json({ error: "Event not found" });

    // Enforce time window (403 for business rule failures, not 401)
    if (!isJoinWindowOpen(evt)) {
      return res.status(403).json({ error: "Event is not open for attendance at this time" });
    }

    // Idempotent upsert
    const exists = await AttendanceModel.findOne({ event: id, user: userId }).lean();
    if (!exists) {
      await AttendanceModel.create({ event: id, user: userId, joinedAt: new Date() });
    }

    return res.json({ ok: true, virtualLink: evt.virtualLink || null });
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to join event" });
  }
}

/**
 * GET /api/events/:id/attendance
 * Requires Bearer token (validated here). Optionally restrict to admin/host if needed.
 */
export async function listAttendanceForEvent(req: Request, res: Response) {
  try {
    const auth = verifyTokenGetUserId(req);
    if ("error" in auth) return res.status(401).json({ error: auth.error });
    const requesterId = auth.userId;

    const { id } = req.params;
    const evt = await EventModel.findById(id).lean();
    if (!evt) return res.status(404).json({ error: "Event not found" });

    // Optional role gate example (uncomment & adapt if you store roles):
    // const requester = await UserModel.findById(requesterId).lean();
    // if (requester?.role !== "admin" && String(evt.host) !== String(requesterId)) {
    //   return res.status(403).json({ error: "Forbidden" });
    // }

    const attendance = await AttendanceModel.find({ event: id })
      .populate("user", "_id name email role")
      .sort({ joinedAt: 1 })
      .lean();

    return res.json({ eventId: id, attendance });
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to fetch attendance" });
  }
}

/**
 * GET /api/events/me/attendances
 * List the authenticated user's attendance records (token validated here).
 */
export async function listMyAttendances(req: Request, res: Response) {
  try {
    const auth = verifyTokenGetUserId(req);
    if ("error" in auth) return res.status(401).json({ error: auth.error });
    const userId = auth.userId;

    const records = await AttendanceModel.find({ user: userId })
      .populate({ path: "event", populate: { path: "course", select: "_id title" } })
      .sort({ joinedAt: -1 })
      .lean();

    return res.json({ attendances: records });
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to fetch my attendance" });
  }
}
