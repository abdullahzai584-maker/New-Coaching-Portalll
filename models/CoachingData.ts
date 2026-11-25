import mongoose, { Schema, models, model } from 'mongoose';

const CoachingDataSchema = new Schema(
  {
    workspaceId: { type: String, required: true, unique: true },
    instituteName: { type: String, default: 'Our Coaching™' },
    planName: { type: String, default: '4-Day Trial' },
    studentLimit: { type: Number, default: 150 },
    trialExtraDays: { type: Number, default: 0 },
    students: { type: Array, default: [] },
    batches: { type: Array, default: [] },
    teachers: { type: Array, default: [] },
    challans: { type: Array, default: [] },
    tests: { type: Array, default: [] },
    notes: { type: Array, default: [] },
    syllabus: { type: Array, default: [] },
    doubts: { type: Array, default: [] },
    leaves: { type: Array, default: [] },
    attendance: { type: Array, default: [] },
  },
  { timestamps: true, strict: false }
);

export const CoachingData =
  models.CoachingData || model('CoachingData', CoachingDataSchema);

export default CoachingData;