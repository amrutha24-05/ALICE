import {
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Gauge,
  LoaderCircle,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import VoiceStatusIndicator from './VoiceStatusIndicator.jsx';

const SPEECH_RATES = [
  { value: 0.75, label: 'Slow' },
  { value: 0.95, label: 'Normal' },
  { value: 1.15, label: 'Fast' },
];

export default function SpeakingControls({
  isSupported,
  status,
  isSpeaking,
  hasMessage = true,
  canReplay,
  voices,
  selectedVoiceURI,
  onSelectVoiceURI,
  speechRate = 0.95,
  onChangeSpeechRate,
  voiceWarning,
  errorMessage,
  activeVoice,
  hasNativeOrBaseMatch,
  languageName,
  languageLocale,
  testResult,
  onSpeak,
  onStop,
  onReplay,
  onTestVoice,
}) {
  const getDetailText = () => {
    if (errorMessage) {
      return errorMessage;
    }
    if (status === 'speaking') {
      return activeVoice
        ? `Speaking in ${activeVoice.lang} using "${activeVoice.name}".`
        : `Speaking in ${languageName} (${languageLocale}).`;
    }
    if (status === 'stopped') {
      return 'Playback stopped. Tap Speak or Replay when ready.';
    }
    if (status === 'unavailable') {
      return `No ${languageName} (${languageLocale}) voice is available, or speech synthesis is unsupported. You can still read or copy your message.`;
    }
    return `Ready to speak in ${languageName} (${languageLocale}).`;
  };

  const selectValue =
    selectedVoiceURI ||
    (hasNativeOrBaseMatch && activeVoice ? activeVoice.voiceURI : '');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-stretch gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onSpeak}
          disabled={!isSupported || isSpeaking || !hasMessage}
          aria-label={`Speak message in ${languageName}`}
          className="flex-1 min-w-[128px] sm:flex-initial inline-flex items-center justify-center gap-2 min-h-[50px] sm:min-h-[52px] px-5 sm:px-6 py-3 rounded-xl bg-[#0F6668] hover:bg-[#0B4E50] dark:bg-[#2CA8AA] dark:hover:bg-[#218F91] disabled:bg-[#9DB6BA] dark:disabled:bg-[#2A4248] disabled:cursor-not-allowed text-white dark:text-[#0E151B] font-semibold text-base sm:text-lg transition-colors cursor-pointer shadow-xs text-center leading-snug"
        >
          <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{isSpeaking ? 'Speaking...' : 'Speak'}</span>
        </button>

        {isSpeaking && (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop speaking immediately"
            className="flex-1 min-w-[110px] sm:flex-initial inline-flex items-center justify-center gap-2 min-h-[50px] sm:min-h-[52px] px-5 py-3 rounded-xl bg-[#B42318] hover:bg-[#911B12] text-white font-semibold text-base transition-colors cursor-pointer shadow-xs text-center leading-snug"
          >
            <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>Stop</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReplay}
          disabled={!isSupported || isSpeaking || !canReplay}
          className="flex-1 min-w-[116px] sm:flex-initial inline-flex items-center justify-center gap-2 min-h-[50px] sm:min-h-[52px] px-4 py-3 rounded-xl bg-white dark:bg-[#1F2C38] border border-[#CFCAC0] dark:border-[#344656] hover:border-[#0F6668] dark:hover:border-[#2CA8AA] hover:bg-[#F3F9FA] dark:hover:bg-[#263645] disabled:opacity-45 disabled:cursor-not-allowed text-[#263238] dark:text-[#F1F5F8] font-semibold text-base transition-colors cursor-pointer text-center leading-snug"
          aria-label="Replay last spoken message"
        >
          <RotateCcw className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5] shrink-0" aria-hidden="true" />
          <span>Replay</span>
        </button>
      </div>

      {!hasMessage && isSupported && !isSpeaking && (
        <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
          Tap symbols, choose a phrase, or type a message to enable Speak.
        </p>
      )}

      {(status !== 'idle' || errorMessage) && (
        <VoiceStatusIndicator
          status={status}
          detail={getDetailText()}
          compact
        />
      )}

      {isSupported && (
        <div
          className={`rounded-2xl border p-4 space-y-3.5 ${
            voiceWarning
              ? 'bg-[#FDF6EB] dark:bg-[#2C2111] border-[#E5A65B] dark:border-[#8C6127] text-[#5A3A07] dark:text-[#FAD8A0]'
              : 'bg-[#F8F7F3] dark:bg-[#121B23] border-[#E2DFD6] dark:border-[#2C3C4B] text-[#263238] dark:text-[#E2EBF2]'
          }`}
        >
          {voiceWarning ? (
            <p className="text-sm font-medium leading-snug">{voiceWarning}</p>
          ) : (
            <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
              {activeVoice
                ? `Active voice: ${activeVoice.name} (${activeVoice.lang})`
                : `Voice matching ${languageName} (${languageLocale})`}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0 space-y-1.5">
              <label
                htmlFor="tts-voice-fallback-select"
                className="block text-xs sm:text-sm font-semibold"
              >
                Available device voices ({voices.length})
              </label>
              <div className="relative">
                <select
                  id="tts-voice-fallback-select"
                  value={selectValue}
                  onChange={(e) => onSelectVoiceURI(e.target.value)}
                  disabled={voices.length === 0}
                  className="w-full appearance-none rounded-xl bg-white dark:bg-[#17212B] border border-[#CFCAC0] dark:border-[#344656] pl-3.5 pr-10 py-2.5 text-sm font-medium text-[#263238] dark:text-[#F1F5F8] min-h-[44px] cursor-pointer disabled:opacity-60"
                >
                  <option value="">
                    {hasNativeOrBaseMatch && activeVoice
                      ? `Auto (${activeVoice.name} · ${activeVoice.lang})`
                      : `Auto (${languageName} ${languageLocale} — not found)`}
                  </option>
                  {voices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-[#4E5B61] dark:text-[#B6C5D3] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onTestVoice}
              disabled={isSpeaking}
              aria-label={`Test ${languageName} voice output`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#17212B] border border-[#0F6668] dark:border-[#2CA8AA] text-[#0F6668] dark:text-[#5AD3D5] hover:bg-[#EBF4F6] dark:hover:bg-[#1F2C38] disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-sm transition-colors cursor-pointer shrink-0 text-center leading-snug"
            >
              <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Test Voice</span>
            </button>
          </div>

          {onChangeSpeechRate && (
            <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold">
                <Gauge className="w-4 h-4 opacity-80" aria-hidden="true" />
                <span>Speech speed</span>
              </span>
              <div
                role="group"
                aria-label="Speech speed"
                className="grid grid-cols-3 sm:inline-flex rounded-xl bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#344656] p-1 gap-1 w-full min-[380px]:w-auto"
              >
                {SPEECH_RATES.map((option) => {
                  const active = Math.abs(speechRate - option.value) < 0.05;
                  return (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => onChangeSpeechRate(option.value)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F6668] dark:bg-[#2CA8AA] text-white dark:text-[#0E151B]'
                          : 'text-[#263238] dark:text-[#E2EBF2] hover:bg-[#EFECE4] dark:hover:bg-[#243342]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {testResult && testResult.state !== 'idle' && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium border ${
                testResult.state === 'success'
                  ? 'bg-[#E9F5EE] dark:bg-[#132E20] border-[#1E6F43] dark:border-[#2F9E62] text-[#144B2D] dark:text-[#A7F3D0]'
                  : testResult.state === 'error'
                    ? 'bg-[#FEF2F2] dark:bg-[#35171A] border-[#DC2626] dark:border-[#B91C1C] text-[#8A1C1C] dark:text-[#FCA5A5]'
                    : 'bg-[#EEF3FA] dark:bg-[#1A273B] border-[#1D4E89] dark:border-[#4B7EC2] text-[#153A66] dark:text-[#BFDBFE]'
              }`}
            >
              {testResult.state === 'success' && (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              {testResult.state === 'error' && (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              {testResult.state === 'testing' && (
                <LoaderCircle className="w-4 h-4 shrink-0 mt-0.5 animate-spin" aria-hidden="true" />
              )}
              <span className="leading-snug">{testResult.message}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
