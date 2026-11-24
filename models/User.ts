import { Schema, model, models, type InferSchemaType } from "mongoose";

export const USER_ROLES = ["OWNER", "MANAGER", "RECEPTIONIST", "TRAINER", "MEMBER", "TRIAL"] as const;
export type UserRole = (typeof USER_ROLES)[number];

const userSchema = new Schema({
  gymId: { type: Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
  branchIds: [{ type: Schema.Types.ObjectId, ref: "Branch" }],
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: USER_ROLES, required: true, index: true },
  isActive: { type: Boolean, default: true, index: true },
  emailVerifiedAt: Date,
  mustChangePassword: { type: Boolean, default: true },
  lastLoginAt: Date,
  deletedAt: Date,
}, { timestamps: true });

userSchema.index({ gymId: 1, email: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });
export type UserDocument = InferSchemaType<typeof userSchema>;
export const User = models.User || model("User", userSchema);
