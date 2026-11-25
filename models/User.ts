import mongoose, { Schema, models, model } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, default: '' },
    role: { type: String, default: 'ClientAdmin' },
    workspaceId: { type: String, default: 'default_workspace' },
  },
  { timestamps: true, strict: false }
);

export const User = models.User || model('User', UserSchema);

export default User;