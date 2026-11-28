import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClientTranslationError,
  fetchTranslationStatus,
  requestTranslation,
} from '../services/translationService.js';

export function useTranslation() {
  const [status, setStatus] = useState('idle');
  const [translatedText, setTranslatedText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [providerInfo, setProviderInfo] = useState(null);
  const [lastRequest, setLastRequest] = useState(null);
  const [serviceConfigured, setServiceConfigured] = useState(null);

  const inFlightRef = useRef(false);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchTranslationStatus().then((info) => {
      if (active && info && typeof info.configured === 'boolean') {
        setServiceConfigured(info.configured);
      }
    });

    return () => {
      active = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      inFlightRef.current = false;
    };
  }, []);

  const translate = useCallback(async ({ text, sourceLanguage, targetLanguage }) => {
    if (inFlightRef.current) {
      return null;
    }

    const requestPayload = {
      text: typeof text === 'string' ? text : '',
      sourceLanguage,
      targetLanguage,
    };
    setLastRequest(requestPayload);

    inFlightRef.current = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setStatus('translating');
    setErrorMessage('');
    setErrorCode('');

    try {
      const result = await requestTranslation({
        ...requestPayload,
        signal: controller.signal,
      });

      setTranslatedText(result.translatedText);
      setProviderInfo({
        provider: result.provider,
        model: result.model,
        sameLanguage: Boolean(result.sameLanguage),
        isPresetFallback: Boolean(result.isPresetFallback),
        sourceLanguage: result.sourceLanguage,
        targetLanguage: result.targetLanguage,
      });
      setStatus('complete');
      return result;
    } catch (err) {
      if (err instanceof ClientTranslationError) {
        if (err.code === 'ABORTED') {
          setStatus('idle');
          return null;
        }
        setStatus(err.state || 'failed');
        setErrorCode(err.code);
        setErrorMessage(err.message);
        return null;
      }

      setStatus('failed');
      setErrorCode('TRANSLATION_FAILED');
      setErrorMessage(
        'Translation failed unexpectedly. Your original message is preserved; please retry.'
      );
      return null;
    } finally {
      inFlightRef.current = false;
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, []);

  const retry = useCallback(() => {
    if (!lastRequest || inFlightRef.current) {
      return Promise.resolve(null);
    }
    return translate(lastRequest);
  }, [lastRequest, translate]);

  const reset = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    inFlightRef.current = false;
    setStatus('idle');
    setTranslatedText('');
    setErrorMessage('');
    setErrorCode('');
    setProviderInfo(null);
    setLastRequest(null);
  }, []);

  return {
    status,
    isTranslating: status === 'translating',
    translatedText,
    setTranslatedText,
    errorMessage,
    errorCode,
    providerInfo,
    lastRequest,
    serviceConfigured,
    translate,
    retry,
    reset,
  };
}
