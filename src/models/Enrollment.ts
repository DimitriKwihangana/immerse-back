import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ILessonStatus {
  lessonIndex: number;         // index in Course.lessons
  completed: boolean;
  completedAt?: Date;
}

export interface IEnrollment extends Document {
  user: Types.ObjectId;
  course: Types.ObjectId;
  status: 'active' | 'completed' | 'dropped';
  startedAt: Date;
  completedAt?: Date;
  lessonStatuses: ILessonStatus[];
}

const LessonStatusSchema = new Schema<ILessonStatus>({
  lessonIndex: { type: Number, required: true },
  completed: { type: Boolean, default: false },
  completedAt: Date
}, { _id: false });

const EnrollmentSchema = new Schema<IEnrollment>({
  user:   { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  status: { type: String, enum: ['active', 'completed', 'dropped'], default: 'active' },
  startedAt: { type: Date, default: () => new Date() },
  completedAt: Date,
  lessonStatuses: { type: [LessonStatusSchema], default: [] }
}, { timestamps: true });

EnrollmentSchema.index({ user: 1, course: 1 }, { unique: true });

export const Enrollment = mongoose.model<IEnrollment>('Enrollment', EnrollmentSchema);
