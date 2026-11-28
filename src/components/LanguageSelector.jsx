import { ChevronDown, Globe } from 'lucide-react';

export default function LanguageSelector({
  id,
  label,
  hideLabel = false,
  value,
  onChange,
  languages,
  compact = false,
}) {
  return (
    <div className="flex flex-col gap-1.5 w-full sm:w-auto">
      <label
        htmlFor={id}
        className={
          hideLabel
            ? 'sr-only'
            : 'text-sm font-semibold text-[#263238] dark:text-[#E2EBF2] flex items-center gap-1.5'
        }
      >
        {!hideLabel && (
          <Globe className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
        )}
        <span>{label}</span>
      </label>

      <div className="relative">
        {compact && (
          <Globe
            className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        )}

        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className={`w-full appearance-none bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#344656] text-[#263238] dark:text-[#F1F5F8] font-medium rounded-xl transition-colors hover:border-[#0F6668] dark:hover:border-[#2CA8AA] focus:border-[#0F6668] dark:focus:border-[#2CA8AA] cursor-pointer min-h-[44px] ${
            compact
              ? 'pl-9 pr-9 py-2 text-sm'
              : 'pl-4 pr-10 py-2.5 text-base'
          }`}
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeName !== lang.name
                ? `${lang.nativeName} · ${lang.name}`
                : lang.name}
            </option>
          ))}
        </select>

        <ChevronDown
          className="w-4 h-4 text-[#4E5B61] dark:text-[#B6C5D3] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
