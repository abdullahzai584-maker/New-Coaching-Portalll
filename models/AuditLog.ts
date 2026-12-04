import { Schema, models, model } from 'mongoose';

const AuditLogSchema = new Schema(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    institutionId: { type: String, index: true, default: '' },
    userId: { type: String, index: true, default: '' },
    actor: { type: String, default: '' },
    role: { type: String, default: '' },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, default: '' },
    resourceId: { type: String, default: '' },
    ip: { type: String, default: '' },
    success: { type: Boolean, default: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: 'timestamp', updatedAt: false } }
);

export default models.AuditLog || model('AuditLog', AuditLogSchema);
