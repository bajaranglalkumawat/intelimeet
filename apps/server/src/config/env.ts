import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: new URL('../../../../.env', import.meta.url) });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/intellmeet'),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev-access-secret-change-me-32'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev-refresh-secret-change-me-32'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  COOKIE_SECURE: z.enum(['true', 'false']).transform((value) => value === 'true').default('false'),
  OPENAI_API_KEY: z.string().optional().default(''),
  AI_PROVIDER: z.enum(['openai', 'mock']).default('openai'),
  TRANSCRIPTION_PROVIDER: z.enum(['openai', 'deepgram', 'assemblyai', 'mock']).default('openai'),
  STORAGE_PROVIDER: z.enum(['cloudinary', 's3']).default('cloudinary'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  AWS_ACCESS_KEY_ID: z.string().optional().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(''),
  AWS_REGION: z.string().optional().default('us-east-1'),
  AWS_BUCKET_NAME: z.string().optional().default(''),
  STUN_SERVER: z.string().default('stun:stun.l.google.com:19302'),
  TURN_SERVER: z.string().optional().default(''),
  TURN_SHARED_SECRET: z.string().optional().default(''),
  EMAIL_PROVIDER: z.enum(['smtp', 'mock']).default('smtp'),
  EMAIL_HOST: z.string().optional().default(''),
  EMAIL_PORT: z.coerce.number().default(587),
  EMAIL_USER: z.string().optional().default(''),
  EMAIL_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('IntellMeet <noreply@intellmeet.local>'),
  LOG_LEVEL: z.string().default('info'),
}).superRefine((values, context) => {
  if (values.NODE_ENV !== 'production') return;

  const required = [
    ['JWT_ACCESS_SECRET', values.JWT_ACCESS_SECRET],
    ['JWT_REFRESH_SECRET', values.JWT_REFRESH_SECRET],
    ['FRONTEND_URL', values.FRONTEND_URL],
  ] as const;
  for (const [name, value] of required) {
    const isSecret = name === 'JWT_ACCESS_SECRET' || name === 'JWT_REFRESH_SECRET';
    if (
      !value ||
      (isSecret && value.length < 32) ||
      value.startsWith('dev-') ||
      value === 'http://localhost:5173'
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [name],
        message: isSecret
          ? `${name} must be a production secret with at least 32 characters`
          : `${name} must be configured for production`,
      });
    }
  }
  if (/localhost|127\.0\.0\.1/.test(values.MONGODB_URI)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['MONGODB_URI'], message: 'MONGODB_URI must point to a production database' });
  }
  if (!values.FRONTEND_URL.startsWith('https://')) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['FRONTEND_URL'], message: 'FRONTEND_URL must use HTTPS in production' });
  }
  if (values.JWT_ACCESS_SECRET === values.JWT_REFRESH_SECRET) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['JWT_REFRESH_SECRET'],
      message: 'Access and refresh token secrets must be different in production',
    });
  }
  if (!values.COOKIE_SECURE) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['COOKIE_SECURE'], message: 'COOKIE_SECURE must be true in production' });
  }
  if (values.TURN_SERVER && !values.TURN_SHARED_SECRET) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['TURN_SHARED_SECRET'],
      message: 'TURN_SHARED_SECRET is required when TURN_SERVER is configured',
    });
  }
  if (values.AI_PROVIDER === 'mock') {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['AI_PROVIDER'], message: 'Mock AI is not allowed in production' });
  }
  if (values.AI_PROVIDER === 'openai' && !values.OPENAI_API_KEY) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['OPENAI_API_KEY'], message: 'OPENAI_API_KEY is required for production AI' });
  }
  if (values.TRANSCRIPTION_PROVIDER === 'mock') {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['TRANSCRIPTION_PROVIDER'],
      message: 'Mock transcription is not allowed in production',
    });
  }
  if (values.TRANSCRIPTION_PROVIDER === 'openai' && !values.OPENAI_API_KEY) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['OPENAI_API_KEY'],
      message: 'OPENAI_API_KEY is required for production transcription',
    });
  }
  if (!['openai', 'mock'].includes(values.TRANSCRIPTION_PROVIDER)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['TRANSCRIPTION_PROVIDER'],
      message: `Transcription provider "${values.TRANSCRIPTION_PROVIDER}" is not implemented`,
    });
  }
  if (values.STORAGE_PROVIDER === 'cloudinary') {
    for (const [name, value] of [
      ['CLOUDINARY_CLOUD_NAME', values.CLOUDINARY_CLOUD_NAME],
      ['CLOUDINARY_API_KEY', values.CLOUDINARY_API_KEY],
      ['CLOUDINARY_API_SECRET', values.CLOUDINARY_API_SECRET],
    ] as const) {
      if (!value) context.addIssue({ code: z.ZodIssueCode.custom, path: [name], message: `${name} is required for production storage` });
    }
  } else {
    for (const [name, value] of [
      ['AWS_ACCESS_KEY_ID', values.AWS_ACCESS_KEY_ID],
      ['AWS_SECRET_ACCESS_KEY', values.AWS_SECRET_ACCESS_KEY],
      ['AWS_BUCKET_NAME', values.AWS_BUCKET_NAME],
    ] as const) {
      if (!value) context.addIssue({ code: z.ZodIssueCode.custom, path: [name], message: `${name} is required for production storage` });
    }
  }
  if (values.EMAIL_PROVIDER === 'mock') {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['EMAIL_PROVIDER'], message: 'Mock email is not allowed in production' });
  }
  if (!values.EMAIL_HOST || !values.EMAIL_USER || !values.EMAIL_PASSWORD) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['EMAIL_HOST'], message: 'SMTP host, user and password are required in production' });
  }
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;
