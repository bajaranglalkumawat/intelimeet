import { env } from '../../config/env.js';
import { AiError } from '../../utils/errors.js';
import OpenAI, { toFile } from 'openai';
import { logger } from '../../utils/logger.js';

export interface TranscriptionProvider {
  transcribe(file: { buffer: Buffer; originalname: string; mimetype: string }): Promise<string>;
}

class OpenAIWhisperProvider implements TranscriptionProvider {
  async transcribe(file: { buffer: Buffer; originalname: string; mimetype: string }): Promise<string> {
    if (!env.OPENAI_API_KEY) {
      throw new AiError(
        'Transcription is not configured. Set OPENAI_API_KEY.',
        'AI_NOT_CONFIGURED',
      );
    }
    try {
      const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
      const result = await client.audio.transcriptions.create({
        file: await toFile(file.buffer, file.originalname, { type: file.mimetype }),
        model: 'whisper-1',
      });
      return result.text;
    } catch (error) {
      logger.error({ event: 'transcription_failed', error: String(error) });
      throw new AiError('Audio transcription failed', 'TRANSCRIPTION_FAILED');
    }
  }
}

class MockTranscriptionProvider implements TranscriptionProvider {
  async transcribe(): Promise<string> {
    return '[MOCK TRANSCRIPT] Transcription is disabled in mock provider mode.';
  }
}

export function getTranscriptionProvider(): TranscriptionProvider {
  if (env.TRANSCRIPTION_PROVIDER === 'mock') {
    return new MockTranscriptionProvider();
  }
  if (env.TRANSCRIPTION_PROVIDER !== 'openai') {
    throw new AiError(`Transcription provider "${env.TRANSCRIPTION_PROVIDER}" is not implemented`, 'TRANSCRIPTION_PROVIDER_UNSUPPORTED');
  }
  return new OpenAIWhisperProvider();
}
