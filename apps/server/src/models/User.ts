import mongoose, { Schema } from 'mongoose';
import type { Role } from '@intellmeet/shared';

export interface UserDoc extends mongoose.Document {
  name: string;
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  emailVerifyToken?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  avatarUrl?: string;
  jobTitle?: string;
  bio?: string;
  timezone: string;
  role: Role;
  isDisabled: boolean;
  notificationPreferences: { email: boolean; inApp: boolean };
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<UserDoc>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    emailVerifyToken: String,
    resetPasswordToken: String,
    resetPasswordExpires: Date,
    avatarUrl: String,
    jobTitle: String,
    bio: String,
    timezone: { type: String, default: 'UTC' },
    role: { type: String, default: 'MEMBER' },
    isDisabled: { type: Boolean, default: false },
    notificationPreferences: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

schema.set('toJSON', {
  transform: (_doc, ret) => {
    const json = ret as unknown as Record<string, unknown> & {
      passwordHash?: string;
      emailVerifyToken?: string;
      resetPasswordToken?: string;
    };
    delete json.passwordHash;
    delete json.emailVerifyToken;
    delete json.resetPasswordToken;
    return json;
  },
});

export const User = mongoose.model<UserDoc>('User', schema);
