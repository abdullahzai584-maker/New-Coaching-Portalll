import mongoose, { Schema, models } from 'mongoose';

const CoachingDataSchema = new Schema(
  {
    workspaceId: { type: String, required: true, unique: true, index: true },
    tenantId: { type: String, index: true },
    instituteName: { type: String, default: 'Coaching Academy' },
    planName: { type: String, default: '4-Day Trial' },
    studentLimit: { type: Number, default: 150 },
    isTrial: { type: Boolean, default: true },
    trialExtraDays: { type: Number, default: 0 },
    enabledModules: {
      type: [String],
      default: [
        'alerts',
        'students',
        'batches',
        'attendance',
        'syllabus',
        'fees',
        'exams',
        'doubts',
        'weak',
        'teachers',
        'leaves',
        'reports',
        'ai',
      ],
    },
    students: { type: [Schema.Types.Mixed], default: [] },
    batches: { type: [Schema.Types.Mixed], default: [] },
    teachers: { type: [Schema.Types.Mixed], default: [] },
    challans: { type: [Schema.Types.Mixed], default: [] },
    tests: { type: [Schema.Types.Mixed], default: [] },
    syllabus: { type: [Schema.Types.Mixed], default: [] },
    doubts: { type: [Schema.Types.Mixed], default: [] },
    leaves: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

export const CoachingData =
  models.CoachingData || mongoose.model('CoachingData', CoachingDataSchema);

export default CoachingData;