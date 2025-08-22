import mongoose, { Schema, Types } from "mongoose";

export interface DiscussionDoc extends mongoose.Document {
  course: Types.ObjectId;
  user: Types.ObjectId;
  message: string;
  createdAt: Date;
  updatedAt: Date;
}

const DiscussionSchema = new Schema<DiscussionDoc>(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

DiscussionSchema.index({ course: 1, createdAt: -1 });

export const Discussion = mongoose.model<DiscussionDoc>("Discussion", DiscussionSchema);
