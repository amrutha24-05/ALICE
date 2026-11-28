import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { SupportedLanguage } from '../languages.ts';

export interface TranslationProviderRequest {
  text: string;
  source: SupportedLanguage;
  target: SupportedLanguage;
  timeoutMs?: number;
}

export interface TranslationProviderResult {
  translatedText: string;
  provider: string;
  model: string;
}

export class TranslationError extends Error {
  code: string;
  statusCode: number;

  constructor(code: string, message: string, statusCode = 500) {
    super(message);
    this.name = 'TranslationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const GEMINI_MODEL = 'gemini-4-hydrogen';

function getConfiguredApiKey(): string {
  return (process.env.GEMINI_API_KEY || '').trim();
}

function isRetryableError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 0;

  if (status >= 500 && status < 600) {
    return true;
  }
  return /ETIMEDOUT|ECONNRESET|ENOTFOUND|network|timeout|temporarily unavailable/i.test(
    message
  );
}

function mapGeminiError(err: unknown): TranslationError {
  if (err instanceof TranslationError) {
    return err;
  }

  const rawMessage = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 0;

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|invalid api key|unauthorized/i.test(
      rawMessage
    )
  ) {
    return new TranslationError(
      'API_KEY_INVALID',
      'The configured translation API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
      503
    );
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|rate limit|quota/i.test(rawMessage)) {
    return new TranslationError(
      'RATE_LIMITED',
      'Translation rate limit reached. Please wait a few moments and retry.',
      429
    );
  }

  if (
    status === 408 ||
    status === 504 ||
    /timeout|timed out|aborted/i.test(rawMessage)
  ) {
    return new TranslationError(
      'PROVIDER_UNAVAILABLE',
      'The translation service timed out. Please check your connection and retry.',
      504
    );
  }

  if (/ENOTFOUND|ECONNREFUSED|fetch failed|network/i.test(rawMessage)) {
    return new TranslationError(
      'PROVIDER_UNAVAILABLE',
      'Could not reach the translation provider. Please check internet connectivity and retry.',
      502
    );
  }

  return new TranslationError(
    'TRANSLATION_FAILED',
    'Translation failed due to an unexpected provider response. Your original message is preserved; please retry.',
    502
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new TranslationError('PROVIDER_UNAVAILABLE', 'Translation request timed out.', 504));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

export const geminiTranslationProvider = {
  id: 'gemini',
  model: GEMINI_MODEL,

  isConfigured(): boolean {
    const key = getConfiguredApiKey();
    return Boolean(key && key !== 'MY_GEMINI_API_KEY');
  },

  async translate({
    text,
    source,
    target,
    timeoutMs = 20000,
  }: TranslationProviderRequest): Promise<TranslationProviderResult> {
    if (!this.isConfigured()) {
      throw new TranslationError(
        'API_KEY_MISSING',
        'Translation is unavailable because GEMINI_API_KEY is not configured on the server. Predefined phrases and voice playback remain available.',
        503
      );
    }

    const ai = new GoogleGenAI({
      apiKey: getConfiguredApiKey(),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = [
      'You are ALICE, an accessible multilingual communication translator.',
      `Translate the user's message from ${source.name} (${source.locale}) into natural, polite, everyday ${target.name} (${target.locale}) written in ${target.scriptHint}.`,
      'Preserve the full meaning, urgency, and tone rather than translating word-for-word.',
      'For questions, keep them as natural questions. For medical or emergency phrases, prioritize immediate clarity.',
      'Do not add explanations, transliteration unless already part of the original, notes, or confidence scores.',
      'Return valid JSON matching the schema with only the translatedText string.',
    ].join(' ');

    const invoke = async () => {
      const response = await withTimeout(
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: `Source language: ${source.name} (${source.locale})\nTarget language: ${target.name} (${target.locale})\nMessage to translate:\n${text}`,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translatedText: {
                  type: Type.STRING,
                  description: `The natural translation in ${target.name} (${target.scriptHint}).`,
                },
              },
              required: ['translatedText'],
            },
          },
        }),
        timeoutMs
      );

      let rawJson = (response.text || '').trim();
      if (!rawJson) {
        throw new TranslationError(
          'TRANSLATION_FAILED',
          'The translation provider returned an empty response.',
          502
        );
      }

      if (rawJson.startsWith('```')) {
        rawJson = rawJson
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/, '')
          .trim();
      }

      let parsed: { translatedText?: unknown };
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        throw new TranslationError(
          'TRANSLATION_FAILED',
          'The translation provider returned an unreadable response format.',
          502
        );
      }

      const translatedText =
        typeof parsed.translatedText === 'string'
          ? parsed.translatedText.trim()
          : '';

      if (!translatedText) {
        throw new TranslationError(
          'TRANSLATION_FAILED',
          'The translation provider did not return translated text.',
          502
        );
      }

      return {
        translatedText,
        provider: this.id,
        model: this.model,
      };
    };

    try {
      return await invoke();
    } catch (firstErr) {
      if (isRetryableError(firstErr)) {
        try {
          return await invoke();
        } catch (retryErr) {
          throw mapGeminiError(retryErr);
        }
      }
      throw mapGeminiError(firstErr);
    }
  },
};
