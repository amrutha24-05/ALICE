import {
  AlertCircle,
  CheckCircle2,
  CloudOff,
  KeyRound,
  LoaderCircle,
  RotateCw,
  WifiOff,
} from 'lucide-react';

const STATUS_STYLES = {
  translating: {
    label: 'Translating',
    icon: LoaderCircle,
    containerClass:
      'bg-[#EEF3FA] dark:bg-[#1A273B] border-[#1D4E89] dark:border-[#4B7EC2] text-[#153A66] dark:text-[#BFDBFE]',
    iconClass: 'text-[#1D4E89] dark:text-[#93C5FD] animate-spin',
  },
  complete: {
    label: 'Translation complete',
    icon: CheckCircle2,
    containerClass:
      'bg-[#E9F5EE] dark:bg-[#132E20] border-[#1E6F43] dark:border-[#2F9E62] text-[#144B2D] dark:text-[#A7F3D0]',
    iconClass: 'text-[#1E6F43] dark:text-[#4ADE80]',
  },
  failed: {
    label: 'Translation failed',
    icon: AlertCircle,
    containerClass:
      'bg-[#FEF2F2] dark:bg-[#35171A] border-[#DC2626] dark:border-[#B91C1C] text-[#8A1C1C] dark:text-[#FCA5A5]',
    iconClass: 'text-[#B42318] dark:text-[#F87171]',
  },
  'no-internet': {
    label: 'No internet connection',
    icon: WifiOff,
    containerClass:
      'bg-[#FDF6EB] dark:bg-[#2C2111] border-[#E5A65B] dark:border-[#8C6127] text-[#6B4408] dark:text-[#FAD8A0]',
    iconClass: 'text-[#A6670A] dark:text-[#F0B86E]',
  },
  'provider-unavailable': {
    label: 'Provider unavailable',
    icon: CloudOff,
    containerClass:
      'bg-[#FDF6EB] dark:bg-[#2C2111] border-[#E5A65B] dark:border-[#8C6127] text-[#6B4408] dark:text-[#FAD8A0]',
    iconClass: 'text-[#A6670A] dark:text-[#F0B86E]',
  },
  'api-key-missing': {
    label: 'Translation key needed',
    icon: KeyRound,
    containerClass:
      'bg-[#FDF6EB] dark:bg-[#2C2111] border-[#E5A65B] dark:border-[#8C6127] text-[#6B4408] dark:text-[#FAD8A0]',
    iconClass: 'text-[#A6670A] dark:text-[#F0B86E]',
  },
};

export default function TranslationStatusIndicator({
  status = 'idle',
  message = '',
  onRetry,
  canRetry = false,
}) {
  if (status === 'idle') {
    return null;
  }

  const config = STATUS_STYLES[status] || STATUS_STYLES.failed;
  const Icon = config.icon;
  const showRetry =
    canRetry &&
    onRetry &&
    (status === 'failed' ||
      status === 'no-internet' ||
      status === 'provider-unavailable' ||
      status === 'api-key-missing');

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${config.containerClass}`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <Icon
          className={`w-5 h-5 shrink-0 mt-0.5 ${config.iconClass}`}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-bold">{config.label}</p>
          {message && (
            <p className="text-sm opacity-95 leading-snug">{message}</p>
          )}
        </div>
      </div>

      {showRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#17212B] border border-current/25 text-sm font-semibold hover:bg-white/80 dark:hover:bg-[#1F2C38] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCw className="w-4 h-4" aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
