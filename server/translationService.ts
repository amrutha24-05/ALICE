import {
  SUPPORTED_LANGUAGES,
  resolveSupportedLanguage,
  type SupportedLanguage,
} from './languages.ts';
import {
  geminiTranslationProvider,
  TranslationError,
} from './providers/geminiProvider.ts';

export interface TranslationProvider {
  id: string;
  model: string;
  isConfigured: () => boolean;
  translate: (params: {
    text: string;
    source: SupportedLanguage;
    target: SupportedLanguage;
    timeoutMs?: number;
  }) => Promise<{
    translatedText: string;
    provider: string;
    model: string;
  }>;
}

const PROVIDERS: Record<string, TranslationProvider> = {
  gemini: geminiTranslationProvider,
};

function getActiveProvider(): TranslationProvider {
  const configuredName = (process.env.TRANSLATION_PROVIDER || 'gemini')
    .trim()
    .toLowerCase();
  return PROVIDERS[configuredName] || geminiTranslationProvider;
}

export function getTranslationStatus() {
  const provider = getActiveProvider();
  return {
    configured: provider.isConfigured(),
    provider: provider.id,
    model: provider.model,
    supportedLanguages: SUPPORTED_LANGUAGES.map((lang) => ({
      code: lang.code,
      locale: lang.locale,
      name: lang.name,
      nativeName: lang.nativeName,
    })),
  };
}

export async function translateMessage(payload: {
  text?: unknown;
  sourceLanguage?: unknown;
  targetLanguage?: unknown;
}) {
  if (typeof payload?.text !== 'string') {
    throw new TranslationError(
      'EMPTY_TEXT',
      'Please enter a message to translate.',
      400
    );
  }

  const text = payload.text.trim();
  if (!text) {
    throw new TranslationError(
      'EMPTY_TEXT',
      'Please enter a message before translating.',
      400
    );
  }

  if (text.length > 1000) {
    throw new TranslationError(
      'TEXT_TOO_LONG',
      'Message exceeds the 1,000-character translation limit. Please shorten your message.',
      400
    );
  }

  const source = resolveSupportedLanguage(payload.sourceLanguage);
  if (!source) {
    throw new TranslationError(
      'UNSUPPORTED_LANGUAGE',
      'The selected source language is not supported.',
      400
    );
  }

  const target = resolveSupportedLanguage(payload.targetLanguage);
  if (!target) {
    throw new TranslationError(
      'UNSUPPORTED_LANGUAGE',
      'The selected target language is not supported.',
      400
    );
  }

  if (source.code === target.code) {
    return {
      translatedText: text,
      sourceLanguage: source,
      targetLanguage: target,
      provider: 'same-language',
      model: 'none',
      sameLanguage: true,
    };
  }

  const provider = getActiveProvider();
  const result = await provider.translate({ text, source, target });

  return {
    translatedText: result.translatedText,
    sourceLanguage: source,
    targetLanguage: target,
    provider: result.provider,
    model: result.model,
    sameLanguage: false,
  };
}

export { TranslationError };
