import { Schema, model, models, type InferSchemaType } from "mongoose";

const memberSchema = new Schema({
  gymId: { type: Schema.Types.ObjectId, ref: "Gym", required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: "Branch", index: true },
  userId: { type: Schema.Types.ObjectId, ref: "User" },
  memberCode: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  dateOfBirth: Date,
  gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"] },
  emergencyContact: { name: String, phone: String, relation: String },
  status: { type: String, enum: ["ACTIVE", "INACTIVE", "SUSPENDED"], default: "ACTIVE", index: true },
  joinedAt: { type: Date, default: Date.now },
  deletedAt: Date,
}, { timestamps: true });

memberSchema.index({ gymId: 1, memberCode: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });
memberSchema.index({ gymId: 1, email: 1 });
export type MemberDocument = InferSchemaType<typeof memberSchema>;
export const Member = models.Member || model("Member", memberSchema);
