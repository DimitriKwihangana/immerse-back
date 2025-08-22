import mongoose, { Schema, Types } from "mongoose";

export interface ProgressDoc extends mongoose.Document {
  user: Types.ObjectId;
  course: Types.ObjectId;
  completedChapterIds: Types.ObjectId[];
  updatedAt: Date;
  createdAt: Date;
}

const ProgressSchema = new Schema<ProgressDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    completedChapterIds: { type: [Schema.Types.ObjectId], default: [] },
  },
  { timestamps: true }
);

ProgressSchema.index({ user: 1, course: 1 }, { unique: true });

export const Progress = mongoose.model<ProgressDoc>("Progress", ProgressSchema);
