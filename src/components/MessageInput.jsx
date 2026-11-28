import { Check, Copy, Keyboard, X } from 'lucide-react';

export default function MessageInput({
  id = 'accessible-message-input',
  value,
  onChange,
  onClear,
  onCopy,
  copied = false,
  placeholder = "Type what you'd like to say...",
  maxLength = 300,
  errorMessage = '',
  helperText = '',
  inputRef,
}) {
  const charCount = value.length;
  const describedByIds = [
    helperText ? `${id}-helper` : '',
    errorMessage ? `${id}-error` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <label
          htmlFor={id}
          className="inline-flex items-center gap-2 text-base font-semibold text-[#263238] dark:text-[#F1F5F8]"
        >
          <Keyboard className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
          <span>Your message</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3] tabular-nums mr-1"
            aria-label={`${charCount} of ${maxLength} characters used`}
          >
            {charCount} / {maxLength}
          </span>

          {onCopy && (
            <button
              type="button"
              onClick={onCopy}
              disabled={!value.trim()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl text-sm font-medium border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#273746] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label={copied ? 'Message copied' : 'Copy message'}
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#1E6F43] dark:text-[#4ADE80]" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClear}
            disabled={!value}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl text-sm font-medium border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#273746] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            aria-label="Clear message"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <textarea
        ref={inputRef}
        id={id}
        rows={3}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={Boolean(errorMessage)}
        aria-describedby={describedByIds || undefined}
        className={`w-full rounded-2xl bg-white dark:bg-[#121B23] border p-3.5 sm:p-4 text-base sm:text-xl text-[#263238] dark:text-[#F1F5F8] placeholder:text-[#687376] dark:placeholder:text-[#7E90A2] leading-relaxed resize-y min-h-[112px] sm:min-h-[124px] transition-colors ${
          errorMessage
            ? 'border-[#B42318] dark:border-[#F87171] focus:border-[#B42318]'
            : 'border-[#CFCAC0] dark:border-[#344656] focus:border-[#0F6668] dark:focus:border-[#2CA8AA]'
        }`}
      />

      {helperText && (
        <p id={`${id}-helper`} className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
          {helperText}
        </p>
      )}

      {errorMessage && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm font-medium text-[#B42318] dark:text-[#FCA5A5]"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
