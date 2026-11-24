import { Schema, model, models } from "mongoose";

const membershipPlanSchema = new Schema({
  gymId: { type: Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, maxlength: 500 },
  durationDays: { type: Number, required: true, min: 1, max: 3650 },
  price: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "PKR" },
  features: [{ type: String, maxlength: 120 }],
  isActive: { type: Boolean, default: true, index: true },
  deletedAt: Date,
}, { timestamps: true });

membershipPlanSchema.index({ gymId: 1, name: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });
export const MembershipPlan = models.MembershipPlan || model("MembershipPlan", membershipPlanSchema);
