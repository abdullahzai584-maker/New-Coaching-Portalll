import { Schema, model, models } from "mongoose";

const attendanceSchema = new Schema({
  gymId: { type: Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: "Branch", index: true },
  memberId: { type: Schema.Types.ObjectId, ref: "Member", required: true, index: true },
  checkInAt: { type: Date, required: true, default: Date.now },
  checkOutAt: Date,
  method: { type: String, enum: ["QR", "MANUAL", "SELF", "TRAINER"], required: true },
  dayKey: { type: String, required: true },
  late: { type: Boolean, default: false },
  correctionRequested: { type: Boolean, default: false },
}, { timestamps: true });

attendanceSchema.index({ gymId: 1, memberId: 1, dayKey: 1 }, { unique: true });
export const Attendance = models.Attendance || model("Attendance", attendanceSchema);
