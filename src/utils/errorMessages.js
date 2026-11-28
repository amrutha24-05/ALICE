export function sanitizeUserError(rawMessage, fallbackMessage) {
  if (typeof rawMessage !== 'string') {
    return fallbackMessage;
  }
  if (/\n\s*at\s+\S+/.test(rawMessage)) {
    return fallbackMessage;
  }
  const firstLine = rawMessage.split('\n')[0].trim();
  if (
    !firstLine ||
    /\bat\s+\S+\s*\(.*:\d+:\d+\)/.test(firstLine) ||
    /^(TypeError|ReferenceError|SyntaxError|RangeError):/i.test(firstLine) ||
    /(?:\/[\w.-]+){2,}|[A-Za-z]:\\/.test(firstLine)
  ) {
    return fallbackMessage;
  }
  return firstLine;
}

export function getFriendlySpeechRecognitionError(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return {
        status: 'permission-denied',
        message:
          'Microphone permission was denied. Allow microphone access in your browser site settings and tap Start Listening again, or type your message below.',
      };
    case 'audio-capture':
      return {
        status: 'error',
        message:
          'No working microphone was detected. Check that your microphone is connected and not used by another app, or type your message instead.',
      };
    case 'no-speech':
      return {
        status: 'error',
        message:
          'No speech was detected. Tap Start Listening and speak closer to your microphone, or type your message.',
      };
    case 'network':
      return {
        status: 'error',
        message:
          'Voice recognition could not reach the browser speech service. Check your internet connection or continue by typing or using predefined phrases.',
      };
    default:
      return {
        status: 'error',
        message:
          'Speech recognition could not complete. Please tap Start Listening to try again, or type your message directly.',
      };
  }
}

export function getFriendlyTranslationUnavailableMessage({ isOnline }) {
  if (!isOnline) {
    return 'You appear to be offline. Live translation needs an internet connection, but typing, predefined phrases, and device voice output still work.';
  }
  return 'Translation service is currently unavailable. Your original message is safe—tap Retry in a moment, or use predefined phrases.';
}
