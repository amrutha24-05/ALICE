import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Eye,
  Languages,
  Lock,
  Search,
  Siren,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import CategoryFilter from '../components/CategoryFilter.jsx';
import MessageInput from '../components/MessageInput.jsx';
import LanguageSelector from '../components/LanguageSelector.jsx';
import SpeakingControls from '../components/SpeakingControls.jsx';
import MicrophoneButton from '../components/MicrophoneButton.jsx';
import VoiceStatusIndicator from '../components/VoiceStatusIndicator.jsx';
import TranslationStatusIndicator from '../components/TranslationStatusIndicator.jsx';
import SymbolBuilder from '../components/SymbolBuilder.jsx';
import { COMMUNICATION_CATEGORIES } from '../data/phrases.js';
import { TRAVEL_LANGUAGES, getLanguageByCode } from '../data/languages.js';
import {
  findPresetTranslation,
  PRESET_FALLBACK_SUGGESTIONS,
} from '../data/presetTranslations.js';
import { getSymbolIcon } from '../data/symbols.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { useTranslation } from '../hooks/useTranslation.js';
import { getFriendlyTranslationUnavailableMessage } from '../utils/errorMessages.js';
import {
  blurActiveEditableElement,
  ensureFocusedInputVisible,
  isCoarsePointerDevice,
  isElementVisibleInViewport,
} from '../utils/mobileFocus.js';

const URGENT_PHRASES = [
  { id: 'urgent-help', shortLabel: 'Help', text: 'I need help.', iconKey: 'help' },
  { id: 'urgent-doctor', shortLabel: 'Doctor', text: 'Please call a doctor.', iconKey: 'doctor' },
  {
    id: 'urgent-services',
    shortLabel: 'Emergency',
    text: 'Call emergency services (112).',
    iconKey: 'emergency',
  },
];

export default function Communication({
  isOnline = true,
  selectedLanguage,
  onSelectLanguage,
  targetLanguage,
  onSelectTargetLanguage,
  message,
  onChangeMessage,
  activeCategoryId,
  onSelectCategory,
  initialFocusSection = null,
  onConsumedFocusSection,
}) {
  const [validationError, setValidationError] = useState('');
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [copiedTranslation, setCopiedTranslation] = useState(false);
  const [phraseSearch, setPhraseSearch] = useState('');
  const [selectedSymbols, setSelectedSymbols] = useState([]);
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const inputRef = useRef(null);
  const composerHeadingRef = useRef(null);
  const urgentSectionRef = useRef(null);
  const phraseLibraryRef = useRef(null);
  const phraseScrollTimerRef = useRef(null);

  const sourceLangObj = getLanguageByCode(selectedLanguage);
  const targetLangObj = getLanguageByCode(targetLanguage);

  const activeCategory =
    COMMUNICATION_CATEGORIES.find((cat) => cat.id === activeCategoryId) ||
    COMMUNICATION_CATEGORIES[0];

  const {
    isSupported: isTtsSupported,
    status: ttsStatus,
    isSpeaking,
    voices,
    activeVoice,
    hasNativeOrBaseMatch,
    selectedVoiceURI,
    setSelectedVoiceURI,
    speechRate,
    setSpeechRate,
    voiceWarning,
    errorMessage: ttsError,
    lastSuccessfulMessage,
    testResult,
    speak,
    stop: stopSpeaking,
    replay,
    testVoice,
  } = useSpeechSynthesis(selectedLanguage);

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

  useEffect(() => {
    return () => {
      if (phraseScrollTimerRef.current) {
        clearTimeout(phraseScrollTimerRef.current);
      }
    };
  }, []);

  // Scroll to phrasebook or emergency shortcuts when navigated directly from Home visual cards
  useEffect(() => {
    if (!initialFocusSection) return;
    const timer = setTimeout(() => {
      const target =
        initialFocusSection === 'emergency'
          ? urgentSectionRef.current
          : phraseLibraryRef.current;
      if (target) {
        try {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch {
          target.scrollIntoView();
        }
      }
      if (onConsumedFocusSection) {
        onConsumedFocusSection();
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [initialFocusSection, onConsumedFocusSection]);

  // Stop speech cleanly if language changes mid-playback
  useEffect(() => {
    if (isSpeaking) {
      stopSpeaking();
    }
  }, [selectedLanguage]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRecognizedSpeech = useCallback(
    (recognizedText) => {
      const nextMessage = message.trim()
        ? `${message.trim()} ${recognizedText}`
        : recognizedText;
      onChangeMessage(nextMessage);
      setValidationError('');
      setSrAnnouncement(`Recognized speech added: ${recognizedText}`);
      if (inputRef.current && !isCoarsePointerDevice()) {
        inputRef.current.focus({ preventScroll: true });
      }
    },
    [message, onChangeMessage]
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
  } = useSpeechRecognition(selectedLanguage, {
    onTranscript: handleRecognizedSpeech,
  });

  const handleMessageChange = (nextValue) => {
    onChangeMessage(nextValue);
    if (!nextValue.trim() && selectedSymbols.length > 0) {
      setSelectedSymbols([]);
    }
    if (validationError && nextValue.trim().length > 0) {
      setValidationError('');
    }
  };

  const handleClear = () => {
    if (isSpeaking) {
      stopSpeaking();
    }
    onChangeMessage('');
    setSelectedSymbols([]);
    setValidationError('');
    setCopiedMessage(false);
    setCopiedTranslation(false);
    resetSttStatus();
    resetTranslation();
    setSrAnnouncement('Message cleared.');
    if (inputRef.current && !isCoarsePointerDevice()) {
      inputRef.current.focus({ preventScroll: true });
    }
  };

  const handleCopyMessage = async () => {
    const text = message.trim();
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedMessage(true);
      setSrAnnouncement('Message copied to clipboard.');
      setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      setSrAnnouncement('Could not copy automatically; you can copy text manually.');
    }
  };

  const handleBuilderSentence = (sentence) => {
    onChangeMessage(sentence);
    setValidationError('');
    setCopiedMessage(false);
    setCopiedTranslation(false);
    resetSttStatus();
    resetTranslation();
  };

  const handlePhraseClick = (phraseText) => {
    if (phraseScrollTimerRef.current) {
      clearTimeout(phraseScrollTimerRef.current);
    }

    const blurredEditable = blurActiveEditableElement();

    onChangeMessage(phraseText);
    setSelectedSymbols([]);
    setValidationError('');
    setCopiedMessage(false);
    setCopiedTranslation(false);
    resetSttStatus();
    resetTranslation();
    setSrAnnouncement(`Selected phrase: ${phraseText}`);

    // Display the phrase in the user's selected Indian language via live AI translation or offline preset phrasebook.
    if (selectedLanguage !== 'en') {
      const hasPreset = Boolean(
        findPresetTranslation({
          text: phraseText,
          sourceLanguage: 'en',
          targetLanguage: selectedLanguage,
        })
      );
      if ((isOnline && serviceConfigured === true) || hasPreset) {
        translate({
          text: phraseText,
          sourceLanguage: 'en',
          targetLanguage: selectedLanguage,
        });
      }
    }

    // Bring composer into view smoothly only if scrolled off-screen; never focus textarea on mobile
    phraseScrollTimerRef.current = setTimeout(
      () => {
        if (inputRef.current && !isElementVisibleInViewport(inputRef.current, 24)) {
          const targetEl = composerHeadingRef.current || inputRef.current;
          try {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } catch {
            targetEl.scrollIntoView();
          }
          if (composerHeadingRef.current) {
            try {
              composerHeadingRef.current.focus({ preventScroll: true });
            } catch {
              composerHeadingRef.current.focus();
            }
          }
        }
      },
      blurredEditable ? 180 : 0
    );
  };

  const handleQuickSpeakPhrase = (e, phraseText) => {
    e.stopPropagation();
    blurActiveEditableElement();
    onChangeMessage(phraseText);
    setSelectedSymbols([]);
    setValidationError('');
    if (isListening || isProcessing) {
      stopListening();
    }
    if (selectedLanguage !== 'en') {
      const preset = findPresetTranslation({
        text: phraseText,
        sourceLanguage: 'en',
        targetLanguage: selectedLanguage,
      });
      if (preset) {
        speak(preset.translatedText, selectedLanguage);
        return;
      }
    }
    speak(phraseText, 'en');
  };

  const focusInputSafely = () => {
    if (!inputRef.current) return;
    try {
      inputRef.current.focus({ preventScroll: true });
    } catch {
      inputRef.current.focus();
    }
    ensureFocusedInputVisible(inputRef.current, 16, 16);
  };

  const handleSpeak = () => {
    if (!message.trim()) {
      setValidationError(
        'Please tap symbols, choose a phrase, or type a message before tapping Speak.'
      );
      focusInputSafely();
      return;
    }

    setValidationError('');
    if (isListening || isProcessing) {
      stopListening();
    }
    if (translatedText.trim() && lastRequest?.targetLanguage === selectedLanguage) {
      speak(translatedText.trim(), selectedLanguage);
    } else {
      speak(message);
    }
  };

  const handleReplay = () => {
    if (!lastSuccessfulMessage) {
      setValidationError('Speak a message first before using Replay.');
      return;
    }
    setValidationError('');
    if (isListening || isProcessing) {
      stopListening();
    }
    replay();
  };

  const handleTestVoice = () => {
    setValidationError('');
    if (isListening || isProcessing) {
      stopListening();
    }
    testVoice();
  };

  const handleTranslate = async () => {
    if (!message.trim()) {
      setValidationError(
        'Please type a message or choose a phrase before tapping Translate.'
      );
      focusInputSafely();
      return;
    }

    setValidationError('');
    setCopiedTranslation(false);
    if (isListening || isProcessing) {
      stopListening();
    }

    const result = await translate({
      text: message,
      sourceLanguage: selectedLanguage,
      targetLanguage,
    });
    if (result && result.translatedText) {
      setSrAnnouncement(
        `Translation ready in ${targetLangObj.name}: ${result.translatedText}`
      );
    }
  };

  const handleSwapTranslationLanguages = () => {
    const prevSource = selectedLanguage;
    const prevTarget = targetLanguage;
    onSelectLanguage(prevTarget);
    onSelectTargetLanguage(prevSource);
    setCopiedTranslation(false);
    resetTranslation();
    setSrAnnouncement(
      `Swapped languages. Source is now ${targetLangObj.name} and destination is ${sourceLangObj.name}.`
    );
  };

  const handleSpeakTranslation = () => {
    const text = translatedText.trim();
    if (!text) return;
    if (isListening || isProcessing) {
      stopListening();
    }
    speak(text, lastRequest?.targetLanguage || targetLanguage);
  };

  const handleCopyTranslation = async () => {
    const text = translatedText.trim();
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedTranslation(true);
      setSrAnnouncement('Translated message copied to clipboard.');
      setTimeout(() => setCopiedTranslation(false), 2000);
    } catch {
      setSrAnnouncement('Could not copy automatically; you can select and copy the text manually.');
    }
  };

  const getSttDetailText = () => {
    if (sttError) {
      return sttError;
    }
    if (sttStatus === 'listening') {
      return `Listening in ${sourceLangObj.nativeName} (${sttLocale}). Speak clearly, or tap Stop Listening.`;
    }
    if (sttStatus === 'processing') {
      return 'Finalizing recognized speech...';
    }
    if (sttStatus === 'recognized') {
      return 'Speech added to your message box. Review or edit before speaking.';
    }
    if (sttStatus === 'unavailable') {
      return 'Speech recognition is unavailable in this browser. Type or tap symbols below.';
    }
    return `Optional voice input ready in ${sourceLangObj.nativeName} (${sttLocale}).`;
  };

  const normalizedSearch = phraseSearch.trim().toLowerCase();
  const displayedPhrases = useMemo(() => {
    if (!normalizedSearch) {
      return activeCategory.phrases.map((phrase) => ({
        ...phrase,
        categoryLabel: activeCategory.label,
      }));
    }

    const matches = [];
    for (const category of COMMUNICATION_CATEGORIES) {
      for (const phrase of category.phrases) {
        if (
          phrase.text.toLowerCase().includes(normalizedSearch) ||
          (phrase.shortLabel &&
            phrase.shortLabel.toLowerCase().includes(normalizedSearch)) ||
          category.label.toLowerCase().includes(normalizedSearch)
        ) {
          matches.push({
            ...phrase,
            categoryLabel: category.label,
          });
        }
      }
    }
    return matches;
  }, [normalizedSearch, activeCategory]);

  const trimmedMessage = message.trim();
  const trimmedTranslation = translatedText.trim();
  const hasTranslatedOutput = Boolean(trimmedTranslation);
  const translatedLangObj = getLanguageByCode(
    lastRequest?.targetLanguage || targetLanguage
  );

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 focus:outline-none"
    >
      <div className="sr-only" role="status" aria-live="polite">
        {srAnnouncement}
      </div>

      {/* MAIN: Composer + Screen Display Preview + Bottom Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-start">
        <section
          aria-labelledby="message-composer-heading"
          className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0"
        >
          <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-3.5 sm:pb-4 border-b border-[#ECE9E0] dark:border-[#2C3C4B]">
              <div className="min-w-0">
                <h2
                  ref={composerHeadingRef}
                  id="message-composer-heading"
                  tabIndex={-1}
                  className="font-display text-xl sm:text-2xl font-bold text-[#263238] dark:text-[#F1F5F8] focus:outline-none"
                >
                  Express your message
                </h2>
                <p className="text-sm text-[#4E5B61] dark:text-[#B6C5D3] mt-0.5">
                  Selected language:{' '}
                  <span className="font-semibold text-[#0F6668] dark:text-[#5AD3D5]">
                    {sourceLangObj.nativeName}
                  </span>{' '}
                  ({sourceLangObj.locale})
                </p>
              </div>

              <div className="sm:w-56 shrink-0">
                <LanguageSelector
                  id="comm-language-select"
                  label="Your language"
                  hideLabel
                  value={selectedLanguage}
                  onChange={onSelectLanguage}
                  languages={TRAVEL_LANGUAGES}
                  compact
                />
              </div>
            </div>

            <MessageInput
              value={message}
              onChange={handleMessageChange}
              onClear={handleClear}
              onCopy={handleCopyMessage}
              copied={copiedMessage}
              errorMessage={validationError}
              helperText="Type directly, build with symbols, or tap any visual phrase card below."
              inputRef={inputRef}
            />

            <SpeakingControls
              isSupported={isTtsSupported}
              status={ttsStatus}
              isSpeaking={isSpeaking}
              hasMessage={Boolean(trimmedMessage)}
              canReplay={Boolean(lastSuccessfulMessage)}
              voices={voices}
              selectedVoiceURI={selectedVoiceURI}
              onSelectVoiceURI={setSelectedVoiceURI}
              speechRate={speechRate}
              onChangeSpeechRate={setSpeechRate}
              voiceWarning={voiceWarning}
              errorMessage={ttsError}
              activeVoice={activeVoice}
              hasNativeOrBaseMatch={hasNativeOrBaseMatch}
              languageName={sourceLangObj.name}
              languageLocale={sourceLangObj.locale}
              testResult={testResult}
              onSpeak={handleSpeak}
              onStop={stopSpeaking}
              onReplay={handleReplay}
              onTestVoice={handleTestVoice}
            />

            <div className="pt-4 border-t border-[#ECE9E0] dark:border-[#2C3C4B] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#263238] dark:text-[#F1F5F8]">
                    Voice-to-text input (optional)
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
                    Microphone activates only when tapped. No audio is saved.
                  </p>
                </div>

                <MicrophoneButton
                  isSupported={isSttSupported}
                  isListening={isListening}
                  isProcessing={isProcessing}
                  languageLabel={sourceLangObj.name}
                  onStart={startListening}
                  onStop={stopListening}
                />
              </div>

              {(sttStatus !== 'idle' || sttError) && (
                <VoiceStatusIndicator
                  status={sttStatus}
                  detail={getSttDetailText()}
                  interimText={interimTranscript}
                  compact
                />
              )}
            </div>

            <div className="pt-4 border-t border-[#ECE9E0] dark:border-[#2C3C4B] space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#263238] dark:text-[#F1F5F8]">
                  Translate message
                </h3>
                <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
                  Translate across Indian languages, review or edit, then speak
                  or copy.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                <LanguageSelector
                  id="comm-source-lang"
                  label="From"
                  value={selectedLanguage}
                  onChange={onSelectLanguage}
                  languages={TRAVEL_LANGUAGES}
                />

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleSwapTranslationLanguages}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[#EEF4F5] dark:bg-[#1F2C38] hover:bg-[#DCE9EC] dark:hover:bg-[#273848] text-[#0F6668] dark:text-[#5AD3D5] font-semibold text-sm transition-colors cursor-pointer"
                    aria-label={`Swap source and destination languages (${sourceLangObj.name} and ${targetLangObj.name})`}
                  >
                    <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                    <span className="sm:hidden">Swap languages</span>
                  </button>
                </div>

                <LanguageSelector
                  id="comm-target-lang"
                  label="To"
                  value={targetLanguage}
                  onChange={onSelectTargetLanguage}
                  languages={TRAVEL_LANGUAGES}
                />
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
                  Built-in preset phrase translations, symbols, typing, and
                  voice playback continue working without any API key.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleTranslate}
                  disabled={!trimmedMessage || isTranslating}
                  aria-label={`Translate message from ${sourceLangObj.name} to ${targetLangObj.name}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#8F530B] hover:bg-[#734208] dark:bg-[#E5A65B] dark:hover:bg-[#D59445] disabled:opacity-50 disabled:cursor-not-allowed text-white dark:text-[#1A1307] font-semibold text-base transition-colors cursor-pointer shadow-xs text-center leading-snug"
                >
                  <Languages className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isTranslating
                      ? 'Translating...'
                      : `Translate to ${targetLangObj.nativeName}`}
                  </span>
                </button>
              </div>

              <TranslationStatusIndicator
                status={translationStatus}
                message={
                  translationStatus === 'translating'
                    ? `Translating to ${translatedLangObj.nativeName} (${translatedLangObj.locale})...`
                    : translationStatus === 'complete'
                      ? providerInfo?.isPresetFallback
                        ? `Preset phrasebook translation in ${translatedLangObj.nativeName} (no API key needed). Review before speaking.`
                        : `Translated to ${translatedLangObj.nativeName}. Review or edit before speaking.`
                      : translationError
                }
                onRetry={retryTranslation}
                canRetry={Boolean(lastRequest)}
              />

              {(translationStatus === 'api-key-missing' ||
                translationStatus === 'no-internet' ||
                translationStatus === 'provider-unavailable') && (
                <div className="rounded-2xl bg-[#FAF9F6] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-[#4E5B61] dark:text-[#B6C5D3]">
                    Preset phrasebook fallback (works offline &amp; without API key):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_FALLBACK_SUGGESTIONS.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handlePhraseClick(item.key)}
                        className="inline-flex items-center min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#344656] hover:border-[#0F6668] dark:hover:border-[#2CA8AA] text-xs sm:text-sm font-semibold text-[#263238] dark:text-[#F1F5F8] transition-colors cursor-pointer"
                      >
                        {item.key}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hasTranslatedOutput && (
                <div className="rounded-2xl bg-[#F4F8FB] dark:bg-[#121B23] border border-[#C7DAEC] dark:border-[#2C3C4B] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="comm-translated-output"
                      className="text-sm font-bold text-[#153A66] dark:text-[#93C5FD]"
                    >
                      Translated · {translatedLangObj.nativeName} (
                      {translatedLangObj.locale})
                    </label>
                    <span className="text-xs text-[#4E5B61] dark:text-[#B6C5D3]">
                      Editable
                    </span>
                  </div>

                  <textarea
                    id="comm-translated-output"
                    rows={2}
                    value={translatedText}
                    onChange={(e) => setTranslatedText(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#17212B] border border-[#B8CDE0] dark:border-[#344656] p-3.5 text-lg sm:text-xl font-semibold text-[#263238] dark:text-[#F1F5F8] leading-snug resize-y focus:border-[#0F6668]"
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isSpeaking ? (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        aria-label="Stop speaking translation"
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#B42318] hover:bg-[#911B12] text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                        <span>Stop</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSpeakTranslation}
                        disabled={!isTtsSupported || !trimmedTranslation}
                        aria-label={`Speak ${translatedLangObj.name} translation aloud`}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F6668] hover:bg-[#0B4E50] dark:bg-[#2CA8AA] dark:hover:bg-[#218F91] disabled:opacity-45 disabled:cursor-not-allowed text-white dark:text-[#0E151B] text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Speak {translatedLangObj.nativeName}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleCopyTranslation}
                      aria-label={
                        copiedTranslation
                          ? 'Translated text copied'
                          : 'Copy translated text'
                      }
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#17212B] border border-[#C5D2DF] dark:border-[#344656] hover:bg-[#EEF4FA] dark:hover:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {copiedTranslation ? (
                        <Check className="w-4 h-4 text-[#1E6F43] dark:text-[#4ADE80]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
                      )}
                      <span>{copiedTranslation ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}

              <p className="flex items-start gap-2 text-xs text-[#4E5B61] dark:text-[#B6C5D3] leading-relaxed">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
                <span>
                  Privacy: When you translate, only text (never audio) is sent
                  to the server translation provider and is not stored.
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* High-Contrast Screen Display Card */}
        <section
          aria-labelledby="message-preview-heading"
          className="lg:col-span-5 min-w-0"
        >
          <div className="rounded-2xl sm:rounded-3xl bg-[#10262A] dark:bg-[#17212B] border border-[#1B3A40] dark:border-[#2C3C4B] text-white p-5 sm:p-8 shadow-xs space-y-4 min-h-[180px] sm:min-h-[240px] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 text-[#B6D7DC]">
              <div className="flex items-center gap-2 min-w-0">
                <Eye className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2
                  id="message-preview-heading"
                  className="font-display text-base sm:text-lg font-semibold text-white truncate"
                >
                  Screen display preview
                </h2>
              </div>
              <span className="text-xs sm:text-sm text-[#B6D7DC] shrink-0">
                {isSpeaking
                  ? 'Speaking now'
                  : hasTranslatedOutput
                    ? translatedLangObj.nativeName
                    : sourceLangObj.nativeName}
              </span>
            </div>

            <div
              aria-live="polite"
              className="py-3 sm:py-4 flex-1 flex flex-col justify-center gap-3 min-w-0"
            >
              {hasTranslatedOutput ? (
                <>
                  <p className="font-display text-xl sm:text-3xl font-bold leading-snug tracking-tight text-white break-words w-full">
                    {trimmedTranslation}
                  </p>
                  {trimmedMessage && (
                    <p className="text-sm text-[#B6D7DC] border-t border-white/15 pt-3 break-words">
                      {trimmedMessage}
                    </p>
                  )}
                </>
              ) : trimmedMessage ? (
                <p className="font-display text-xl sm:text-3xl font-bold leading-snug tracking-tight text-white break-words w-full">
                  {trimmedMessage}
                </p>
              ) : (
                <p className="text-sm sm:text-lg text-[#B6D7DC] leading-relaxed">
                  Tap symbols, pick a visual phrase, or type a message to show
                  large high-contrast text to someone nearby.
                </p>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#A5C6CB] pt-3 border-t border-white/15">
              Show to nearby listener · Speech playback {isSpeaking ? 'active' : 'ready'}
            </p>
          </div>
        </section>
      </div>

      {/* VISUAL COMMUNICATION BUILDER */}
      <SymbolBuilder
        selectedSymbols={selectedSymbols}
        onChangeSymbols={setSelectedSymbols}
        onSentenceGenerated={handleBuilderSentence}
      />

      {/* QUICK EMERGENCY BAR */}
      <section
        ref={urgentSectionRef}
        aria-labelledby="urgent-help-heading"
        className="rounded-2xl bg-[#FEF4F2] dark:bg-[#2E1618] border border-[#E8B8B2] dark:border-[#6E2D32] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#8A1C1C] dark:text-[#FCA5A5]">
            <Siren className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2
              id="urgent-help-heading"
              className="font-display text-base sm:text-lg font-bold"
            >
              Emergency shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setPhraseSearch('');
              onSelectCategory('emergency');
            }}
            className="text-xs sm:text-sm font-semibold text-[#8A1C1C] dark:text-[#FCA5A5] underline underline-offset-4 hover:opacity-80 min-h-[44px] px-2 cursor-pointer"
          >
            View all Emergency phrases
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {URGENT_PHRASES.map((item) => {
            const isSelected = message.trim() === item.text;
            const Icon = getSymbolIcon(item.iconKey);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePhraseClick(item.text)}
                aria-pressed={isSelected}
                className={`min-h-[56px] px-4 py-3 rounded-xl border text-left font-display font-semibold text-sm sm:text-base flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#B42318] border-[#B42318] text-white'
                    : 'bg-white dark:bg-[#1E1214] border-[#E5B8B2] dark:border-[#6E2D32] text-[#5B1410] dark:text-[#FECACA] hover:bg-[#FCEAE7] dark:hover:bg-[#3A1C1E]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.text}</span>
                </span>
                {isSelected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* VISUAL PHRASEBOOK */}
      <section
        ref={phraseLibraryRef}
        aria-labelledby="phrases-library-heading"
        className="space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2
              id="phrases-library-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#263238] dark:text-[#F1F5F8]"
            >
              Visual Phrasebook
            </h2>
            <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#B6C5D3]">
              Tap any card to display, edit, copy, or speak. Active language:{' '}
              <span className="font-semibold text-[#0F6668] dark:text-[#5AD3D5]">
                {sourceLangObj.nativeName}
              </span>
              .
            </p>
          </div>

          <div className="w-full md:w-80 space-y-1">
            <label
              htmlFor="phrase-search-input"
              className="text-xs sm:text-sm font-semibold text-[#263238] dark:text-[#E2EBF2] block"
            >
              Search phrases
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-[#4E5B61] dark:text-[#9AA8BD] pointer-events-none absolute left-3.5"
                aria-hidden="true"
              />
              <input
                id="phrase-search-input"
                type="search"
                value={phraseSearch}
                onChange={(e) => setPhraseSearch(e.target.value)}
                placeholder="Search e.g. water, auto, doctor..."
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#17212B] border border-[#CFCAC0] dark:border-[#344656] pl-10 pr-11 py-2 text-sm sm:text-base text-[#263238] dark:text-[#F1F5F8] placeholder:text-[#687376] dark:placeholder:text-[#7E90A2] focus:border-[#0F6668] dark:focus:border-[#2CA8AA]"
              />
              {phraseSearch && (
                <button
                  type="button"
                  onClick={() => setPhraseSearch('')}
                  aria-label="Clear phrase search"
                  className="absolute right-0.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4E5B61] dark:text-[#B6C5D3] hover:text-[#263238] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {!normalizedSearch && (
          <CategoryFilter
            categories={COMMUNICATION_CATEGORIES}
            selectedCategoryId={activeCategory.id}
            onSelectCategory={onSelectCategory}
          />
        )}

        {normalizedSearch && (
          <p className="text-sm text-[#4E5B61] dark:text-[#B6C5D3]" role="status" aria-live="polite">
            Showing {displayedPhrases.length}{' '}
            {displayedPhrases.length === 1 ? 'phrase' : 'phrases'} matching
            &ldquo;{phraseSearch.trim()}&rdquo; across all categories.
          </p>
        )}

        {displayedPhrases.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-6 text-center space-y-3">
            <p className="text-base font-semibold text-[#263238] dark:text-[#F1F5F8]">
              No visual phrases match &ldquo;{phraseSearch.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setPhraseSearch('')}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-[#EEF4F5] dark:bg-[#1F2C38] hover:bg-[#DCE9EC] dark:hover:bg-[#273848] text-[#0F6668] dark:text-[#5AD3D5] text-sm font-semibold cursor-pointer"
            >
              Clear search and browse categories
            </button>
          </div>
        ) : (
          <div
            role="region"
            aria-label={
              normalizedSearch
                ? 'Matching visual phrases'
                : `${activeCategory.label} visual phrases`
            }
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4"
          >
            {displayedPhrases.map((phrase) => {
              const isSelected = message.trim() === phrase.text;
              const Icon = getSymbolIcon(phrase.iconKey);
              const presetPreview =
                selectedLanguage !== 'en'
                  ? findPresetTranslation({
                      text: phrase.text,
                      sourceLanguage: 'en',
                      targetLanguage: selectedLanguage,
                    })
                  : null;

              return (
                <div
                  key={phrase.id}
                  className={`rounded-2xl border p-3.5 sm:p-4 transition-all duration-150 flex items-center justify-between gap-2.5 sm:gap-3 min-w-0 ${
                    isSelected
                      ? 'bg-[#E8F3F5] dark:bg-[#143538] border-[#0F6668] dark:border-[#2CA8AA] text-[#0D3C42] dark:text-[#E6FAFB] shadow-xs'
                      : 'bg-white dark:bg-[#17212B] border-[#E2DFD6] dark:border-[#2C3C4B] text-[#263238] dark:text-[#F1F5F8] hover:border-[#0F6668] dark:hover:border-[#2CA8AA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePhraseClick(phrase.text)}
                    aria-pressed={isSelected}
                    className="flex-1 min-w-0 text-left flex items-center gap-3 min-h-[56px] cursor-pointer"
                  >
                    <span
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#0F6668] dark:bg-[#2CA8AA] text-white dark:text-[#0E151B]'
                          : 'bg-[#F0F5F5] dark:bg-[#1F2C38] text-[#0F6668] dark:text-[#5AD3D5]'
                      }`}
                    >
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                    </span>

                    <span className="min-w-0 space-y-0.5">
                      <span className="text-xs font-bold text-[#0F6668] dark:text-[#5AD3D5] block">
                        {phrase.shortLabel}
                        {normalizedSearch ? ` · ${phrase.categoryLabel}` : ''}
                      </span>
                      <span className="font-display text-base font-semibold leading-snug block break-words">
                        {phrase.text}
                      </span>
                      {presetPreview ? (
                        <span className="text-xs font-medium text-[#0F6668] dark:text-[#7CE0E2] block break-words">
                          {sourceLangObj.nativeName}: {presetPreview.translatedText}
                        </span>
                      ) : (
                        <span className="text-xs text-[#4E5B61] dark:text-[#B6C5D3] block">
                          Language: {sourceLangObj.nativeName}
                        </span>
                      )}
                    </span>
                  </button>

                  {isTtsSupported && (
                    <button
                      type="button"
                      onClick={(e) => handleQuickSpeakPhrase(e, phrase.text)}
                      aria-label={`Speak "${phrase.text}"`}
                      className="inline-flex flex-col items-center justify-center min-h-[48px] min-w-[48px] px-2.5 py-2 rounded-xl bg-[#EEF5F6] dark:bg-[#1F2C38] hover:bg-[#0F6668] dark:hover:bg-[#2CA8AA] text-[#0F6668] dark:text-[#5AD3D5] hover:text-white dark:hover:text-[#0E151B] transition-colors cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      <span className="text-[11px] font-semibold mt-0.5">Speak</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
