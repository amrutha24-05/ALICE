import { getLanguageByCode, TRAVEL_LANGUAGES } from '../data/languages.js';
import { findPresetTranslation } from '../data/presetTranslations.js';

const SUPPORTED_CODES = new Set(TRAVEL_LANGUAGES.map((l) => l.code));

export class ClientTranslationError extends Error {
  constructor({ code, state, message }) {
    super(message);
    this.name = 'ClientTranslationError';
    this.code = code;
    this.state = state;
  }
}

function mapCodeToUiState(code) {
  switch (code) {
    case 'API_KEY_MISSING':
    case 'API_KEY_INVALID':
      return 'api-key-missing';
    case 'NO_INTERNET':
      return 'no-internet';
    case 'PROVIDER_UNAVAILABLE':
    case 'RATE_LIMITED':
      return 'provider-unavailable';
    default:
      return 'failed';
  }
}

function buildPresetFallbackResult({ text, sourceLanguage, targetLanguage }) {
  const preset = findPresetTranslation({ text, sourceLanguage, targetLanguage });
  if (!preset) {
    return null;
  }

  return {
    translatedText: preset.translatedText,
    sourceLanguage: getLanguageByCode(sourceLanguage),
    targetLanguage: getLanguageByCode(targetLanguage),
    provider: 'preset-phrasebook',
    model: 'offline-preset',
    sameLanguage: false,
    isPresetFallback: true,
  };
}

export async function fetchTranslationStatus() {
  try {
    const response = await fetch('/api/translation/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return null;
    }
    return await response.json();
  } catch {
    return null;
  }
}

export async function requestTranslation({
  text,
  sourceLanguage,
  targetLanguage,
  signal,
}) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) {
    throw new ClientTranslationError({
      code: 'EMPTY_TEXT',
      state: 'failed',
      message: 'Please enter or dictate a message before translating.',
    });
  }

  if (!SUPPORTED_CODES.has(sourceLanguage) || !SUPPORTED_CODES.has(targetLanguage)) {
    throw new ClientTranslationError({
      code: 'UNSUPPORTED_LANGUAGE',
      state: 'failed',
      message: 'One of the selected languages is not supported for translation.',
    });
  }

  if (sourceLanguage === targetLanguage) {
    return {
      translatedText: trimmed,
      sourceLanguage: getLanguageByCode(sourceLanguage),
      targetLanguage: getLanguageByCode(targetLanguage),
      provider: 'same-language',
      model: 'none',
      sameLanguage: true,
      isPresetFallback: false,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const presetResult = buildPresetFallbackResult({
      text: trimmed,
      sourceLanguage,
      targetLanguage,
    });
    if (presetResult) {
      return presetResult;
    }

    throw new ClientTranslationError({
      code: 'NO_INTERNET',
      state: 'no-internet',
      message:
        'No internet connection detected. Use ALICE preset phrasebook phrases offline, or reconnect to translate custom sentences.',
    });
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 28000);

  const handleExternalAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new ClientTranslationError({
        code: 'ABORTED',
        state: 'idle',
        message: 'Translation request was cancelled.',
      });
    }
    signal.addEventListener('abort', handleExternalAbort);
  }

  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        text: trimmed,
        sourceLanguage,
        targetLanguage,
      }),
      signal: timeoutController.signal,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const code =
        data?.code ||
        (response.status >= 500 ? 'PROVIDER_UNAVAILABLE' : 'TRANSLATION_FAILED');

      if (
        code === 'API_KEY_MISSING' ||
        code === 'API_KEY_INVALID' ||
        code === 'PROVIDER_UNAVAILABLE' ||
        code === 'RATE_LIMITED'
      ) {
        const presetResult = buildPresetFallbackResult({
          text: trimmed,
          sourceLanguage,
          targetLanguage,
        });
        if (presetResult) {
          return presetResult;
        }
      }

      const message =
        data?.error ||
        'Translation service returned an error. Your original message is preserved; please retry or pick a preset phrase.';
      throw new ClientTranslationError({
        code,
        state: mapCodeToUiState(code),
        message,
      });
    }

    if (!data || typeof data.translatedText !== 'string' || !data.translatedText.trim()) {
      throw new ClientTranslationError({
        code: 'TRANSLATION_FAILED',
        state: 'failed',
        message: 'Translation response was empty. Please retry.',
      });
    }

    return {
      ...data,
      isPresetFallback: false,
    };
  } catch (err) {
    if (err instanceof ClientTranslationError) {
      throw err;
    }

    if (err?.name === 'AbortError' && signal?.aborted) {
      throw new ClientTranslationError({
        code: 'ABORTED',
        state: 'idle',
        message: 'Translation request was cancelled.',
      });
    }

    const presetResult = buildPresetFallbackResult({
      text: trimmed,
      sourceLanguage,
      targetLanguage,
    });
    if (presetResult) {
      return presetResult;
    }

    if (err?.name === 'AbortError') {
      throw new ClientTranslationError({
        code: 'PROVIDER_UNAVAILABLE',
        state: 'provider-unavailable',
        message:
          'Translation timed out while waiting for the provider. Your original message is preserved; try a preset phrase or retry.',
      });
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new ClientTranslationError({
        code: 'NO_INTERNET',
        state: 'no-internet',
        message:
          'No internet connection detected. Reconnect and retry, or use ALICE predefined phrases.',
      });
    }

    throw new ClientTranslationError({
      code: 'PROVIDER_UNAVAILABLE',
      state: 'provider-unavailable',
      message:
        'Could not reach the translation server. Please check your connection, retry, or use ALICE preset phrases.',
    });
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', handleExternalAbort);
    }
  }
}
