import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Compass,
  Languages,
  Lock,
  MessageCircle,
  Send,
  Square,
  Trash2,
  User,
  Users,
  Volume2,
} from 'lucide-react';
import LanguageSelector from '../components/LanguageSelector.jsx';
import ConversationBubble from '../components/ConversationBubble.jsx';
import MicrophoneButton from '../components/MicrophoneButton.jsx';
import VoiceStatusIndicator from '../components/VoiceStatusIndicator.jsx';
import TranslationStatusIndicator from '../components/TranslationStatusIndicator.jsx';
import { TRAVEL_LANGUAGES, getLanguageByCode } from '../data/languages.js';
import {
  findPresetTranslation,
  PRESET_FALLBACK_SUGGESTIONS,
} from '../data/presetTranslations.js';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';
import { useTranslation } from '../hooks/useTranslation.js';
import { getFriendlyTranslationUnavailableMessage } from '../utils/errorMessages.js';
import {
  ensureFocusedInputVisible,
  isCoarsePointerDevice,
} from '../utils/mobileFocus.js';

const CONVERSATION_STEPS = [
  'Speak or type in your Indian language.',
  'Review or edit recognized text.',
  'Translate into the listener’s language.',
  'Show both original and translation side by side.',
  'Tap Speak to play translation aloud.',
  'Switch speaker direction so the other person can reply.',
];

export default function Translation({
  isOnline = true,
  yourLanguage,
  otherLanguage,
  onChangeYourLanguage,
  onChangeOtherLanguage,
  onSwapLanguages,
  messages,
  onAddMessage,
  onClearConversation,
}) {
  const [draftText, setDraftText] = useState('');
  const [activeSpeaker, setActiveSpeaker] = useState('you');
  const [validationError, setValidationError] = useState('');
  const [speakingBubbleId, setSpeakingBubbleId] = useState(null);
  const [srAnnouncement, setSrAnnouncement] = useState('');
  const inputRef = useRef(null);

  const yourLangObj = getLanguageByCode(yourLanguage);
  const otherLangObj = getLanguageByCode(otherLanguage);

  const sourceLanguageCode =
    activeSpeaker === 'you' ? yourLanguage : otherLanguage;
  const targetLanguageCode =
    activeSpeaker === 'you' ? otherLanguage : yourLanguage;

  const sourceLangObj = getLanguageByCode(sourceLanguageCode);
  const targetLangObj = getLanguageByCode(targetLanguageCode);

  const {
    status: translationStatus,
    isTranslating,
    translatedText,
    setTranslatedText,
    errorMessage: translationError,
    providerInfo,
    lastRequest,
    serviceConfigured,
    translate,
    retry: retryTranslation,
    reset: resetTranslation,
  } = useTranslation();

  const {
    isSupported: isTtsSupported,
    isSpeaking,
    errorMessage: ttsError,
    speak,
    stop: stopSpeaking,
  } = useSpeechSynthesis(targetLanguageCode);

  useEffect(() => {
    if (!isSpeaking && speakingBubbleId !== null) {
      setSpeakingBubbleId(null);
    }
  }, [isSpeaking, speakingBubbleId]);

  const handleRecognizedSpeech = useCallback(
    (recognizedText) => {
      setDraftText((prev) =>
        prev.trim() ? `${prev.trim()} ${recognizedText}` : recognizedText
      );
      setValidationError('');
      resetTranslation();
      setSrAnnouncement(`Recognized speech added: ${recognizedText}`);
      if (inputRef.current && !isCoarsePointerDevice()) {
        inputRef.current.focus({ preventScroll: true });
      }
    },
    [resetTranslation]
  );

  const {
    isSupported: isSttSupported,
    status: sttStatus,
    isListening,
    isProcessing,
    interimTranscript,
    errorMessage: sttError,
    locale: sttLocale,
    startListening,
    stopListening,
    resetStatus: resetSttStatus,
  } = useSpeechRecognition(sourceLanguageCode, {
    onTranscript: handleRecognizedSpeech,
  });

  const handleDraftChange = (value) => {
    setDraftText(value);
    if (validationError && value.trim().length > 0) {
      setValidationError('');
    }
    if (translatedText) {
      resetTranslation();
    }
  };

  const handleSwitchSpeaker = (speaker) => {
    if (isListening || isProcessing) {
      stopListening();
    }
    setActiveSpeaker(speaker);
    resetSttStatus();
    resetTranslation();
    const nextSource =
      speaker === 'you' ? yourLangObj.name : otherLangObj.name;
    const nextTarget =
      speaker === 'you' ? otherLangObj.name : yourLangObj.name;
    setSrAnnouncement(
      `Switched speaker to ${
        speaker === 'you' ? 'You' : 'Other person'
      }. Direction is ${nextSource} to ${nextTarget}.`
    );
  };

  const handleToggleListeningLanguage = () => {
    handleSwitchSpeaker(activeSpeaker === 'you' ? 'other' : 'you');
  };

  const focusDraftSafely = () => {
    if (!inputRef.current) return;
    try {
      inputRef.current.focus({ preventScroll: true });
    } catch {
      inputRef.current.focus();
    }
    ensureFocusedInputVisible(inputRef.current, 16, 16);
  };

  const handleTranslatePreview = async () => {
    const trimmed = draftText.trim();
    if (!trimmed) {
      setValidationError('Please speak or type a message before translating.');
      focusDraftSafely();
      return;
    }

    setValidationError('');
    if (isListening || isProcessing) {
      stopListening();
    }

    const result = await translate({
      text: trimmed,
      sourceLanguage: sourceLanguageCode,
      targetLanguage: targetLanguageCode,
    });

    if (result && result.translatedText) {
      setSrAnnouncement(
        `Preview translated to ${targetLangObj.name}: ${result.translatedText}`
      );
    }
  };

  const commitMessageToConversation = (finalTranslatedText = '') => {
    const trimmed = draftText.trim();
    if (!trimmed) {
      return;
    }

    onAddMessage({
      sender: activeSpeaker,
      text: trimmed,
      languageCode: sourceLanguageCode,
      sourceLanguageCode,
      translatedText: finalTranslatedText.trim(),
      targetLanguageCode: finalTranslatedText.trim()
        ? targetLanguageCode
        : null,
    });

    setSrAnnouncement(
      `Message added to conversation from ${
        activeSpeaker === 'you' ? 'You' : 'Other person'
      }.`
    );
    setDraftText('');
    setValidationError('');
    resetSttStatus();
    resetTranslation();
  };

  const handleTranslateAndSend = async (e) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed) {
      setValidationError('Please speak or type a message before sending.');
      focusDraftSafely();
      return;
    }

    setValidationError('');
    if (isListening || isProcessing) {
      stopListening();
    }

    const previewReady =
      translationStatus === 'complete' &&
      translatedText.trim() &&
      lastRequest?.text?.trim() === trimmed &&
      lastRequest?.sourceLanguage === sourceLanguageCode &&
      lastRequest?.targetLanguage === targetLanguageCode;

    if (previewReady) {
      commitMessageToConversation(translatedText);
      return;
    }

    const result = await translate({
      text: trimmed,
      sourceLanguage: sourceLanguageCode,
      targetLanguage: targetLanguageCode,
    });

    if (result && result.translatedText) {
      commitMessageToConversation(result.translatedText);
    }
  };

  const handleSendOriginalOnly = () => {
    const trimmed = draftText.trim();
    if (!trimmed) {
      setValidationError('Please speak or type a message before sending.');
      return;
    }
    commitMessageToConversation('');
  };

  const handleSpeakBubble = (bubbleId, text, langCode) => {
    if (isListening || isProcessing) {
      stopListening();
    }
    setSpeakingBubbleId(bubbleId);
    speak(text, langCode);
  };

  const handleSpeakDraftTranslation = () => {
    const text = translatedText.trim();
    if (!text) return;
    setSpeakingBubbleId('draft-preview');
    speak(text, targetLanguageCode);
  };

  const handleStopBubbleSpeech = () => {
    setSpeakingBubbleId(null);
    stopSpeaking();
  };

  const handleClearAll = () => {
    if (isListening || isProcessing) {
      stopListening();
    }
    if (isSpeaking) {
      stopSpeaking();
    }
    setSpeakingBubbleId(null);
    onClearConversation();
    setValidationError('');
    resetSttStatus();
    resetTranslation();
    setSrAnnouncement('Conversation cleared.');
  };

  const getSttDetailText = () => {
    if (sttError) {
      return sttError;
    }
    if (sttStatus === 'listening') {
      return `Listening for ${
        activeSpeaker === 'you' ? 'You' : 'Other person'
      } in ${sourceLangObj.nativeName} (${sttLocale}).`;
    }
    if (sttStatus === 'processing') {
      return 'Finalizing recognized speech...';
    }
    if (sttStatus === 'recognized') {
      return 'Speech recognized. Review or edit below, then translate or send.';
    }
    if (sttStatus === 'unavailable') {
      return 'Speech recognition is unavailable in this browser. Type your message below instead.';
    }
    return `Ready to listen in ${sourceLangObj.nativeName} (${sttLocale}) and translate to ${targetLangObj.nativeName}.`;
  };

  const hasDraft = Boolean(draftText.trim());
  const showSendOriginalFallback =
    hasDraft &&
    (!isOnline ||
      serviceConfigured === false ||
      translationStatus === 'failed' ||
      translationStatus === 'no-internet' ||
      translationStatus === 'provider-unavailable' ||
      translationStatus === 'api-key-missing');

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 focus:outline-none"
    >
      <div className="sr-only" role="status" aria-live="polite">
        {srAnnouncement}
      </div>

      <section
        aria-labelledby="language-pair-heading"
        className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-5"
      >
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-xl bg-[#FCF3E6] dark:bg-[#3A2B15] text-[#8F530B] dark:text-[#F0B86E] flex items-center justify-center shrink-0">
            <Compass className="w-6 h-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2
              id="language-pair-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#263238] dark:text-[#F1F5F8]"
            >
              Travel &amp; Indian Languages
            </h2>
            <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#B6C5D3]">
              Select both languages for two-way voice input, translation, and
              spoken replies.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-4 items-end">
          <LanguageSelector
            id="your-language-select"
            label="Your language"
            value={yourLanguage}
            onChange={(code) => {
              onChangeYourLanguage(code);
              resetTranslation();
            }}
            languages={TRAVEL_LANGUAGES}
          />

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                onSwapLanguages();
                resetTranslation();
                setSrAnnouncement(
                  `Swapped conversation languages: ${otherLangObj.name} and ${yourLangObj.name}.`
                );
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] min-w-[46px] px-4 rounded-xl bg-[#FCF3E6] dark:bg-[#3A2B15] hover:bg-[#F7E5C8] dark:hover:bg-[#4A371C] text-[#8F530B] dark:text-[#F0B86E] font-semibold text-sm transition-colors cursor-pointer"
              aria-label={`Swap languages (${yourLangObj.name} and ${otherLangObj.name})`}
            >
              <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />
              <span className="sm:hidden">Swap languages</span>
            </button>
          </div>

          <LanguageSelector
            id="other-language-select"
            label="Other person's language"
            value={otherLanguage}
            onChange={(code) => {
              onChangeOtherLanguage(code);
              resetTranslation();
            }}
            languages={TRAVEL_LANGUAGES}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-start">
        <section
          aria-labelledby="conversation-heading"
          className="lg:col-span-8 min-w-0 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] shadow-xs overflow-hidden flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#ECE9E0] dark:border-[#2C3C4B] bg-[#FAF9F6] dark:bg-[#121B23]">
            <div className="min-w-0">
              <h2
                id="conversation-heading"
                className="font-display text-lg sm:text-xl font-bold text-[#263238] dark:text-[#F1F5F8]"
              >
                Two-way conversation
              </h2>
              <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3] break-words">
                Direction: {sourceLangObj.nativeName} &rarr;{' '}
                {targetLangObj.nativeName}
              </p>
            </div>

            <button
              type="button"
              onClick={handleClearAll}
              disabled={messages.length === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#17212B] text-sm font-medium text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#1F2C38] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Clear conversation history"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div
            aria-live="polite"
            className="p-4 sm:p-6 min-h-[140px] sm:min-h-[240px] max-h-[38dvh] sm:max-h-[440px] overflow-y-auto space-y-4 sm:space-y-5 bg-[#FAF9F6]/60 dark:bg-[#0E151B]/50"
          >
            {messages.length === 0 ? (
              <div className="h-full min-h-[120px] sm:min-h-[200px] flex flex-col items-center justify-center text-center px-3 sm:px-4 space-y-2.5 sm:space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F3F5] dark:bg-[#143A3E] text-[#0F6668] dark:text-[#5AD3D5] flex items-center justify-center">
                  <MessageCircle className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1 max-w-md">
                  <p className="font-display text-lg font-semibold text-[#263238] dark:text-[#F1F5F8]">
                    No messages yet
                  </p>
                  <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#B6C5D3]">
                    Speak or type in {sourceLangObj.nativeName}, then tap
                    Translate &amp; Send.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <ConversationBubble
                  key={msg.id}
                  message={msg}
                  isTtsSupported={isTtsSupported}
                  isSpeakingThis={isSpeaking && speakingBubbleId === msg.id}
                  onSpeakTranslation={handleSpeakBubble}
                  onStopSpeaking={handleStopBubbleSpeech}
                />
              ))
            )}
          </div>

          {ttsError && (
            <div className="px-5 sm:px-6 pt-3 bg-white dark:bg-[#17212B]">
              <p role="alert" className="text-sm font-medium text-[#B42318] dark:text-[#FCA5A5]">
                {ttsError}
              </p>
            </div>
          )}

          <form
            onSubmit={handleTranslateAndSend}
            className="p-4 sm:p-6 border-t border-[#ECE9E0] dark:border-[#2C3C4B] bg-white dark:bg-[#17212B] space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <span className="text-sm font-semibold text-[#263238] dark:text-[#F1F5F8] block">
                  Speaking as
                </span>
                <span className="text-xs text-[#4E5B61] dark:text-[#B6C5D3] block break-words">
                  {sourceLangObj.nativeName} ({sttLocale}) &rarr;{' '}
                  {targetLangObj.nativeName} ({targetLangObj.locale})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div
                  role="group"
                  aria-label="Select speaker and translation direction"
                  className="flex flex-wrap sm:inline-flex flex-1 sm:flex-initial rounded-xl bg-[#F0EEE8] dark:bg-[#121B23] p-1 gap-1 min-w-0"
                >
                  <button
                    type="button"
                    onClick={() => handleSwitchSpeaker('you')}
                    aria-pressed={activeSpeaker === 'you'}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      activeSpeaker === 'you'
                        ? 'bg-[#0F6668] dark:bg-[#2CA8AA] text-white dark:text-[#0E151B] shadow-xs'
                        : 'text-[#263238] dark:text-[#B6C5D3] hover:opacity-80'
                    }`}
                  >
                    <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">You ({yourLangObj.nativeName})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchSpeaker('other')}
                    aria-pressed={activeSpeaker === 'other'}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      activeSpeaker === 'other'
                        ? 'bg-[#8F530B] dark:bg-[#E5A65B] text-white dark:text-[#1A1307] shadow-xs'
                        : 'text-[#263238] dark:text-[#B6C5D3] hover:opacity-80'
                    }`}
                  >
                    <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">Other ({otherLangObj.nativeName})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleToggleListeningLanguage}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#1F2C38] hover:bg-[#F5F4EF] dark:hover:bg-[#273848] text-xs sm:text-sm font-medium text-[#263238] dark:text-[#F1F5F8] transition-colors cursor-pointer"
                  aria-label={`Switch direction to ${
                    activeSpeaker === 'you'
                      ? `${otherLangObj.name} to ${yourLangObj.name}`
                      : `${yourLangObj.name} to ${otherLangObj.name}`
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#0F6668] dark:text-[#5AD3D5] shrink-0" aria-hidden="true" />
                  <span>Switch</span>
                </button>
              </div>
            </div>

            <VoiceStatusIndicator
              status={sttStatus}
              detail={getSttDetailText()}
              interimText={interimTranscript}
              compact
            />

            <div className="space-y-2">
              <label
                htmlFor="translation-message-input"
                className="text-sm font-semibold text-[#263238] dark:text-[#F1F5F8] block"
              >
                Message in {sourceLangObj.nativeName}
              </label>
              <textarea
                ref={inputRef}
                id="translation-message-input"
                rows={2}
                value={draftText}
                onChange={(e) => handleDraftChange(e.target.value)}
                placeholder={`Speak or type in ${sourceLangObj.nativeName}...`}
                aria-invalid={Boolean(validationError)}
                aria-describedby={
                  validationError ? 'translation-input-error' : undefined
                }
                className={`w-full rounded-2xl bg-[#FAF9F6] dark:bg-[#121B23] border p-3.5 text-base sm:text-lg text-[#263238] dark:text-[#F1F5F8] placeholder:text-[#687376] dark:placeholder:text-[#7E90A2] resize-y min-h-[88px] transition-colors ${
                  validationError
                    ? 'border-[#B42318] dark:border-[#F87171]'
                    : 'border-[#CFCAC0] dark:border-[#344656] focus:border-[#0F6668] dark:focus:border-[#2CA8AA]'
                }`}
              />
              {validationError && (
                <p
                  id="translation-input-error"
                  role="alert"
                  className="text-sm font-medium text-[#B42318] dark:text-[#FCA5A5]"
                >
                  {validationError}
                </p>
              )}
            </div>

            {!isOnline && (
              <p
                role="status"
                className="text-xs sm:text-sm font-medium text-[#6B4408] dark:text-[#FAD8A0] bg-[#FDF6EB] dark:bg-[#2C2111] border border-[#E5A65B] dark:border-[#8C6127] rounded-xl px-3.5 py-2.5"
              >
                {getFriendlyTranslationUnavailableMessage({ isOnline: false })}
              </p>
            )}

            {isOnline && serviceConfigured === false && (
              <p
                role="status"
                className="text-xs sm:text-sm font-medium text-[#6B4408] dark:text-[#FAD8A0] bg-[#FDF6EB] dark:bg-[#2C2111] border border-[#E5A65B] dark:border-[#8C6127] rounded-xl px-3.5 py-2.5"
              >
                Live custom AI translation requires a server{' '}
                <code className="font-mono text-xs">GEMINI_API_KEY</code>.
                Preset travel phrases below, speech input/output, and Send
                original only continue working without an API key.
              </p>
            )}

            {(serviceConfigured === false ||
              !isOnline ||
              translationStatus === 'api-key-missing' ||
              translationStatus === 'no-internet' ||
              translationStatus === 'provider-unavailable') && (
              <div className="rounded-2xl bg-[#FAF9F6] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-[#4E5B61] dark:text-[#B6C5D3]">
                  Quick preset phrases ({sourceLangObj.nativeName} → {targetLangObj.nativeName}, works without API key):
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESET_FALLBACK_SUGGESTIONS.map((item) => {
                    const localizedSource =
                      findPresetTranslation({
                        text: item.key,
                        sourceLanguage: 'en',
                        targetLanguage: sourceLanguageCode,
                      })?.translatedText || item.key;

                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          handleDraftChange(localizedSource);
                          translate({
                            text: localizedSource,
                            sourceLanguage: sourceLanguageCode,
                            targetLanguage: targetLanguageCode,
                          });
                        }}
                        className="inline-flex items-center min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#344656] hover:border-[#0F6668] dark:hover:border-[#2CA8AA] text-xs sm:text-sm font-semibold text-[#263238] dark:text-[#F1F5F8] transition-colors cursor-pointer"
                      >
                        {item.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <TranslationStatusIndicator
              status={translationStatus}
              message={
                translationStatus === 'translating'
                  ? `Translating ${sourceLangObj.nativeName} → ${targetLangObj.nativeName}...`
                  : translationStatus === 'complete'
                    ? providerInfo?.isPresetFallback
                      ? `Preset phrasebook translation in ${targetLangObj.nativeName} (no API key needed). Review or Send.`
                      : `Translated into ${targetLangObj.nativeName}. Review or edit below, then Send.`
                    : translationError
              }
              onRetry={retryTranslation}
              canRetry={Boolean(lastRequest)}
            />

            {translationStatus === 'complete' && translatedText && (
              <div className="rounded-2xl bg-[#F4F8FB] dark:bg-[#121B23] border border-[#C7DAEC] dark:border-[#2C3C4B] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="travel-translated-preview"
                    className="text-xs sm:text-sm font-bold text-[#153A66] dark:text-[#93C5FD]"
                  >
                    Translated preview · {targetLangObj.nativeName}
                  </label>
                  {isTtsSupported && (
                    <button
                      type="button"
                      onClick={
                        isSpeaking && speakingBubbleId === 'draft-preview'
                          ? handleStopBubbleSpeech
                          : handleSpeakDraftTranslation
                      }
                      aria-label={
                        isSpeaking && speakingBubbleId === 'draft-preview'
                          ? 'Stop speaking preview'
                          : `Speak ${targetLangObj.name} preview`
                      }
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg bg-white dark:bg-[#17212B] border border-[#B8CDE0] dark:border-[#344656] text-xs sm:text-sm font-semibold text-[#0F6668] dark:text-[#5AD3D5] hover:bg-[#EBF4F6] dark:hover:bg-[#1F2C38] cursor-pointer"
                    >
                      {isSpeaking && speakingBubbleId === 'draft-preview' ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                          <span>Speak</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <textarea
                  id="travel-translated-preview"
                  rows={2}
                  value={translatedText}
                  onChange={(e) => setTranslatedText(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-[#17212B] border border-[#B8CDE0] dark:border-[#344656] p-3 text-base sm:text-lg font-semibold text-[#263238] dark:text-[#F1F5F8] resize-y"
                />
              </div>
            )}

            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="min-[380px]:col-span-2 sm:w-auto">
                <MicrophoneButton
                  isSupported={isSttSupported}
                  isListening={isListening}
                  isProcessing={isProcessing}
                  languageLabel={sourceLangObj.name}
                  onStart={startListening}
                  onStop={stopListening}
                  fullWidth
                />
              </div>

              <button
                type="button"
                onClick={handleTranslatePreview}
                disabled={!hasDraft || isTranslating}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#1F2C38] border border-[#8F530B] dark:border-[#E5A65B] hover:bg-[#FCF3E6] dark:hover:bg-[#2F2516] disabled:opacity-50 disabled:cursor-not-allowed text-[#8F530B] dark:text-[#F0B86E] font-semibold text-base transition-colors cursor-pointer text-center leading-snug"
              >
                <Languages className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isTranslating ? 'Translating...' : 'Preview'}
                </span>
              </button>

              <button
                type="submit"
                disabled={!hasDraft || isTranslating}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F6668] hover:bg-[#0B4E50] dark:bg-[#2CA8AA] dark:hover:bg-[#218F91] disabled:bg-[#9DB6BA] dark:disabled:bg-[#2A4248] disabled:cursor-not-allowed text-white dark:text-[#0E151B] font-semibold text-base transition-colors cursor-pointer text-center leading-snug"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {translationStatus === 'complete' && translatedText.trim()
                    ? 'Send'
                    : 'Translate & Send'}
                </span>
              </button>

              {showSendOriginalFallback && (
                <button
                  type="button"
                  onClick={handleSendOriginalOnly}
                  className="min-[380px]:col-span-2 w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#1F2C38] border border-[#CFCAC0] dark:border-[#344656] hover:bg-[#EFECE4] dark:hover:bg-[#273848] text-[#263238] dark:text-[#F1F5F8] font-semibold text-sm transition-colors cursor-pointer text-center leading-snug"
                >
                  <span>Send original only</span>
                </button>
              )}
            </div>

            <p className="flex items-start gap-2 text-xs text-[#4E5B61] dark:text-[#B6C5D3] leading-relaxed">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
              <span>
                Only typed or recognized text is sent to the server translation
                provider when you translate. Audio recordings are never saved.
              </span>
            </p>
          </form>
        </section>

        <aside
          aria-labelledby="future-flow-heading"
          className="lg:col-span-4 min-w-0 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-7 space-y-4 sm:space-y-5"
        >
          <div className="space-y-1.5">
            <h2
              id="future-flow-heading"
              className="font-display text-lg sm:text-xl font-bold text-[#263238] dark:text-[#F1F5F8]"
            >
              How conversation works
            </h2>
            <p className="text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
              Simple two-way flow across Indian languages:
            </p>
          </div>

          <ol className="space-y-3.5">
            {CONVERSATION_STEPS.map((step, index) => (
              <li key={step} className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-[#FCF3E6] dark:bg-[#3A2B15] text-[#8F530B] dark:text-[#F0B86E] font-display font-bold text-sm flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                  {index + 1}
                </span>
                <span className="text-sm sm:text-base text-[#263238] dark:text-[#E2EBF2] leading-snug pt-0.5">
                  {step}
                </span>
              </li>
            ))}
          </ol>

          <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3] pt-4 border-t border-[#ECE9E0] dark:border-[#2C3C4B] leading-relaxed">
            Review important medical or travel translations before speaking them
            aloud.
          </p>
        </aside>
      </div>
    </main>
  );
}
