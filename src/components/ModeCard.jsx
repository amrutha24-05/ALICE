import { ArrowRight } from 'lucide-react';

const TONE_MAP = {
  teal: {
    card: 'bg-white dark:bg-[#17212B] border-[#E2DFD6] dark:border-[#2C3C4B] hover:border-[#0F6668] dark:hover:border-[#2CA8AA]',
    iconWrap: 'bg-[#E6F3F3] dark:bg-[#143A3E] text-[#0F6668] dark:text-[#5AD3D5]',
    cta: 'text-[#0F6668] dark:text-[#5AD3D5]',
  },
  amber: {
    card: 'bg-white dark:bg-[#17212B] border-[#E2DFD6] dark:border-[#2C3C4B] hover:border-[#C78028] dark:hover:border-[#F0B86E]',
    iconWrap: 'bg-[#FCF3E6] dark:bg-[#3A2B15] text-[#8F530B] dark:text-[#F0B86E]',
    cta: 'text-[#8F530B] dark:text-[#F0B86E]',
  },
  rose: {
    card: 'bg-white dark:bg-[#17212B] border-[#E2DFD6] dark:border-[#2C3C4B] hover:border-[#A6596E] dark:hover:border-[#E0A3B3]',
    iconWrap: 'bg-[#FBF0F3] dark:bg-[#3A2029] text-[#7D364B] dark:text-[#E0A3B3]',
    cta: 'text-[#7D364B] dark:text-[#E0A3B3]',
  },
  bluegrey: {
    card: 'bg-white dark:bg-[#17212B] border-[#E2DFD6] dark:border-[#2C3C4B] hover:border-[#5D6C84] dark:hover:border-[#9AA8BD]',
    iconWrap: 'bg-[#EEF1F6] dark:bg-[#232D3B] text-[#455368] dark:text-[#B8C4D6]',
    cta: 'text-[#455368] dark:text-[#B8C4D6]',
  },
  emergency: {
    card: 'bg-[#FEF4F2] dark:bg-[#2E1618] border-[#E8B8B2] dark:border-[#6E2D32] hover:border-[#B42318] dark:hover:border-[#F87171]',
    iconWrap: 'bg-[#FCE4E0] dark:bg-[#4B1E22] text-[#9E1C14] dark:text-[#FCA5A5]',
    cta: 'text-[#9E1C14] dark:text-[#FCA5A5]',
  },
};

export default function ModeCard({
  title,
  description,
  kicker = '',
  icon: Icon,
  actionLabel,
  accentTone = 'teal',
  onClick,
}) {
  const styles = TONE_MAP[accentTone] || TONE_MAP.teal;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full min-w-0 text-left border rounded-2xl p-4 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4 sm:gap-5 min-h-[144px] sm:min-h-[184px] cursor-pointer active:scale-[0.99] ${styles.card}`}
    >
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 ${styles.iconWrap}`}
          >
            <Icon className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
          </div>
          {kicker && (
            <span className="text-xs font-semibold text-[#4E5B61] dark:text-[#B6C5D3] text-right">
              {kicker}
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#263238] dark:text-[#F1F5F8] tracking-tight">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#C5D2DE] leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      <div
        className={`inline-flex items-center gap-2 text-sm sm:text-base font-semibold ${styles.cta}`}
      >
        <span>{actionLabel}</span>
        <ArrowRight
          className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </div>
    </button>
  );
}
