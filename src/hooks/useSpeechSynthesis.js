import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLanguageByCode } from '../data/languages.js';

function normalizeLocale(lang) {
  return (lang || '').trim().replace(/_/g, '-').toLowerCase();
}

function getBaseLang(lang) {
  return normalizeLocale(lang).split('-')[0];
}

function isVoiceUsable(voice) {
  return Boolean(voice && voice.voiceURI && voice.lang);
}

function sortVoicesForDisplay(voices, targetLocale) {
  const normalizedTarget = normalizeLocale(targetLocale);
  const targetBase = getBaseLang(targetLocale);

  return [...voices].sort((a, b) => {
    const aNorm = normalizeLocale(a.lang);
    const bNorm = normalizeLocale(b.lang);
    const aExact = aNorm === normalizedTarget ? 0 : 1;
    const bExact = bNorm === normalizedTarget ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;

    const aBase = getBaseLang(a.lang) === targetBase ? 0 : 1;
    const bBase = getBaseLang(b.lang) === targetBase ? 0 : 1;
    if (aBase !== bBase) return aBase - bBase;

    const aEn = getBaseLang(a.lang) === 'en' ? 0 : 1;
    const bEn = getBaseLang(b.lang) === 'en' ? 0 : 1;
    if (aEn !== bEn) return aEn - bEn;

    return (a.lang || '').localeCompare(b.lang || '') || (a.name || '').localeCompare(b.name || '');
  });
}

function resolveVoiceMatch(voices, targetLocale, manualVoiceURI = '') {
  const usable = (voices || []).filter(isVoiceUsable);

  if (manualVoiceURI) {
    const manualVoice = usable.find((v) => v.voiceURI === manualVoiceURI);
    if (manualVoice) {
      return {
        voice: manualVoice,
        matchType: 'manual',
        hasLanguageMatch:
          getBaseLang(manualVoice.lang) === getBaseLang(targetLocale),
      };
    }
  }

  const normalizedTarget = normalizeLocale(targetLocale);
  const targetBase = getBaseLang(targetLocale);

  // 1. Exact locale match (e.g., te-IN / te_IN)
  const exactMatches = usable.filter(
    (v) => normalizeLocale(v.lang) === normalizedTarget
  );
  if (exactMatches.length > 0) {
    const preferred =
      exactMatches.find((v) => v.localService && v.default) ||
      exactMatches.find((v) => v.localService) ||
      exactMatches.find((v) => v.default) ||
      exactMatches[0];
    return { voice: preferred, matchType: 'exact', hasLanguageMatch: true };
  }

  // 2. Same base language code match (e.g., te, or en-US/en-GB for en-IN)
  const baseMatches = usable.filter(
    (v) => getBaseLang(v.lang) === targetBase
  );
  if (baseMatches.length > 0) {
    const preferred =
      baseMatches.find((v) => v.default) ||
      baseMatches.find((v) => v.localService) ||
      baseMatches[0];
    return { voice: preferred, matchType: 'base', hasLanguageMatch: true };
  }

  // 3. Never pick an arbitrary voices[0] (such as as-IN Assamese on Android).
  // Only expose an explicit browser/device default if one is genuinely flagged.
  const deviceDefault = usable.find((v) => v.default === true) || null;
  return {
    voice: deviceDefault,
    matchType: deviceDefault ? 'device-default' : 'none',
    hasLanguageMatch: false,
  };
}

function isMostlyAscii(text) {
  return /^[\x00-\x7F]*$/.test(text || '');
}

function mapSynthesisError(errorCode, targetLanguage, chosenVoice) {
  const voiceDesc = chosenVoice
    ? `"${chosenVoice.name}" (${chosenVoice.lang})`
    : `${targetLanguage.name} (${targetLanguage.locale})`;

  switch (errorCode) {
    case 'not-allowed':
      return 'Audio playback was blocked by your browser. Please tap Speak directly.';
    case 'audio-busy':
      return 'Your device audio channel is currently busy. Please pause other audio and try again.';
    case 'audio-hardware':
      return 'No working audio output was found. Please check your speaker or headphone connection.';
    case 'language-unavailable':
      return `${targetLanguage.name} (${targetLanguage.locale}) is not available in your device Text-to-Speech engine.`;
    case 'voice-unavailable':
      return `The voice ${voiceDesc} is unavailable on this device. Please select another voice below.`;
    case 'synthesis-unavailable':
      return 'Speech synthesis is unavailable on this device.';
    case 'network':
      return `A network connection is required to use ${voiceDesc}, but the request failed.`;
    case 'synthesis-failed':
      return `Could not play speech with ${voiceDesc}. Please check that your media volume is up and that the voice pack is downloaded in your device Text-to-Speech settings, or choose another voice below.`;
    default:
      return `Speech playback failed (${errorCode || 'unknown error'}) for ${voiceDesc}. Try selecting another available voice or check device audio.`;
  }
}

export function useSpeechSynthesis(selectedLanguageCode) {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';

  const [voices, setVoices] = useState([]);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [speechRate, setSpeechRateState] = useState(0.95);
  const [status, setStatus] = useState(isSupported ? 'idle' : 'unavailable');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastSuccessfulMessage, setLastSuccessfulMessage] = useState('');
  const [testResult, setTestResult] = useState({ state: 'idle', message: '' });

  const setSpeechRate = useCallback((nextRate) => {
    const num = Number(nextRate);
    if (!Number.isNaN(num) && num >= 0.6 && num <= 1.4) {
      setSpeechRateState(num);
    }
  }, []);

  const utteranceRef = useRef(null);
  const playbackTokenRef = useRef(0);
  const speakTimerRef = useRef(null);
  const watchdogTimerRef = useRef(null);
  const manualStopRef = useRef(false);
  const lastSuccessfulLanguageRef = useRef(null);

  const targetLanguage = getLanguageByCode(selectedLanguageCode);

  const clearTimers = useCallback(() => {
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (watchdogTimerRef.current) {
      clearInterval(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
  }, []);

  const readVoicesFromBrowser = useCallback(() => {
    if (!isSupported) {
      return [];
    }
    let available = [];
    try {
      available = window.speechSynthesis.getVoices() || [];
    } catch {
      available = [];
    }
    if (available.length > 0) {
      setVoices(available);
      setVoicesLoaded(true);
    }
    return available;
  }, [isSupported]);

  useEffect(() => {
    if (!isSupported) {
      setStatus('unavailable');
      return undefined;
    }

    const synth = window.speechSynthesis;

    const handleVoicesChanged = () => {
      try {
        const available = synth.getVoices() || [];
        setVoices(available);
        setVoicesLoaded(true);
      } catch {
        setVoicesLoaded(true);
      }
    };

    handleVoicesChanged();

    const hasEventTarget =
      typeof synth.addEventListener === 'function' &&
      typeof synth.removeEventListener === 'function';

    if (hasEventTarget) {
      synth.addEventListener('voiceschanged', handleVoicesChanged);
    } else if ('onvoiceschanged' in synth) {
      synth.onvoiceschanged = handleVoicesChanged;
    }

    // Fallback polls for Android Chrome/WebView where voiceschanged can be delayed or missed
    const poll1 = setTimeout(handleVoicesChanged, 200);
    const poll2 = setTimeout(() => {
      handleVoicesChanged();
      setVoicesLoaded(true);
    }, 800);

    return () => {
      clearTimeout(poll1);
      clearTimeout(poll2);
      clearTimers();
      if (hasEventTarget) {
        synth.removeEventListener('voiceschanged', handleVoicesChanged);
      } else if ('onvoiceschanged' in synth && synth.onvoiceschanged === handleVoicesChanged) {
        synth.onvoiceschanged = null;
      }
      playbackTokenRef.current += 1;
      manualStopRef.current = true;
      try {
        if (synth.speaking || synth.pending) {
          synth.cancel();
        }
      } catch {
        // Ignore cleanup errors on restricted browsers
      }
      utteranceRef.current = null;
    };
  }, [isSupported, clearTimers]);

  // Reset manual voice override & test feedback when language preference changes
  useEffect(() => {
    setSelectedVoiceURI('');
    setTestResult({ state: 'idle', message: '' });
    setErrorMessage('');
    if (isSupported && status !== 'speaking') {
      setStatus('idle');
    }
  }, [selectedLanguageCode, isSupported]); // eslint-disable-line react-hooks/exhaustive-deps

  const sortedVoices = useMemo(
    () => sortVoicesForDisplay(voices, targetLanguage.locale),
    [voices, targetLanguage.locale]
  );

  const resolution = useMemo(
    () => resolveVoiceMatch(voices, targetLanguage.locale, selectedVoiceURI),
    [voices, targetLanguage.locale, selectedVoiceURI]
  );

  const activeVoice = resolution.voice;
  const hasNativeOrBaseMatch = resolution.hasLanguageMatch;

  const voiceWarning = useMemo(() => {
    if (!isSupported) {
      return 'Text-to-speech is not supported in this browser. You can still type and display messages on screen.';
    }
    if (!voicesLoaded) {
      return '';
    }
    if (voices.length === 0) {
      return `No speech voices were reported by this browser yet for ${targetLanguage.name} (${targetLanguage.locale}).`;
    }
    if (resolution.matchType === 'manual' && activeVoice) {
      if (!resolution.hasLanguageMatch) {
        return `No native ${targetLanguage.name} (${targetLanguage.locale}) voice is selected. Using your chosen voice "${activeVoice.name}" (${activeVoice.lang}).`;
      }
      return '';
    }
    if (resolution.matchType === 'base' && activeVoice) {
      return `Exact ${targetLanguage.locale} voice was not found; using matching ${targetLanguage.name} voice "${activeVoice.name}" (${activeVoice.lang}).`;
    }
    if (resolution.matchType === 'device-default' && activeVoice) {
      return `No ${targetLanguage.name} (${targetLanguage.locale}) voice was found on this device. Your device default voice is "${activeVoice.name}" (${activeVoice.lang}). Select an available voice below or install ${targetLanguage.name} in device Text-to-Speech settings.`;
    }
    if (resolution.matchType === 'none') {
      return `No ${targetLanguage.name} (${targetLanguage.locale}) voice is available on this device. Select an available voice below or install ${targetLanguage.name} voice data in your device Text-to-Speech settings.`;
    }
    return '';
  }, [
    isSupported,
    voicesLoaded,
    voices.length,
    resolution.matchType,
    resolution.hasLanguageMatch,
    activeVoice,
    targetLanguage.name,
    targetLanguage.locale,
  ]);

  const stop = useCallback(() => {
    if (!isSupported) {
      return;
    }
    clearTimers();
    playbackTokenRef.current += 1;
    manualStopRef.current = true;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setStatus('stopped');
  }, [isSupported, clearTimers]);

  const startUtterance = useCallback(
    ({ text, chosenVoice, langCode, isTest = false, onComplete }) => {
      const synth = window.speechSynthesis;
      clearTimers();

      const token = ++playbackTokenRef.current;
      manualStopRef.current = false;

      const dispatchSpeak = () => {
        if (playbackTokenRef.current !== token) {
          return;
        }

        if (synth.paused) {
          synth.resume();
        }

        const utterance = new window.SpeechSynthesisUtterance(text);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
          utterance.lang = chosenVoice.lang;
        } else {
          utterance.lang = langCode;
        }
        utterance.rate = speechRate;
        utterance.pitch = 1.0;

        let started = false;
        setErrorMessage('');
        setStatus('speaking');

        if (isTest) {
          setTestResult({
            state: 'testing',
            message: chosenVoice
              ? `Testing voice "${chosenVoice.name}" (${chosenVoice.lang})...`
              : `Testing ${targetLanguage.name} (${langCode})...`,
          });
        }

        utterance.onstart = () => {
          if (playbackTokenRef.current !== token) return;
          started = true;
          setStatus('speaking');
          if (!isTest) {
            setLastSuccessfulMessage(text);
          }

          // Android Chrome safety watchdog: reset state if browser ends silently without firing onend
          let startedAt = Date.now();
          watchdogTimerRef.current = setInterval(() => {
            if (playbackTokenRef.current !== token) {
              clearInterval(watchdogTimerRef.current);
              watchdogTimerRef.current = null;
              return;
            }
            if (
              Date.now() - startedAt > 600 &&
              !synth.speaking &&
              !synth.pending
            ) {
              clearInterval(watchdogTimerRef.current);
              watchdogTimerRef.current = null;
              utteranceRef.current = null;
              setStatus('idle');
              if (isTest) {
                setTestResult({
                  state: 'success',
                  message: chosenVoice
                    ? `Test succeeded using "${chosenVoice.name}" (${chosenVoice.lang}).`
                    : `Test succeeded for ${targetLanguage.name} (${langCode}).`,
                });
              }
              if (onComplete) onComplete(true);
            }
          }, 400);
        };

        utterance.onend = () => {
          if (playbackTokenRef.current !== token) return;
          clearTimers();
          utteranceRef.current = null;
          setStatus('idle');
          if (!isTest && !started) {
            setLastSuccessfulMessage(text);
          }
          if (isTest) {
            setTestResult({
              state: 'success',
              message: chosenVoice
                ? `Test succeeded using "${chosenVoice.name}" (${chosenVoice.lang}).`
                : `Test succeeded for ${targetLanguage.name} (${langCode}).`,
            });
          }
          if (onComplete) onComplete(true);
        };

        utterance.onerror = (event) => {
          if (playbackTokenRef.current !== token) return;
          clearTimers();
          utteranceRef.current = null;

          if (
            manualStopRef.current ||
            event.error === 'canceled' ||
            event.error === 'interrupted'
          ) {
            setStatus('stopped');
            setErrorMessage('Speech playback was cancelled.');
            if (isTest) {
              setTestResult({
                state: 'idle',
                message: 'Voice test was cancelled.',
              });
            }
            if (onComplete) onComplete(false);
            return;
          }

          const friendlyError = mapSynthesisError(
            event.error,
            targetLanguage,
            chosenVoice
          );
          setStatus('error');
          setErrorMessage(friendlyError);
          if (isTest) {
            setTestResult({
              state: 'error',
              message: `Test failed: ${friendlyError}`,
            });
          }
          if (onComplete) onComplete(false);
        };

        utteranceRef.current = utterance;
        synth.speak(utterance);
      };

      // On Android Chrome, calling cancel() when nothing is speaking can break the next speak(),
      // and calling speak() synchronously in the same tick after cancel() can cancel the new utterance.
      if (synth.speaking || synth.pending) {
        manualStopRef.current = true;
        synth.cancel();
        manualStopRef.current = false;
        speakTimerRef.current = setTimeout(dispatchSpeak, 60);
      } else {
        dispatchSpeak();
      }
    },
    [clearTimers, targetLanguage, speechRate]
  );

  const speak = useCallback(
    (rawText, overrideLanguageCode = null) => {
      const text = (rawText || '').trim();
      if (!text) {
        setStatus('error');
        setErrorMessage(
          'Your message is empty. Please type a message or choose a phrase first.'
        );
        return false;
      }

      if (!isSupported) {
        setStatus('unavailable');
        setErrorMessage(
          'Text-to-speech is not supported in this browser. You can still show your message on screen.'
        );
        return false;
      }

      const effectiveLanguage = overrideLanguageCode
        ? getLanguageByCode(overrideLanguageCode)
        : targetLanguage;
      const useManualOverride =
        !overrideLanguageCode || overrideLanguageCode === selectedLanguageCode
          ? selectedVoiceURI
          : '';

      // Refresh voices synchronously on click to avoid initial empty-voices race conditions
      const freshVoices = readVoicesFromBrowser();
      const currentList = freshVoices.length > 0 ? freshVoices : voices;
      const latestResolution = resolveVoiceMatch(
        currentList,
        effectiveLanguage.locale,
        useManualOverride
      );

      if (latestResolution.matchType === 'manual' && latestResolution.voice) {
        lastSuccessfulLanguageRef.current = effectiveLanguage.code;
        startUtterance({
          text,
          chosenVoice: latestResolution.voice,
          langCode: latestResolution.voice.lang,
        });
        return true;
      }

      if (latestResolution.hasLanguageMatch && latestResolution.voice) {
        lastSuccessfulLanguageRef.current = effectiveLanguage.code;
        startUtterance({
          text,
          chosenVoice: latestResolution.voice,
          langCode: latestResolution.voice.lang,
        });
        return true;
      }

      // Requested language voice is NOT available:
      // Only fall back to explicit device default if text is ASCII/English and deviceDefault supports it
      if (
        latestResolution.matchType === 'device-default' &&
        latestResolution.voice &&
        isMostlyAscii(text) &&
        getBaseLang(latestResolution.voice.lang) === 'en'
      ) {
        lastSuccessfulLanguageRef.current = effectiveLanguage.code;
        startUtterance({
          text,
          chosenVoice: latestResolution.voice,
          langCode: latestResolution.voice.lang,
        });
        return true;
      }

      setStatus('unavailable');
      setErrorMessage(
        `No ${effectiveLanguage.name} (${effectiveLanguage.locale}) voice is installed on this device. Please select an available voice or install ${effectiveLanguage.name} in your device Text-to-Speech settings.`
      );
      return false;
    },
    [
      isSupported,
      readVoicesFromBrowser,
      voices,
      targetLanguage,
      selectedLanguageCode,
      selectedVoiceURI,
      startUtterance,
    ]
  );

  const replay = useCallback(() => {
    if (!lastSuccessfulMessage) {
      setErrorMessage(
        'No previously spoken message to replay yet. Tap Speak first.'
      );
      return false;
    }
    return speak(lastSuccessfulMessage, lastSuccessfulLanguageRef.current);
  }, [lastSuccessfulMessage, speak]);

  const testVoice = useCallback(() => {
    if (!isSupported) {
      const msg = 'Text-to-speech is unsupported in this browser.';
      setStatus('unavailable');
      setTestResult({ state: 'error', message: msg });
      return false;
    }

    const freshVoices = readVoicesFromBrowser();
    const currentList = freshVoices.length > 0 ? freshVoices : voices;
    const latestResolution = resolveVoiceMatch(
      currentList,
      targetLanguage.locale,
      selectedVoiceURI
    );

    if (latestResolution.matchType === 'manual' && latestResolution.voice) {
      const chosen = latestResolution.voice;
      const chosenLangObj = getLanguageByCode(getBaseLang(chosen.lang));
      const phraseToSpeak =
        getBaseLang(chosen.lang) === targetLanguage.code
          ? targetLanguage.testPhrase
          : getBaseLang(chosen.lang) === 'en'
            ? `Testing ${chosen.name} voice output for ALICE.`
            : chosenLangObj && getBaseLang(chosenLangObj.locale) === getBaseLang(chosen.lang)
              ? chosenLangObj.testPhrase
              : `Testing ${chosen.name}.`;

      startUtterance({
        text: phraseToSpeak,
        chosenVoice: chosen,
        langCode: chosen.lang,
        isTest: true,
      });
      return true;
    }

    if (latestResolution.hasLanguageMatch && latestResolution.voice) {
      startUtterance({
        text: targetLanguage.testPhrase,
        chosenVoice: latestResolution.voice,
        langCode: latestResolution.voice.lang,
        isTest: true,
      });
      return true;
    }

    const unavailableMsg = `No ${targetLanguage.name} (${targetLanguage.locale}) voice is available on this device. Select another voice from the dropdown to test it, or download ${targetLanguage.name} in your device Text-to-Speech settings.`;
    setStatus('unavailable');
    setErrorMessage(unavailableMsg);
    setTestResult({
      state: 'error',
      message: unavailableMsg,
    });
    return false;
  }, [
    isSupported,
    readVoicesFromBrowser,
    voices,
    targetLanguage,
    selectedVoiceURI,
    startUtterance,
  ]);

  const resetStatus = useCallback(() => {
    setErrorMessage('');
    setTestResult({ state: 'idle', message: '' });
    if (isSupported && status !== 'speaking') {
      setStatus('idle');
    }
  }, [isSupported, status]);

  return {
    isSupported,
    status,
    isSpeaking: status === 'speaking',
    voices: sortedVoices,
    voicesLoaded,
    activeVoice,
    hasNativeOrBaseMatch,
    selectedVoiceURI,
    setSelectedVoiceURI,
    speechRate,
    setSpeechRate,
    voiceWarning,
    errorMessage,
    lastSuccessfulMessage,
    testResult,
    speak,
    stop,
    replay,
    testVoice,
    resetStatus,
  };
}
