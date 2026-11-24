import { Schema, model, models } from "mongoose";

const branchSchema = new Schema({
  gymId: { type: Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  address: { type: String, maxlength: 300 },
  phone: String,
  timings: { open: String, close: String },
  isActive: { type: Boolean, default: true, index: true },
  deletedAt: Date,
}, { timestamps: true });
branchSchema.index({ gymId: 1, name: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });
export const Branch = models.Branch || model("Branch", branchSchema);
