import mongoose, { Schema } from 'mongoose';

export const MeetingParticipant = mongoose.model(
  'MeetingParticipant',
  new Schema(
    {
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      joinedAt: Date,
      leftAt: Date,
      micEnabled: { type: Boolean, default: true },
      cameraEnabled: { type: Boolean, default: true },
      handRaised: { type: Boolean, default: false },
    },
    { timestamps: true },
  ),
);

export const MeetingMessage = mongoose.model(
  'MeetingMessage',
  new Schema(
    {
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
      senderId: { type: Schema.Types.ObjectId, ref: 'User' },
      body: { type: String, required: true },
      system: { type: Boolean, default: false },
      deletedAt: Date,
    },
    { timestamps: true },
  ),
);

export const Transcript = mongoose.model(
  'Transcript',
  new Schema(
    {
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
      status: { type: String, default: 'IDLE' },
      provider: String,
      fullText: { type: String, default: '' },
    },
    { timestamps: true },
  ),
);

export const TranscriptSegment = mongoose.model(
  'TranscriptSegment',
  new Schema({
    transcriptId: { type: Schema.Types.ObjectId, ref: 'Transcript', required: true, index: true },
    speaker: String,
    text: String,
    startMs: Number,
    endMs: Number,
  }),
);

export const MeetingSummary = mongoose.model(
  'MeetingSummary',
  new Schema(
    {
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
      status: { type: String, default: 'IDLE' },
      model: String,
      promptVersion: { type: String, default: 'v1' },
      generatedAt: Date,
      source: { type: String, enum: ['AI', 'MANUAL'], default: 'AI' },
      executiveSummary: String,
      detailedSummary: String,
      summary: String,
      keyPoints: [String],
      questionsRaised: [String],
      followUpPoints: [String],
      participantsMentioned: [String],
      topicsDiscussed: [String],
    },
    { timestamps: true },
  ),
);

export const ActionItem = mongoose.model(
  'ActionItem',
  new Schema(
    {
      organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', index: true },
      title: { type: String, required: true },
      description: String,
      assigneeId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
      createdById: { type: Schema.Types.ObjectId, ref: 'User' },
      priority: { type: String, default: 'MEDIUM' },
      status: { type: String, default: 'TODO' },
      dueDate: Date,
      source: { type: String, enum: ['AI', 'MANUAL'], default: 'MANUAL' },
    },
    { timestamps: true },
  ),
);

export const Decision = mongoose.model(
  'Decision',
  new Schema(
    {
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
      title: { type: String, required: true },
      explanation: String,
      participantIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      timestamp: Date,
      confidence: Number,
      source: { type: String, enum: ['AI', 'MANUAL'], default: 'AI' },
    },
    { timestamps: true },
  ),
);

export const TaskComment = mongoose.model(
  'TaskComment',
  new Schema(
    {
      taskId: { type: Schema.Types.ObjectId, ref: 'ActionItem', required: true, index: true },
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      body: { type: String, required: true },
    },
    { timestamps: true },
  ),
);

export const Notification = mongoose.model(
  'Notification',
  new Schema(
    {
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      type: { type: String, required: true },
      title: String,
      body: String,
      read: { type: Boolean, default: false },
      data: Schema.Types.Mixed,
    },
    { timestamps: true },
  ),
);

export const Invitation = mongoose.model(
  'Invitation',
  new Schema(
    {
      organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
      email: { type: String, required: true, lowercase: true },
      role: { type: String, default: 'MEMBER' },
      token: { type: String, required: true, unique: true },
      status: { type: String, default: 'PENDING' },
      invitedById: { type: Schema.Types.ObjectId, ref: 'User' },
      expiresAt: { type: Date, required: true },
    },
    { timestamps: true },
  ),
);

export const Recording = mongoose.model(
  'Recording',
  new Schema(
    {
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
      url: String,
      durationSeconds: Number,
      fileSize: Number,
      status: { type: String, default: 'PENDING' },
    },
    { timestamps: true },
  ),
);

export const FileObject = mongoose.model(
  'File',
  new Schema(
    {
      organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
      meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting' },
      ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      filename: String,
      mimeType: String,
      size: Number,
      url: String,
      storageKey: String,
      provider: String,
    },
    { timestamps: true },
  ),
);

export const AuditLog = mongoose.model(
  'AuditLog',
  new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
    action: { type: String, required: true, index: true },
    resource: String,
    resourceId: String,
    ip: String,
    createdAt: { type: Date, default: Date.now },
  }),
);
