import { Check } from 'lucide-react';
import { getSymbolIcon } from '../data/symbols.js';

export default function CategoryFilter({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) {
  return (
    <div
      role="group"
      aria-label="Visual phrasebook categories"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
    >
      {categories.map((category) => {
        const isSelected = category.id === selectedCategoryId;
        const Icon = getSymbolIcon(category.iconKey);
        const isEmergency = category.tone === 'emergency';

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelectCategory(category.id)}
            aria-pressed={isSelected}
            className={`flex flex-col items-center justify-center gap-1.5 sm:gap-2 min-h-[72px] sm:min-h-[76px] min-w-0 max-w-full px-2.5 sm:px-3 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-semibold text-center leading-snug transition-all duration-150 cursor-pointer border ${
              isSelected
                ? isEmergency
                  ? 'bg-[#B42318] dark:bg-[#C93B30] text-white border-[#B42318] dark:border-[#C93B30] shadow-xs'
                  : 'bg-[#0F6668] dark:bg-[#2CA8AA] text-white dark:text-[#0E151B] border-[#0F6668] dark:border-[#2CA8AA] shadow-xs'
                : isEmergency
                  ? 'bg-[#FEF4F2] dark:bg-[#2E1618] text-[#8A1C1C] dark:text-[#FCA5A5] border-[#E8B8B2] dark:border-[#6E2D32] hover:border-[#B42318]'
                  : 'bg-white dark:bg-[#17212B] text-[#263238] dark:text-[#F1F5F8] border-[#E2DFD6] dark:border-[#2C3C4B] hover:border-[#0F6668] dark:hover:border-[#2CA8AA] hover:bg-[#F2F8F9] dark:hover:bg-[#1F2C38]'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              {isSelected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
            </span>
            <span className="break-words max-w-full">{category.label}</span>
          </button>
        );
      })}
    </div>
  );
}
