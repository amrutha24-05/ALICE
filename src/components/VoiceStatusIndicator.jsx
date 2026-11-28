import {
  AlertCircle,
  AudioWaveform,
  CheckCircle2,
  LoaderCircle,
  Mic,
  MicOff,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';

const STATUS_CONFIG = {
  idle: {
    label: 'Idle',
    icon: Mic,
    containerClass:
      'bg-[#F5F4EF] dark:bg-[#121B23] border-[#DEDAD0] dark:border-[#2C3C4B] text-[#263238] dark:text-[#E2EBF2]',
    iconClass: 'text-[#4E5B61] dark:text-[#9AA8BD]',
  },
  listening: {
    label: 'Listening',
    icon: AudioWaveform,
    containerClass:
      'bg-[#E6F3F5] dark:bg-[#123338] border-[#0F6668] dark:border-[#2CA8AA] text-[#0D3D44] dark:text-[#CCF3F4]',
    iconClass: 'text-[#0F6668] dark:text-[#5AD3D5]',
  },
  processing: {
    label: 'Processing speech',
    icon: LoaderCircle,
    containerClass:
      'bg-[#EEF3FA] dark:bg-[#1A273B] border-[#1D4E89] dark:border-[#4B7EC2] text-[#153A66] dark:text-[#BFDBFE]',
    iconClass: 'text-[#1D4E89] dark:text-[#93C5FD] animate-spin',
  },
  recognized: {
    label: 'Speech recognized',
    icon: CheckCircle2,
    containerClass:
      'bg-[#E9F5EE] dark:bg-[#132E20] border-[#1E6F43] dark:border-[#2F9E62] text-[#144B2D] dark:text-[#A7F3D0]',
    iconClass: 'text-[#1E6F43] dark:text-[#4ADE80]',
  },
  speaking: {
    label: 'Speaking',
    icon: Volume2,
    containerClass:
      'bg-[#E6F3F5] dark:bg-[#123338] border-[#0F6668] dark:border-[#2CA8AA] text-[#0D3D44] dark:text-[#CCF3F4]',
    iconClass: 'text-[#0F6668] dark:text-[#5AD3D5]',
  },
  stopped: {
    label: 'Speech stopped',
    icon: Square,
    containerClass:
      'bg-[#F5F4EF] dark:bg-[#121B23] border-[#D4CFC4] dark:border-[#2C3C4B] text-[#263238] dark:text-[#E2EBF2]',
    iconClass: 'text-[#4E5B61] dark:text-[#9AA8BD]',
  },
  'permission-denied': {
    label: 'Permission denied',
    icon: ShieldAlert,
    containerClass:
      'bg-[#FEF2F2] dark:bg-[#35171A] border-[#DC2626] dark:border-[#B91C1C] text-[#8A1C1C] dark:text-[#FCA5A5]',
    iconClass: 'text-[#B42318] dark:text-[#F87171]',
  },
  unavailable: {
    label: 'Voice unavailable',
    icon: MicOff,
    containerClass:
      'bg-[#FDF6EB] dark:bg-[#2C2111] border-[#E5A65B] dark:border-[#8C6127] text-[#6B4408] dark:text-[#FAD8A0]',
    iconClass: 'text-[#A6670A] dark:text-[#F0B86E]',
  },
  error: {
    label: 'Error',
    icon: AlertCircle,
    containerClass:
      'bg-[#FEF2F2] dark:bg-[#35171A] border-[#DC2626] dark:border-[#B91C1C] text-[#8A1C1C] dark:text-[#FCA5A5]',
    iconClass: 'text-[#B42318] dark:text-[#F87171]',
  },
};

export default function VoiceStatusIndicator({
  status = 'idle',
  detail = '',
  interimText = '',
  compact = false,
}) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.idle;
  const Icon = config.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border px-4 ${
        compact ? 'py-2.5' : 'py-3.5'
      } transition-colors ${config.containerClass}`}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={`w-5 h-5 shrink-0 mt-0.5 ${config.iconClass}`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-sm font-bold">{config.label}</span>
            {detail && (
              <span className="text-sm opacity-90 leading-snug">{detail}</span>
            )}
          </div>

          {interimText && (
            <p className="text-sm italic opacity-90 break-words">
              Hearing: &ldquo;{interimText}&rdquo;
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
