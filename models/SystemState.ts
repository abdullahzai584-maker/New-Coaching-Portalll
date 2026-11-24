import mongoose, { Schema, models } from 'mongoose';

const SystemStateSchema = new Schema({
  key: { type: String, default: 'GLOBAL_CONFIG', unique: true },
  trialKilled: { type: Boolean, default: false },
  trialExtraDays: { type: Number, default: 0 },
  activityLogs: [
    {
      time: String,
      actor: String,
      action: String,
      ip: String,
    },
  ],
  trialIpRegistry: [
    {
      ip: String,
      firstLoginAt: Date,
      lastLoginAt: Date,
      deviceCount: { type: Number, default: 1 },
      lastUsername: String,
    },
  ],
  clients: [
    {
      clientId: String,
      instituteName: String,
      ownerEmail: String,
      ownerPass: String,
      whatsapp: String,
      planName: { type: String, default: 'Pro Coaching' },
      studentLimit: { type: Number, default: 300 },
      monthlyFeeAmount: { type: Number, default: 15000 },
      monthlyFee: { type: String, default: 'PKR 15,000' },
      billingStatus: { type: String, default: 'Paid' }, // 'Paid' | 'Unpaid'
      status: { type: String, default: 'Active' }, // 'Active' | 'Trial' | 'Expired' | 'Suspended' | 'Killed'
      trialDaysLeft: { type: Number, default: 4 },
      killReason: { type: String, default: 'Subscription dues unpaid. Contact abdullah.owner@ourcoaching.pk' },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  announcements: [
    {
      id: String,
      title: String,
      message: String,
      date: String,
    },
  ],
});

export const SystemState = models.SystemState || mongoose.model('SystemState', SystemStateSchema);