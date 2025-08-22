import mongoose, { Schema, Types } from "mongoose";

export type EventType =
  | "XR Lab"
  | "Webinar"
  | "Workshop"
  | "Discussion"
  | "Assessment"
  | "Exam"
  | "Seminar"
  | "Other";

export interface EventDoc {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  course?: Types.ObjectId | null;
  type?: EventType;
  scheduledAt?: Date | null;
  durationMins?: number | null;
  endsAt?: Date | null;
  location?: string | null;
  virtualLink?: string | null;
  maxAttendees?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const EventSchema = new Schema<EventDoc>(
  {
    title: { type: String, required: true },
    description: { type: String },
    course: { type: Schema.Types.ObjectId, ref: "Course", default: null },
    type: {
      type: String,
      enum: [
        "XR Lab",
        "Webinar",
        "Workshop",
        "Discussion",
        "Assessment",
        "Exam",
        "Seminar",
        "Other",
      ],
      default: "Seminar",
    },
    scheduledAt: { type: Date, default: null },
    durationMins: { type: Number, default: null },
    endsAt: { type: Date, default: null },
    location: { type: String, default: null },
    virtualLink: { type: String, default: null },
    maxAttendees: { type: Number, default: null },
  },
  { timestamps: true }
);

const EventModel = mongoose.model<EventDoc>("Event", EventSchema);
export default EventModel;
