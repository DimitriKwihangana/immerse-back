import mongoose, { Schema, Types } from "mongoose";

export interface AttendanceDoc {
  _id: Types.ObjectId;
  event: Types.ObjectId;
  user: Types.ObjectId;
  joinedAt: Date;
  leftAt?: Date | null;
  status: "joined" | "left" | "no-show";
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<AttendanceDoc>(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    joinedAt: { type: Date, required: true, default: () => new Date() },
    leftAt: { type: Date, default: null },
    status: { type: String, enum: ["joined", "left", "no-show"], default: "joined" },
  },
  { timestamps: true }
);

AttendanceSchema.index({ event: 1, user: 1 }, { unique: true });

const AttendanceModel = mongoose.model<AttendanceDoc>("Attendance", AttendanceSchema);
export default AttendanceModel;
