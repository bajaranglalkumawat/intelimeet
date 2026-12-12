import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import type { EmailPayload, EmailProvider } from './EmailService.js';

export class SmtpEmailProvider implements EmailProvider {
  async send(payload: EmailPayload): Promise<void> {
    if (!env.EMAIL_HOST || !env.EMAIL_USER) {
      logger.info({ event: 'email_skipped_unconfigured', to: payload.to, subject: payload.subject });
      return;
    }
    const transporter = nodemailer.createTransport({
      host: env.EMAIL_HOST,
      port: env.EMAIL_PORT,
      auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASSWORD },
    });
    await transporter.sendMail({ from: env.EMAIL_FROM, ...payload });
  }
}
