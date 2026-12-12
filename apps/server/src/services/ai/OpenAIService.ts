import OpenAI from 'openai';
import { aiSummarySchema, type AiSummary } from '@intellmeet/shared';
import { env } from '../../config/env.js';
import { AiError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import type { AIService } from './AIService.js';
import { AI_PROMPT_VERSION } from './AIService.js';

const SYSTEM = `You are IntellMeet meeting intelligence. Return ONLY valid JSON matching the schema.
Include summary, executiveSummary, detailedSummary, keyPoints, decisions, actionItems, questionsRaised, followUpPoints, participantsMentioned, topicsDiscussed.
Prompt version ${AI_PROMPT_VERSION}.`;

export class OpenAIService implements AIService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }

  private async complete(transcript: string): Promise<AiSummary> {
    if (!env.OPENAI_API_KEY) {
      throw new AiError(
        'OpenAI is not configured. Set OPENAI_API_KEY or AI_PROVIDER=mock for development.',
        'AI_NOT_CONFIGURED',
      );
    }
    try {
      const completion = await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: transcript.slice(0, 80_000) },
        ],
      });
      const raw = completion.choices[0]?.message?.content ?? '{}';
      return aiSummarySchema.parse(JSON.parse(raw));
    } catch (err) {
      logger.error({ event: 'ai_failed', message: String(err) });
      if (err instanceof AiError) throw err;
      throw new AiError();
    }
  }

  generateSummary(transcript: string) {
    return this.complete(transcript);
  }
  async extractActionItems(transcript: string) {
    return (await this.complete(transcript)).actionItems;
  }
  async extractDecisions(transcript: string) {
    const result = await this.complete(transcript);
    return result.decisions.map((title) => ({ title, explanation: title, confidence: 0.7 }));
  }
  analyzeMeeting(transcript: string) {
    return this.complete(transcript);
  }
  async generateFollowUp(transcript: string) {
    return (await this.complete(transcript)).followUpPoints;
  }
}
