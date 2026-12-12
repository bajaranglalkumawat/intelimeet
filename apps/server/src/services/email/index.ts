import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import type { EmailPayload, EmailProvider } from './EmailService.js';
import { SmtpEmailProvider } from './SmtpEmailProvider.js';

class MockEmailProvider implements EmailProvider {
  async send(payload: EmailPayload): Promise<void> {
    logger.info({ event: 'email_mock', to: payload.to, subject: payload.subject });
  }
}

export const emailProvider: EmailProvider =
  env.EMAIL_PROVIDER === 'mock' || env.NODE_ENV === 'test'
    ? new MockEmailProvider()
    : new SmtpEmailProvider();

export async function sendMail(payload: EmailPayload) {
  await emailProvider.send(payload);
}
