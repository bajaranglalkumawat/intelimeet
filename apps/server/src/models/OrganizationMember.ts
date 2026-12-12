import mongoose, { Schema } from 'mongoose';
import type { Role } from '@intellmeet/shared';

export interface OrganizationMemberDoc extends mongoose.Document {
  organizationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: Role;
  createdAt: Date;
}

const schema = new Schema<OrganizationMemberDoc>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true, default: 'MEMBER' },
  },
  { timestamps: true },
);

schema.index({ organizationId: 1, userId: 1 }, { unique: true });

export const OrganizationMember = mongoose.model<OrganizationMemberDoc>(
  'OrganizationMember',
  schema,
);
