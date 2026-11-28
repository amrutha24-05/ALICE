import { useCallback, useEffect, useRef, useState } from 'react';
import { getLanguageByCode } from '../data/languages.js';
import { getFriendlySpeechRecognitionError } from '../utils/errorMessages.js';

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function useSpeechRecognition(selectedLanguageCode, { onTranscript } = {}) {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  const isSupported = Boolean(RecognitionCtor);

  const [status, setStatus] = useState(isSupported ? 'idle' : 'unavailable');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastRecognizedText, setLastRecognizedText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const recognitionRef = useRef(null);
  const isActiveSessionRef = useRef(false);
  const manualStopRef = useRef(false);
  const receivedFinalResultRef = useRef(false);
  const hadErrorRef = useRef(false);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const targetLanguage = getLanguageByCode(selectedLanguageCode);

  const cleanupRecognition = useCallback((abort = true) => {
    const instance = recognitionRef.current;
    isActiveSessionRef.current = false;
    if (instance) {
      instance.onstart = null;
      instance.onaudiostart = null;
      instance.onspeechend = null;
      instance.onresult = null;
      instance.onerror = null;
      instance.onend = null;
      try {
        if (abort) {
          instance.abort();
        } else {
          instance.stop();
        }
      } catch {
        // Ignore already-stopped instance errors
      }
      recognitionRef.current = null;
    }
  }, []);

  // Cleanup on unmount so microphone is never left open on navigation
  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      cleanupRecognition(true);
    };
  }, [cleanupRecognition]);

  // Stop active listening cleanly if language changes mid-session
  useEffect(() => {
    if (recognitionRef.current || isActiveSessionRef.current) {
      manualStopRef.current = true;
      cleanupRecognition(true);
      setInterimTranscript('');
      setStatus(isSupported ? 'idle' : 'unavailable');
    }
  }, [selectedLanguageCode, isSupported, cleanupRecognition]);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setStatus('unavailable');
      setErrorMessage(
        'Speech recognition is unavailable in this browser. You can still type your message or use predefined phrases.'
      );
      return;
    }

    // Prevent duplicate microphone sessions
    if (isActiveSessionRef.current || recognitionRef.current) {
      return;
    }

    manualStopRef.current = false;
    receivedFinalResultRef.current = false;
    hadErrorRef.current = false;
    setErrorMessage('');
    setInterimTranscript('');

    try {
      const recognition = new Ctor();
      recognition.lang = targetLanguage.locale;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setStatus('listening');
      };

      recognition.onspeechend = () => {
        if (!manualStopRef.current && !receivedFinalResultRef.current) {
          setStatus('processing');
        }
      };

      recognition.onresult = (event) => {
        let finalText = '';
        let interimText = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcriptPiece = result[0]?.transcript || '';
          if (result.isFinal) {
            finalText += transcriptPiece;
          } else {
            interimText += transcriptPiece;
          }
        }

        setInterimTranscript(interimText.trim());

        const cleanedFinal = finalText.trim();
        if (cleanedFinal) {
          receivedFinalResultRef.current = true;
          setLastRecognizedText(cleanedFinal);
          setInterimTranscript('');
          setStatus('recognized');
          if (onTranscriptRef.current) {
            onTranscriptRef.current(cleanedFinal);
          }
        }
      };

      recognition.onerror = (event) => {
        const code = event.error;
        setInterimTranscript('');
        hadErrorRef.current = true;

        if (code === 'aborted' && manualStopRef.current) {
          setStatus('idle');
          return;
        }

        const mapped = getFriendlySpeechRecognitionError(code);
        setStatus(mapped.status);
        setErrorMessage(mapped.message);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        isActiveSessionRef.current = false;
        setInterimTranscript('');

        if (hadErrorRef.current || receivedFinalResultRef.current) {
          return;
        }

        if (!manualStopRef.current) {
          setStatus('error');
          setErrorMessage(
            'No speech was recognized. Tap Start Listening and speak clearly into your microphone, or type your message.'
          );
          return;
        }

        setStatus('idle');
      };

      recognitionRef.current = recognition;
      isActiveSessionRef.current = true;
      setStatus('listening');
      recognition.start();
    } catch {
      recognitionRef.current = null;
      isActiveSessionRef.current = false;
      setStatus('error');
      setErrorMessage(
        'Could not start speech recognition. Please check microphone permissions or type your message.'
      );
    }
  }, [targetLanguage.locale]);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    isActiveSessionRef.current = false;
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        cleanupRecognition(true);
      }
    }
    setStatus((prev) => (prev === 'recognized' ? prev : 'idle'));
  }, [cleanupRecognition]);

  const resetStatus = useCallback(() => {
    setErrorMessage('');
    setInterimTranscript('');
    if (isSupported && status !== 'listening' && status !== 'processing') {
      setStatus('idle');
    }
  }, [isSupported, status]);

  return {
    isSupported,
    status,
    isListening: status === 'listening',
    isProcessing: status === 'processing',
    interimTranscript,
    lastRecognizedText,
    errorMessage,
    locale: targetLanguage.locale,
    languageName: targetLanguage.name,
    startListening,
    stopListening,
    resetStatus,
  };
}
