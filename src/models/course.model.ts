import mongoose, { Schema, Types } from "mongoose";

export interface Chapter {
  _id: Types.ObjectId;
  title: string;
  videoUrl?: string | null;
  pdfUrl?: string | null;
  xrLabLink?: string | null;
  downloadableVideoUrl?: string | null;
  surveyLink?: string | null;
  downloadEnabled: boolean;
  order: number; // for sorting
}

export interface CourseDoc extends mongoose.Document {
  title: string;
  description: string;
  image: string;
  instructor: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  category: string;
  duration: string;
  chapters: Chapter[];
  createdAt: Date;
  updatedAt: Date;
}

const ChapterSchema = new Schema<Chapter>(
  {
    title: { type: String, required: true },
    videoUrl: { type: String, default: null },
    pdfUrl: { type: String, default: null },
    xrLabLink: { type: String, default: null },
    downloadableVideoUrl: { type: String, default: null },
    surveyLink: { type: String, default: null },
    downloadEnabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const CourseSchema = new Schema<CourseDoc>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    instructor: { type: String, required: true },
    level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
    category: { type: String, required: true },
    duration: { type: String, required: true },
    chapters: { type: [ChapterSchema], default: [] },
  },
  { timestamps: true }
);

CourseSchema.index({ title: "text", description: "text", category: "text" });

export const Course = mongoose.model<CourseDoc>("Course", CourseSchema);
