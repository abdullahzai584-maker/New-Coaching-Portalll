import mongoose, { Schema, models } from 'mongoose';

const SystemStateSchema = new Schema(
  {
    key: { type: String, default: 'global', unique: true },
    clients: { type: Array, default: [] },
    activityLogs: { type: Array, default: [] },
    announcements: { type: Array, default: [] },
    trialIpRegistry: { type: Array, default: [] },
    trialExtraDays: { type: Number, default: 0 },
    trialKilled: { type: Boolean, default: false },
  },
  { timestamps: true, strict: false }
);

export default models.SystemState || mongoose.model('SystemState', SystemStateSchema);