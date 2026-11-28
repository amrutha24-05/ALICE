import { getSymbolIcon } from '../data/symbols.js';

export default function QuickPhraseCard({
  shortLabel,
  phrase,
  context,
  iconKey = 'communicate',
  onSelect,
}) {
  const Icon = getSymbolIcon(iconKey);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group w-full min-w-0 text-left bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] rounded-2xl p-3.5 sm:p-5 hover:border-[#0F6668] dark:hover:border-[#2CA8AA] hover:bg-[#F2F9F9] dark:hover:bg-[#1F2C38] transition-all duration-150 min-h-[76px] sm:min-h-[84px] flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99]"
    >
      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
        <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#E6F3F3] dark:bg-[#143A3E] text-[#0F6668] dark:text-[#5AD3D5] group-hover:bg-[#0F6668] dark:group-hover:bg-[#2CA8AA] group-hover:text-white dark:group-hover:text-[#0E151B] transition-colors flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
        </span>

        <div className="min-w-0 space-y-0.5">
          {shortLabel && (
            <p className="text-xs font-bold text-[#0F6668] dark:text-[#5AD3D5]">
              {shortLabel}
            </p>
          )}
          <p className="font-display text-base sm:text-lg font-semibold text-[#263238] dark:text-[#F1F5F8] leading-snug break-words">
            {phrase}
          </p>
          {context && (
            <p className="text-xs text-[#4E5B61] dark:text-[#B6C5D3]">
              {context}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}
