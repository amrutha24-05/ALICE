import { Mic, MicOff, Square } from 'lucide-react';

export default function MicrophoneButton({
  isSupported,
  isListening,
  isProcessing,
  languageLabel,
  onStart,
  onStop,
  fullWidth = false,
}) {
  if (!isSupported) {
    return (
      <button
        type="button"
        disabled
        aria-label="Speech recognition unavailable in this browser"
        className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F2F0EA] dark:bg-[#1A242E] border border-[#D8D4C9] dark:border-[#2C3C4B] text-[#5B6669] dark:text-[#8E9AAF] font-semibold text-sm sm:text-base cursor-not-allowed text-center leading-snug ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Voice input unavailable</span>
      </button>
    );
  }

  if (isListening || isProcessing) {
    return (
      <button
        type="button"
        onClick={onStop}
        aria-pressed="true"
        aria-label={`Stop listening in ${languageLabel}`}
        className={`inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#B42318] hover:bg-[#911B12] text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer shadow-xs text-center leading-snug ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
        <span>Stop Listening</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onStart}
      aria-pressed="false"
      aria-label={`Start listening in ${languageLabel}. Browser will ask for microphone permission on first use.`}
      className={`inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#17212B] border border-[#0F6668] dark:border-[#2CA8AA] text-[#0F6668] dark:text-[#5AD3D5] hover:bg-[#EBF4F6] dark:hover:bg-[#1F2C38] font-semibold text-sm sm:text-base transition-colors cursor-pointer text-center leading-snug ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Start Listening</span>
    </button>
  );
}
