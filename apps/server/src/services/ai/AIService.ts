import type { AiSummary } from '@intellmeet/shared';

export interface AIService {
  generateSummary(transcript: string): Promise<AiSummary>;
  extractActionItems(transcript: string): Promise<AiSummary['actionItems']>;
  extractDecisions(transcript: string): Promise<{ title: string; explanation: string; confidence: number }[]>;
  analyzeMeeting(transcript: string): Promise<AiSummary>;
  generateFollowUp(transcript: string): Promise<string[]>;
}

export const AI_PROMPT_VERSION = 'v1';
