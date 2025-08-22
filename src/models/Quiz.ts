import mongoose, { Schema, Document, Types } from "mongoose";

export type QuizType =
  | "Quiz"
  | "XR Lab"
  | "Webinar"
  | "Workshop"
  | "Discussion"
  | "Assessment"
  | "Exam";

export interface IChoice {
  text: string;
  isCorrect: boolean;
}

export interface IQuestion {
  body: string;
  choices: IChoice[];
}

export interface IQuiz extends Document {
  title: string;
  description?: string;
  course?: Types.ObjectId | null;

  // Event scheduling
  type: QuizType;
  scheduledAt?: Date | null;   // start of the window
  dueAt?: Date | null;         // end of the window
  durationMins?: number | null;

  // Optional event-specific info
  location?: string | null;
  virtualLink?: string | null;
  maxAttendees?: number | null;

  // Quiz content (optional for non-quiz types)
  questions: IQuestion[];

  createdAt: Date;
  updatedAt: Date;
}

const ChoiceSchema = new Schema<IChoice>(
  { text: { type: String, required: true }, isCorrect: { type: Boolean, default: false } },
  { _id: false }
);

const QuestionSchema = new Schema<IQuestion>(
  { body: { type: String, required: true }, choices: { type: [ChoiceSchema], default: [] } },
  { _id: false }
);

const QuizSchema = new Schema<IQuiz>(
  {
    title: { type: String, required: true },
    description: String,
    course: { type: Schema.Types.ObjectId, ref: "Course", default: null },

    type: { type: String, enum: ["Quiz","XR Lab","Webinar","Workshop","Discussion","Assessment","Exam"], default: "Quiz" },
    scheduledAt: Date,
    dueAt: Date,
    durationMins: Number,

    location: String,
    virtualLink: String,
    maxAttendees: Number,

    questions: { type: [QuestionSchema], default: [] },
  },
  { timestamps: true }
);

QuizSchema.index({ scheduledAt: 1 });
QuizSchema.index({ dueAt: 1 });

export const Quiz = mongoose.model<IQuiz>("Quiz", QuizSchema);
