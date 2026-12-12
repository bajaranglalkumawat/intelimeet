import type { AiSummary } from '@intellmeet/shared';
import { aiSummarySchema } from '@intellmeet/shared';
import type { AIService } from './AIService.js';

/** Development/test only. Clearly labeled mock — never used as fake production AI. */
export class MockAIService implements AIService {
  private labeled(transcript: string): AiSummary {
    return aiSummarySchema.parse({
      summary: `[MOCK PROVIDER] No live AI key. Transcript length: ${transcript.length} characters.`,
      executiveSummary: '[MOCK PROVIDER] Configure OPENAI_API_KEY for real summaries.',
      detailedSummary: transcript.slice(0, 400) || '[MOCK PROVIDER] Empty transcript.',
      keyPoints: ['[MOCK] Discussed collaboration workflow'],
      decisions: ['[MOCK] Continue using IntellMeet for standups'],
      actionItems: [
        {
          title: '[MOCK] Follow up with attendees',
          description: 'Replace mock AI with OpenAI in production.',
          priority: 'MEDIUM',
        },
      ],
      questionsRaised: ['[MOCK] When will production AI be enabled?'],
      followUpPoints: ['[MOCK] Set OPENAI_API_KEY'],
      participantsMentioned: [],
      topicsDiscussed: ['[MOCK] Platform setup'],
    });
  }

  async generateSummary(transcript: string) {
    return this.labeled(transcript);
  }
  async extractActionItems(transcript: string) {
    return this.labeled(transcript).actionItems;
  }
  async extractDecisions(transcript: string) {
    return this.labeled(transcript).decisions.map((title) => ({
      title,
      explanation: title,
      confidence: 0,
    }));
  }
  async analyzeMeeting(transcript: string) {
    return this.labeled(transcript);
  }
  async generateFollowUp(transcript: string) {
    return this.labeled(transcript).followUpPoints;
  }
}
