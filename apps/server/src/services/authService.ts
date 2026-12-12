import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type LoginInput,
  type RegisterInput,
} from '@intellmeet/shared';
import { User } from '../models/index.js';
import { AuthError, NotFoundError, ValidationAppError } from '../utils/errors.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from './tokenService.js';
import { sendMail } from './email/index.js';
import { audit } from './auditService.js';
import { env } from '../config/env.js';

export async function register(input: RegisterInput) {
  const data = registerSchema.parse(input);
  const existing = await User.findOne({ email: data.email.toLowerCase() });
  if (existing) throw new ValidationAppError('Email already registered');
  const passwordHash = await bcrypt.hash(data.password, 12);
  const emailVerifyToken = crypto.randomBytes(24).toString('hex');
  const user = await User.create({
    name: data.name,
    email: data.email.toLowerCase(),
    passwordHash,
    emailVerifyToken,
  });
  await sendMail({
    to: user.email,
    subject: 'Verify your IntellMeet account',
    html: `<p>Welcome to IntellMeet. Verify: ${env.FRONTEND_URL}/verify-email?token=${emailVerifyToken}</p>`,
  });
  await audit({ userId: String(user._id), action: 'USER_REGISTERED', resource: 'User', resourceId: String(user._id) });
  return issue(user.id, user.email, user.role, user.toJSON());
}

export async function login(input: LoginInput, ip?: string) {
  const data = loginSchema.parse(input);
  const user = await User.findOne({ email: data.email.toLowerCase() }).select('+passwordHash');
  if (!user) throw new AuthError('Invalid credentials', 'INVALID_CREDENTIALS');
  if (user.isDisabled) throw new AuthError('Account disabled', 'ACCOUNT_DISABLED');
  const ok = await bcrypt.compare(data.password, user.passwordHash);
  if (!ok) throw new AuthError('Invalid credentials', 'INVALID_CREDENTIALS');
  await audit({ userId: String(user._id), action: 'USER_LOGIN', resource: 'User', resourceId: String(user._id), ip });
  return issue(user.id, user.email, user.role, user.toJSON());
}

export function issue(id: string, email: string, role: typeof import('@intellmeet/shared').ROLES[keyof typeof import('@intellmeet/shared').ROLES], user: unknown) {
  const payload = { sub: id, email, role };
  return {
    user,
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

export function refresh(token: string) {
  const payload = verifyRefreshToken(token);
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

export async function forgotPassword(input: unknown) {
  const { email } = forgotPasswordSchema.parse(input);
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return;
  const token = crypto.randomBytes(24).toString('hex');
  user.resetPasswordToken = token;
  user.resetPasswordExpires = new Date(Date.now() + 1000 * 60 * 30);
  await user.save();
  await sendMail({
    to: user.email,
    subject: 'Reset your IntellMeet password',
    html: `<p>Reset link: ${env.FRONTEND_URL}/reset-password?token=${token}</p>`,
  });
}

export async function resetPassword(input: unknown) {
  const { token, password } = resetPasswordSchema.parse(input);
  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpires: { $gt: new Date() },
  });
  if (!user) throw new ValidationAppError('Invalid or expired reset token');
  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
}

export async function changePassword(userId: string, input: unknown) {
  const data = changePasswordSchema.parse(input);
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new NotFoundError('User not found');
  const ok = await bcrypt.compare(data.currentPassword, user.passwordHash);
  if (!ok) throw new AuthError('Current password is incorrect');
  user.passwordHash = await bcrypt.hash(data.newPassword, 12);
  await user.save();
}

export async function verifyEmail(token: string) {
  const user = await User.findOne({ emailVerifyToken: token });
  if (!user) throw new ValidationAppError('Invalid verification token');
  user.emailVerified = true;
  user.emailVerifyToken = undefined;
  await user.save();
}
