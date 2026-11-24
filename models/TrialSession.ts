import { Schema, model, models } from "mongoose";

const trialSessionSchema = new Schema({
  gymId: { type: Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
  groupHash: { type: String, required: true, index: true },
  startedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, index: true },
  lastSeenAt: Date,
  deviceCount: { type: Number, default: 1 },
  isOverridden: { type: Boolean, default: false },
  createdBy: { type: Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

trialSessionSchema.index({ gymId: 1, groupHash: 1 }, { unique: true });
export const TrialSession = models.TrialSession || model("TrialSession", trialSessionSchema);
