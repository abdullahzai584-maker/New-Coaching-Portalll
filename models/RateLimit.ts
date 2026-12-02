import { Schema, models, model } from 'mongoose';

const RateLimitSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    count: { type: Number, default: 0 },
    resetAt: { type: Number, required: true },
  },
  { timestamps: true }
);

export default models.RateLimit || model('RateLimit', RateLimitSchema);
