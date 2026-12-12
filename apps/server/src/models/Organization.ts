import mongoose, { Schema } from 'mongoose';

export interface OrganizationDoc extends mongoose.Document {
  name: string;
  description?: string;
  ownerId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<OrganizationDoc>(
  {
    name: { type: String, required: true },
    description: String,
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);

export const Organization = mongoose.model<OrganizationDoc>('Organization', schema);
