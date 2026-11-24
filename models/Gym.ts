import { Schema, model, models } from "mongoose";

const gymSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, index: true },
  status: { type: String, enum: ["ACTIVE", "TRIAL", "SUSPENDED", "MAINTENANCE", "PAYMENT_DUE", "EXPIRED", "ARCHIVED"], default: "TRIAL", index: true },
  branding: { logoUrl: String, primaryColor: { type: String, default: "#c7f36b" }, accentColor: { type: String, default: "#ed8c59" } },
  settings: { currency: { type: String, default: "PKR" }, timezone: { type: String, default: "Asia/Karachi" }, selfCheckInEnabled: { type: Boolean, default: false } },
  deletedAt: Date,
}, { timestamps: true });

export const Gym = models.Gym || model("Gym", gymSchema);
