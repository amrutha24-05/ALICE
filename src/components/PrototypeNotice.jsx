import { Info, X } from 'lucide-react';

export default function PrototypeNotice({ message, onDismiss }) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start justify-between gap-3 rounded-2xl bg-[#EBF4F6] border border-[#B7D6DC] px-4 py-3.5 text-[#113C43]"
    >
      <div className="flex items-start gap-3">
        <Info className="w-5 h-5 text-[#0F5C66] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm sm:text-base font-medium leading-snug">
          {message}
        </p>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#0F5C66] hover:bg-[#D8EBEE] transition-colors shrink-0 cursor-pointer"
          aria-label="Dismiss notice"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
