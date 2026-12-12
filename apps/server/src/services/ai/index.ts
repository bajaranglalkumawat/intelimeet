import { env } from '../../config/env.js';
import type { AIService } from './AIService.js';
import { MockAIService } from './MockAIService.js';
import { OpenAIService } from './OpenAIService.js';

export function getAIService(): AIService {
  if (env.AI_PROVIDER === 'mock' || !env.OPENAI_API_KEY) {
    return new MockAIService();
  }
  return new OpenAIService();
}

export { AI_PROMPT_VERSION } from './AIService.js';
export type { AIService } from './AIService.js';
