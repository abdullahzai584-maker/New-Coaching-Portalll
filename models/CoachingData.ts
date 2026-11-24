import mongoose, { Schema, Model } from 'mongoose';

const CoachingDataSchema = new Schema(
  {
    workspaceId: { type: String, required: true, unique: true, index: true },
    instituteName: { type: String, required: true },
    isTrialWorkspace: { type: Boolean, default: false },
    planName: { type: String, default: 'Starter Coaching' },
    studentLimit: { type: Number, default: 150 },
    trialExtraDays: { type: Number, default: 0 },
    upgradeRequested: { type: Schema.Types.Mixed, default: null },

    ipAttendanceLock: {
      enabled: { type: Boolean, default: false },
      allowedCoachingIp: { type: String, default: '' },
    },

    students: [
      {
        id: String,
        name: String,
        guardian: String,
        email: String,
        password: String,
        batch: String,
        phone: String,
        monthlyFee: Number,
        feeStatus: String,
        todayAttendance: { type: String, default: 'Unmarked' },
        absentCount: { type: Number, default: 0 },
        lastAbsentDate: { type: String, default: '' },
        attendanceMarkedBy: String,
        attendanceIp: String,
      },
    ],

    batches: [
      {
        id: String,
        name: String,
        className: String,
        timing: String,
        days: String,
        teacher: String,
        fee: Number,
      },
    ],

    challans: [
      {
        id: String,
        studentName: String,
        batch: String,
        amount: Number,
        status: String,
        method: String,
        issuedDate: String,
        paidDate: String,
      },
    ],

    tests: [
      {
        id: String,
        title: String,
        studentName: String,
        batch: String,
        obtainedMarks: Number,
        totalMarks: Number,
        grade: String,
        date: String,
      },
    ],

    notes: [
      {
        id: String,
        title: String,
        type: String,
        batch: String,
        fileUrl: String,
        dueDate: String,
        date: String,
      },
    ],

    teachers: [
      {
        id: String,
        name: String,
        email: String,
        password: String,
        subject: String,
        schedule: String,
        salary: { type: Number, default: 45000 },
      },
    ],

    syllabus: [
      {
        id: String,
        batch: String,
        subject: String,
        topic: String,
        completed: { type: Boolean, default: false },
      },
    ],

    doubts: [
      {
        id: String,
        studentName: String,
        batch: String,
        question: String,
        reply: { type: String, default: '' },
      },
    ],

    leaves: [
      {
        id: String,
        teacherName: String,
        batch: String,
        date: String,
        reason: String,
        status: { type: String, default: 'Pending' },
      },
    ],

    attendanceLogs: [
      {
        studentName: String,
        status: String,
        markedBy: String,
        ip: String,
        time: String,
      },
    ],
  },
  { timestamps: true }
);

const OwnerSystemSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'MAIN_SYSTEM' },
    trialKilled: { type: Boolean, default: false },
    trialExtraDays: { type: Number, default: 0 },
    trialIpRegistry: [
      {
        ip: String,
        username: String,
        firstSeen: String,
        lastSeen: String,
        loginCount: Number,
      },
    ],
    clients: [
      {
        clientId: String,
        instituteName: String,
        ownerEmail: String,
        ownerPass: String,
        whatsapp: String,
        planName: String,
        studentLimit: Number,
        monthlyFeeAmount: Number,
        monthlyFee: String,
        status: String,
        billingStatus: String,
        trialDaysLeft: Number,
        createdAt: String,
      },
    ],
    activityLogs: [
      {
        time: String,
        actor: String,
        action: String,
        ip: String,
      },
    ],
  },
  { timestamps: true }
);

const AnnouncementSchema = new Schema(
  {
    title: String,
    message: String,
    createdBy: String,
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const CoachingData: Model<any> =
  mongoose.models.CoachingData || mongoose.model('CoachingData', CoachingDataSchema);

export const OwnerSystem: Model<any> =
  mongoose.models.OwnerSystem || mongoose.model('OwnerSystem', OwnerSystemSchema);

export const Announcement: Model<any> =
  mongoose.models.Announcement || mongoose.model('Announcement', AnnouncementSchema);