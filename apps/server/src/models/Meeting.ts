import mongoose, { Schema } from 'mongoose';
import type { MeetingStatus } from '@intellmeet/shared';

export interface MeetingDoc extends mongoose.Document {
  title: string;
  description?: string;
  organizationId: mongoose.Types.ObjectId;
  organizerId: mongoose.Types.ObjectId;
  participantIds: mongoose.Types.ObjectId[];
  scheduledStart: Date;
  scheduledEnd: Date;
  timezone: string;
  meetingStatus: MeetingStatus;
  meetingRoomId: string;
  agenda?: string;
  startedAt?: Date;
  endedAt?: Date;
  durationSeconds: number;
}

const schema = new Schema<MeetingDoc>(
  {
    title: { type: String, required: true },
    description: String,
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    participantIds: [{ type: Schema.Types.ObjectId, ref: 'User', index: true }],
    scheduledStart: { type: Date, required: true, index: true },
    scheduledEnd: { type: Date, required: true },
    timezone: { type: String, required: true },
    meetingStatus: { type: String, default: 'SCHEDULED', index: true },
    meetingRoomId: { type: String, required: true, unique: true },
    agenda: String,
    startedAt: Date,
    endedAt: Date,
    durationSeconds: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Meeting = mongoose.model<MeetingDoc>('Meeting', schema);
