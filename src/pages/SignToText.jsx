import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  Copy,
  Hand,
  Info,
  Languages,
  Loader2,
  Lock,
  MessageSquareText,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Video,
  Volume2,
} from 'lucide-react';
import LanguageSelector from '../components/LanguageSelector.jsx';
import SpeakingControls from '../components/SpeakingControls.jsx';
import TranslationStatusIndicator from '../components/TranslationStatusIndicator.jsx';
import { TRAVEL_LANGUAGES, getLanguageByCode } from '../data/languages.js';
import { useSignRecognition } from '../hooks/useSignRecognition.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';
import { useTranslation } from '../hooks/useTranslation.js';
import { SIGN_LANGUAGE_OPTIONS } from '../recognition/index.js';
import { isCoarsePointerDevice } from '../utils/mobileFocus.js';

const SIGN_STEPS = [
  { icon: Hand, label: 'Pick ISL or ASL' },
  { icon: Camera, label: 'Start camera' },
  { icon: Plus, label: 'Add recognized words' },
  { icon: Volume2, label: 'Speak in chosen voice' },
];

export default function SignToText({
  selectedLanguage,
  onSelectLanguage,
  onUseInCommunication,
}) {
  const [copied, setCopied] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState('');
  const textRef = useRef(null);

  const activeSpeechLang = getLanguageByCode(selectedLanguage);

  const {
    signLanguage,
    selectSignLanguage,
    activeConfig,
    supportedSigns,
    videoRef,
    canvasRef,
    cameraStatus,
    cameraError,
    isCameraActive,
    startCamera,
    stopCamera,
    modelStatus,
    modelError,
    retryLoadModel,
    isPaused,
    togglePause,
    handDetectionStatus,
    detectedHandsCount,
    recognitionStatus,
    recognizedWord,
    confidence,
    sentenceText,
    setSentenceText,
    addRecognizedWord,
    undoLastWord,
    clearSentence,
  } = useSignRecognition('isl');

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
    translate,
    retry: retryTranslation,
    reset: resetTranslation,
  } = useTranslation();

  // Clear translated output when speech language changes or sentence is cleared
  useEffect(() => {
    resetTranslation();
  }, [selectedLanguage, resetTranslation]);

  const handleCopy = async () => {
    const textToCopy = (
      translatedText.trim() && selectedLanguage !== 'en'
        ? translatedText
        : sentenceText
    ).trim();
    if (!textToCopy) return;
    try {
      await navigator.clipboard?.writeText(textToCopy);
      setCopied(true);
      setSrAnnouncement('Sentence copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSrAnnouncement('Could not copy automatically.');
    }
  };

  const handleAddWord = () => {
    if (!recognizedWord) return;
    const added = addRecognizedWord(recognizedWord);
    if (added) {
      resetTranslation();
      setSrAnnouncement(`Added ${recognizedWord} to sentence.`);
    }
  };

  const handleUndo = () => {
    undoLastWord();
    resetTranslation();
    setSrAnnouncement('Removed last word from sentence.');
  };

  const handleClear = () => {
    if (isSpeaking) stopSpeaking();
    clearSentence();
    resetTranslation();
    setCopied(false);
    setSrAnnouncement('Sentence cleared.');
    if (textRef.current && !isCoarsePointerDevice()) {
      textRef.current.focus({ preventScroll: true });
    }
  };

  const handleTranslateSentence = async () => {
    const clean = sentenceText.trim();
    if (!clean || selectedLanguage === 'en') return;
    const res = await translate({
      text: clean,
      sourceLanguage: 'en',
      targetLanguage: selectedLanguage,
    });
    if (res?.translatedText) {
      setSrAnnouncement(`Translated to ${activeSpeechLang.name}: ${res.translatedText}`);
    }
  };

  const getSpeakableText = () => {
    if (selectedLanguage !== 'en' && translatedText.trim()) {
      return translatedText.trim();
    }
    return sentenceText.trim();
  };

  const getCameraStatusText = () => {
    switch (cameraStatus) {
      case 'requesting':
        return 'Waiting for browser camera permission...';
      case 'active':
        return isPaused
          ? 'Camera active · Recognition paused by user'
          : 'Camera active · Local MediaPipe processing only (no video saved or uploaded)';
      case 'permission-denied':
        return 'Camera permission denied';
      case 'unavailable':
        return 'Camera unavailable on this device or browser';
      case 'error':
        return 'Camera could not start';
      default:
        return 'Camera is off · Starts only when you tap Start Camera';
    }
  };

  const getHandDetectionLabel = () => {
    switch (handDetectionStatus) {
      case 'paused':
        return 'Paused';
      case 'hand-detected':
        return detectedHandsCount === 1
          ? '1 hand detected'
          : `${detectedHandsCount} hands detected`;
      case 'no-hand':
        return 'No hand detected';
      default:
        return 'Inactive';
    }
  };

  const getRecognitionStatusLabel = () => {
    if (modelStatus === 'loading' || recognitionStatus === 'loading-model') {
      return `Loading ${activeConfig.shortLabel} hand landmark model...`;
    }
    if (modelStatus === 'error' || recognitionStatus === 'error') {
      return 'Model failed to load';
    }
    switch (recognitionStatus) {
      case 'paused':
        return 'Recognition paused';
      case 'waiting-for-hand':
        return 'Waiting for hand in frame';
      case 'stabilizing':
        return 'Hold sign steady...';
      case 'recognized':
        return `Recognized (${activeConfig.shortLabel})`;
      case 'not-recognized':
        return 'Sign not recognized';
      default:
        return 'Ready when camera starts';
    }
  };

  const speakableText = getSpeakableText();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-5 sm:space-y-8 focus:outline-none"
    >
      <div className="sr-only" role="status" aria-live="polite">
        {srAnnouncement}
      </div>

      {/* Top Header: Sign Language Selector (ISL vs ASL) + Independent Spoken Language Selector */}
      <section
        aria-labelledby="sign-language-heading"
        className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 sm:gap-5">
          <div className="space-y-1 max-w-2xl min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#7D364B] dark:text-[#E0A3B3]">
              {activeConfig.scopeLabel}
            </p>
            <h2
              id="sign-language-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#263238] dark:text-[#F1F5F8]"
            >
              Sign to Text Camera
            </h2>
            <p className="text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
              Choose your sign language below independently from your spoken
              voice output language.
            </p>
          </div>

          <div className="w-full lg:w-72 shrink-0">
            <LanguageSelector
              id="sign-speech-language-select"
              label="Spoken output language"
              value={selectedLanguage}
              onChange={onSelectLanguage}
              languages={TRAVEL_LANGUAGES}
              compact
            />
          </div>
        </div>

        {/* Prominent Sign-Language Switcher: ISL (Default) vs ASL */}
        <div
          role="radiogroup"
          aria-label="Select sign language recognition model"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5"
        >
          {SIGN_LANGUAGE_OPTIONS.map((option) => {
            const isSelected = signLanguage === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  selectSignLanguage(option.id);
                  setSrAnnouncement(`Switched sign recognition language to ${option.name}.`);
                }}
                className={`text-left rounded-2xl border p-3 sm:p-4 transition-all cursor-pointer min-h-[64px] sm:min-h-[76px] flex items-start justify-between gap-2.5 sm:gap-3 ${
                  isSelected
                    ? 'bg-[#E8F3F5] dark:bg-[#143538] border-[#0F6668] dark:border-[#2CA8AA] shadow-xs'
                    : 'bg-[#FAF9F6] dark:bg-[#121B23] border-[#E2DFD6] dark:border-[#2C3C4B] hover:border-[#0F6668] dark:hover:border-[#2CA8AA]'
                }`}
              >
                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className="text-xl sm:text-2xl leading-none mt-0.5 shrink-0"
                  >
                    {option.flag}
                  </span>
                  <div className="min-w-0 space-y-0.5 sm:space-y-1">
                    <span className="font-display text-sm sm:text-lg font-bold text-[#263238] dark:text-[#F1F5F8] block break-words">
                      {option.name}
                    </span>
                    <span className="text-xs text-[#4E5B61] dark:text-[#B6C5D3] block leading-snug">
                      {option.numHands === 2
                        ? '1-hand & 2-hand model'
                        : '1-hand ASL model'}
                      {' · '}
                      {option.id === 'isl' ? 'Default (India)' : 'US / Intl'}
                    </span>
                  </div>
                </div>
                {isSelected && (
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#0F6668] dark:bg-[#2CA8AA] text-white dark:text-[#0E151B] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <ol
          aria-label="How Sign to Text works"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3"
        >
          {SIGN_STEPS.map((step, index) => {
            const StepIcon = step.icon;
            return (
              <li
                key={step.label}
                className="flex items-center gap-2 sm:gap-3 rounded-xl sm:rounded-2xl bg-[#F7F5F0] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-2.5 sm:p-3.5 min-w-0"
              >
                <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FBF0F3] dark:bg-[#3A2029] text-[#7D364B] dark:text-[#E0A3B3] flex items-center justify-center shrink-0">
                  <StepIcon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <span className="text-[11px] sm:text-xs font-semibold text-[#4E5B61] dark:text-[#9AA8BD] block tabular-nums">
                    Step {index + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#263238] dark:text-[#F1F5F8] leading-snug block break-words">
                    {step.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Main Two-Column Workspace: Camera + Live Recognition | Sentence Editor + Speech Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* LEFT COLUMN: Camera + Real Hand Landmark Detection + Isolated Sign Output */}
        <section
          aria-labelledby="camera-preview-heading"
          className="lg:col-span-6 min-w-0 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-6 shadow-xs space-y-3.5 sm:space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              id="camera-preview-heading"
              className="font-display text-base sm:text-lg font-bold text-[#263238] dark:text-[#F1F5F8] flex items-center gap-2 min-w-0"
            >
              <Video className="w-5 h-5 text-[#0F6668] dark:text-[#5AD3D5] shrink-0" aria-hidden="true" />
              <span className="truncate">Camera &amp; Live Detection</span>
            </h3>

            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EEF5F6] dark:bg-[#1F2C38] text-[#0F6668] dark:text-[#5AD3D5] shrink-0">
              {activeConfig.flag} {activeConfig.shortLabel} Active
            </span>
          </div>

          <div className="relative aspect-[4/3] sm:aspect-video max-h-[38dvh] sm:max-h-[420px] w-full rounded-2xl overflow-hidden bg-[#121B23] border border-[#2C3C4B] flex items-center justify-center">
            {isCameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  aria-label={`Live local camera preview for ${activeConfig.name}`}
                  className="w-full h-full object-cover -scale-x-100"
                />
                <canvas
                  ref={canvasRef}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none"
                />
              </>
            ) : (
              <div className="p-4 sm:p-6 text-center space-y-2 max-w-sm">
                <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-2xl bg-[#1F2C38] text-[#B6C5D3] flex items-center justify-center">
                  <CameraOff className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
                </div>
                <p className="text-sm sm:text-base font-semibold text-white">
                  Camera preview is off
                </p>
                <p className="text-xs sm:text-sm text-[#B6C5D3]">
                  Tap Start Camera below to run local {activeConfig.shortLabel}{' '}
                  hand landmark recognition in your browser.
                </p>
              </div>
            )}
          </div>

          {/* Camera & Pause Controls */}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
            {isCameraActive ? (
              <>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-4 sm:px-5 py-2.5 rounded-xl bg-[#B42318] hover:bg-[#911B12] text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>Stop Camera</span>
                </button>

                <button
                  type="button"
                  onClick={togglePause}
                  aria-pressed={isPaused}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#CFCAC0] dark:border-[#344656] bg-[#FAF9F6] dark:bg-[#1F2C38] hover:bg-[#EFECE4] dark:hover:bg-[#273848] text-[#263238] dark:text-[#F1F5F8] font-semibold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  {isPaused ? (
                    <>
                      <Play className="w-4 h-4 shrink-0 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
                      <span>Resume Recognition</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4 shrink-0 text-[#8F530B] dark:text-[#F0B86E]" aria-hidden="true" />
                      <span>Pause Recognition</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                disabled={cameraStatus === 'requesting'}
                className="min-[360px]:col-span-2 sm:w-auto w-full inline-flex items-center justify-center gap-2.5 min-h-[50px] sm:min-h-[52px] px-6 py-3 rounded-xl bg-[#0F6668] hover:bg-[#0B4E50] dark:bg-[#2CA8AA] dark:hover:bg-[#218F91] disabled:opacity-60 text-white dark:text-[#0E151B] font-semibold text-base transition-colors cursor-pointer"
              >
                <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {cameraStatus === 'requesting'
                    ? 'Requesting Permission...'
                    : 'Start Camera'}
                </span>
              </button>
            )}
          </div>

          {/* Camera & Model Status Alerts */}
          <div
            role="status"
            aria-live="polite"
            className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-start gap-2.5 ${
              cameraError
                ? 'bg-[#FEF2F2] dark:bg-[#35171A] border-[#DC2626] dark:border-[#B91C1C] text-[#8A1C1C] dark:text-[#FCA5A5]'
                : isCameraActive
                  ? 'bg-[#E9F5EE] dark:bg-[#132E20] border-[#1E6F43] dark:border-[#2F9E62] text-[#144B2D] dark:text-[#A7F3D0]'
                  : 'bg-[#F7F5F0] dark:bg-[#121B23] border-[#E2DFD6] dark:border-[#2C3C4B] text-[#263238] dark:text-[#E2EBF2]'
            }`}
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{cameraError || getCameraStatusText()}</span>
          </div>

          {modelStatus === 'loading' && (
            <div
              role="status"
              className="rounded-2xl bg-[#F4F8FB] dark:bg-[#121B23] border border-[#C7DAEC] dark:border-[#2C3C4B] px-4 py-3 text-sm font-medium text-[#153A66] dark:text-[#93C5FD] flex items-center gap-2.5"
            >
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>
                Loading {activeConfig.name} landmark pipeline ({activeConfig.numHands}{' '}
                {activeConfig.numHands === 1 ? 'hand' : 'hands'})...
              </span>
            </div>
          )}

          {modelStatus === 'error' && (
            <div
              role="alert"
              className="rounded-2xl bg-[#FEF2F2] dark:bg-[#35171A] border border-[#DC2626] dark:border-[#B91C1C] p-4 space-y-2.5 text-sm text-[#8A1C1C] dark:text-[#FCA5A5]"
            >
              <div className="flex items-start gap-2.5 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {modelError || `Could not load ${activeConfig.shortLabel} hand landmark model.`}
                </span>
              </div>
              <p className="text-xs opacity-90">
                You can retry loading, switch sign language, or type and speak
                your message manually on the right.
              </p>
              <button
                type="button"
                onClick={retryLoadModel}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#1F2C38] border border-[#E5B8B2] dark:border-[#7F1D1D] text-xs font-semibold text-[#8A1C1C] dark:text-[#FECACA] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry Model Load</span>
              </button>
            </div>
          )}

          {/* Live Detection Status Grid */}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3">
            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-3 sm:p-3.5 space-y-1 min-w-0">
              <span className="text-xs font-semibold text-[#4E5B61] dark:text-[#9AA8BD] block">
                Hand detection
              </span>
              <span
                role="status"
                aria-live="polite"
                className={`text-sm font-bold block break-words ${
                  handDetectionStatus === 'hand-detected'
                    ? 'text-[#1E6F43] dark:text-[#4ADE80]'
                    : 'text-[#263238] dark:text-[#F1F5F8]'
                }`}
              >
                {getHandDetectionLabel()}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-3 sm:p-3.5 space-y-1 min-w-0">
              <span className="text-xs font-semibold text-[#4E5B61] dark:text-[#9AA8BD] block">
                Recognition status
              </span>
              <span
                role="status"
                aria-live="polite"
                className={`text-sm font-bold block break-words ${
                  recognitionStatus === 'recognized'
                    ? 'text-[#0F6668] dark:text-[#5AD3D5]'
                    : recognitionStatus === 'not-recognized'
                      ? 'text-[#8F530B] dark:text-[#F0B86E]'
                      : 'text-[#263238] dark:text-[#F1F5F8]'
                }`}
              >
                {getRecognitionStatusLabel()}
              </span>
            </div>
          </div>

          {/* Recognized Isolated Sign Output Card */}
          <div className="rounded-2xl bg-[#F4F8FB] dark:bg-[#121B23] border border-[#C7DAEC] dark:border-[#2C3C4B] p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#153A66] dark:text-[#93C5FD]">
                Recognized sign ({activeConfig.shortLabel})
              </span>
              {confidence > 0 && (
                <span className="text-xs font-semibold tabular-nums text-[#4E5B61] dark:text-[#B6C5D3]">
                  Confidence: {confidence}%
                </span>
              )}
            </div>

            <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-3">
              <p
                aria-live="polite"
                className={`font-display text-xl min-[375px]:text-2xl sm:text-3xl font-bold break-words min-w-0 ${
                  recognizedWord
                    ? 'text-[#0F6668] dark:text-[#5AD3D5]'
                    : 'text-[#4E5B61] dark:text-[#9AA8BD]'
                }`}
              >
                {recognizedWord ||
                  (recognitionStatus === 'not-recognized'
                    ? 'Sign not recognized'
                    : 'No sign confirmed yet')}
              </p>

              <button
                type="button"
                onClick={handleAddWord}
                disabled={!recognizedWord}
                aria-label={
                  recognizedWord
                    ? `Add recognized word ${recognizedWord} to sentence`
                    : 'No recognized word ready to add'
                }
                className="w-full min-[380px]:w-auto shrink-0 inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl bg-[#0F6668] hover:bg-[#0B4E50] dark:bg-[#2CA8AA] dark:hover:bg-[#218F91] disabled:opacity-45 disabled:cursor-not-allowed text-white dark:text-[#0E151B] font-semibold text-sm sm:text-base transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {recognizedWord ? `Add "${recognizedWord}"` : 'Add Word'}
                </span>
              </button>
            </div>

            {confidence > 0 && (
              <div
                aria-hidden="true"
                className="h-2 w-full rounded-full bg-[#DCE6F0] dark:bg-[#1F2C38] overflow-hidden"
              >
                <div
                  className={`h-full transition-all duration-150 ${
                    recognizedWord
                      ? 'bg-[#0F6668] dark:bg-[#2CA8AA]'
                      : 'bg-[#E5A65B]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, confidence))}%` }}
                />
              </div>
            )}
          </div>

          <p className="flex items-start gap-2 text-xs text-[#4E5B61] dark:text-[#B6C5D3] leading-relaxed pt-1">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
            <span>
              Privacy: Video frames are processed locally inside your browser
              using MediaPipe. No recordings are saved or uploaded, and the
              camera stops automatically when you exit this screen.
            </span>
          </p>
        </section>

        {/* RIGHT COLUMN: Sentence Builder, Manual Editor & Independent Spoken Output */}
        <section
          aria-labelledby="recognized-text-heading"
          className="lg:col-span-6 min-w-0 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h3
                id="recognized-text-heading"
                className="font-display text-lg font-bold text-[#263238] dark:text-[#F1F5F8]"
              >
                Sentence &amp; Speech Output
              </h3>
              <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
                {activeConfig.shortLabel} sign input → editable sentence →{' '}
                <span className="font-semibold text-[#0F6668] dark:text-[#5AD3D5]">
                  {activeSpeechLang.nativeName}
                </span>{' '}
                speech output.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!sentenceText.trim()}
                aria-label="Undo last recognized word"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#273746] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Undo</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                disabled={!sentenceText.trim()}
                aria-label={copied ? 'Copied sentence' : 'Copy sentence'}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#273746] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#1E6F43] dark:text-[#4ADE80]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={!sentenceText}
                aria-label="Clear sentence"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#273746] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sign-sentence-input"
              className="text-sm font-semibold text-[#263238] dark:text-[#E2EBF2] block"
            >
              Editable sentence
            </label>
            <textarea
              ref={textRef}
              id="sign-sentence-input"
              rows={3}
              value={sentenceText}
              onChange={(e) => {
                setSentenceText(e.target.value);
                if (translatedText) resetTranslation();
              }}
              placeholder={`Add recognized ${activeConfig.shortLabel} words from the camera or type/edit your sentence here...`}
              className="w-full rounded-2xl bg-[#F7F5F0] dark:bg-[#121B23] border border-[#CFCAC0] dark:border-[#344656] p-3.5 sm:p-4 text-base sm:text-lg text-[#263238] dark:text-[#F1F5F8] placeholder:text-[#687376] dark:placeholder:text-[#7E90A2] leading-relaxed resize-y min-h-[104px] sm:min-h-[124px] focus:border-[#0F6668] dark:focus:border-[#2CA8AA]"
            />
          </div>

          {/* Optional Translate step when speaking in an Indian regional language */}
          {selectedLanguage !== 'en' && (
            <div className="rounded-2xl bg-[#FAF9F6] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <span className="text-xs sm:text-sm font-semibold text-[#263238] dark:text-[#F1F5F8]">
                  Translate recognized words to {activeSpeechLang.nativeName} before speaking
                </span>
                <button
                  type="button"
                  onClick={handleTranslateSentence}
                  disabled={!sentenceText.trim() || isTranslating}
                  className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#8F530B] hover:bg-[#734208] dark:bg-[#E5A65B] dark:hover:bg-[#D59445] disabled:opacity-45 disabled:cursor-not-allowed text-white dark:text-[#1A1307] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Languages className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isTranslating
                      ? 'Translating...'
                      : `Translate to ${activeSpeechLang.nativeName}`}
                  </span>
                </button>
              </div>

              <TranslationStatusIndicator
                status={translationStatus}
                message={
                  translationStatus === 'translating'
                    ? `Translating to ${activeSpeechLang.nativeName}...`
                    : translationStatus === 'complete'
                      ? providerInfo?.isPresetFallback
                        ? `Preset phrasebook translation in ${activeSpeechLang.nativeName} ready to speak.`
                        : `Translated to ${activeSpeechLang.nativeName}. Ready to speak.`
                      : translationError
                }
                onRetry={retryTranslation}
                canRetry={Boolean(lastRequest)}
              />

              {translatedText.trim() && (
                <div className="space-y-1">
                  <label
                    htmlFor="sign-translated-input"
                    className="text-xs font-bold text-[#153A66] dark:text-[#93C5FD] block"
                  >
                    {activeSpeechLang.nativeName} speech text (editable)
                  </label>
                  <textarea
                    id="sign-translated-input"
                    rows={2}
                    value={translatedText}
                    onChange={(e) => setTranslatedText(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#17212B] border border-[#B8CDE0] dark:border-[#344656] p-3 text-base font-semibold text-[#263238] dark:text-[#F1F5F8] resize-y"
                  />
                </div>
              )}
            </div>
          )}

          <SpeakingControls
            isSupported={isTtsSupported}
            status={ttsStatus}
            isSpeaking={isSpeaking}
            hasMessage={Boolean(speakableText)}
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
            languageName={activeSpeechLang.name}
            languageLocale={activeSpeechLang.locale}
            testResult={testResult}
            onSpeak={() => speak(speakableText)}
            onStop={stopSpeaking}
            onReplay={replay}
            onTestVoice={testVoice}
          />

          {onUseInCommunication && (
            <div className="pt-2 border-t border-[#E2DFD6] dark:border-[#2C3C4B]">
              <button
                type="button"
                onClick={() => onUseInCommunication(speakableText || sentenceText)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#EEF5F6] dark:bg-[#1F2C38] hover:bg-[#DCEBED] dark:hover:bg-[#273848] text-[#0F6668] dark:text-[#5AD3D5] text-sm font-semibold transition-colors cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Open in Speak &amp; Communicate</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Honest Supported Vocabulary & Model Limitations Disclosure */}
      <section
        aria-labelledby="supported-signs-heading"
        className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-7 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <h3
              id="supported-signs-heading"
              className="font-display text-lg sm:text-xl font-bold text-[#263238] dark:text-[#F1F5F8]"
            >
              Supported {activeConfig.name} Signs ({supportedSigns.length})
            </h3>
            <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
              Pipeline: <span className="font-semibold">{activeConfig.modelName}</span>
            </p>
          </div>
          <span className="text-xs font-semibold text-[#7D364B] dark:text-[#E0A3B3]">
            Isolated static signs only
          </span>
        </div>

        <p className="text-sm text-[#4E5B61] dark:text-[#B6C5D3] bg-[#FDF6EB] dark:bg-[#2C2111] border border-[#E5A65B] dark:border-[#8C6127] rounded-2xl px-4 py-3">
          {activeConfig.limitationNote} Unrecognized or unsteady gestures display{' '}
          <span className="font-semibold">&ldquo;Sign not recognized&rdquo;</span>{' '}
          instead of guessing.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {supportedSigns.map((sign) => (
            <div
              key={`${activeConfig.id}-${sign.word}`}
              className="rounded-2xl bg-[#FAF9F6] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-3.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-[#0F6668] dark:text-[#5AD3D5]">
                  {sign.word}
                </span>
                <span className="text-xs font-semibold text-[#4E5B61] dark:text-[#9AA8BD]">
                  {sign.handsRequired === 2 ? '2 hands' : '1 hand'}
                </span>
              </div>
              <p className="text-xs text-[#4E5B61] dark:text-[#B6C5D3] leading-relaxed">
                {sign.cue}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
