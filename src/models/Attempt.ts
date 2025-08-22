import mongoose, { Schema, Document, Types } from "mongoose";

export interface IAttempt extends Document {
  user: Types.ObjectId;                 // student id
  quiz: Types.ObjectId;
  answers: number[];
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AttemptSchema = new Schema<IAttempt>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    quiz: { type: Schema.Types.ObjectId, ref: "Quiz", required: true },
    answers: { type: [Number], default: [] },
    score: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

AttemptSchema.index({ user: 1, quiz: 1, createdAt: -1 });

export const Attempt = mongoose.model<IAttempt>("Attempt", AttemptSchema);
