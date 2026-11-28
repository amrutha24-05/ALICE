import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  BUILDER_SYMBOL_GROUPS,
  buildSentenceFromSymbols,
  getSymbolIcon,
} from '../data/symbols.js';

export default function SymbolBuilder({
  selectedSymbols,
  onChangeSymbols,
  onSentenceGenerated,
}) {
  const handleAddSymbol = (symbol) => {
    const next = [
      ...selectedSymbols,
      { ...symbol, instanceId: `${symbol.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ];
    onChangeSymbols(next);
    onSentenceGenerated(buildSentenceFromSymbols(next));
  };

  const handleRemoveAt = (index) => {
    const next = selectedSymbols.filter((_, i) => i !== index);
    onChangeSymbols(next);
    onSentenceGenerated(buildSentenceFromSymbols(next));
  };

  const handleUndo = () => {
    if (selectedSymbols.length === 0) return;
    const next = selectedSymbols.slice(0, -1);
    onChangeSymbols(next);
    onSentenceGenerated(buildSentenceFromSymbols(next));
  };

  const handleClear = () => {
    onChangeSymbols([]);
    onSentenceGenerated('');
  };

  const previewSentence = buildSentenceFromSymbols(selectedSymbols);

  return (
    <section
      aria-labelledby="symbol-builder-heading"
      className="rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="symbol-builder-heading"
            className="font-display text-lg sm:text-xl font-bold text-[#263238] dark:text-[#F1F5F8]"
          >
            Visual Communication Builder
          </h2>
          <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
            Tap symbols in order to build a message without typing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={selectedSymbols.length === 0}
            aria-label="Undo last symbol"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4CFC4] dark:border-[#344656] bg-[#F7F5F0] dark:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#273746] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={selectedSymbols.length === 0}
            aria-label="Clear symbol sequence"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4CFC4] dark:border-[#344656] bg-white dark:bg-[#17212B] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#243342] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div
        aria-live="polite"
        className="rounded-2xl bg-[#F7F5F0] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 space-y-3"
      >
        {selectedSymbols.length === 0 ? (
          <p className="text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
            Example: tap <span className="font-semibold text-[#0F6668] dark:text-[#2CA8AA]">I</span> +{' '}
            <span className="font-semibold text-[#0F6668] dark:text-[#2CA8AA]">Need</span> +{' '}
            <span className="font-semibold text-[#0F6668] dark:text-[#2CA8AA]">Water</span> to create{' '}
            &ldquo;I need water.&rdquo;
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {selectedSymbols.map((sym, index) => {
                const Icon = getSymbolIcon(sym.iconKey);
                return (
                  <div
                    key={sym.instanceId || `${sym.id}-${index}`}
                    className="inline-flex items-center gap-1.5"
                  >
                    {index > 0 && (
                      <Plus
                        className="w-3.5 h-3.5 text-[#8E9AAF]"
                        aria-hidden="true"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveAt(index)}
                      aria-label={`Remove ${sym.label} from message`}
                      className="inline-flex items-center gap-2 min-h-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1F2C38] border border-[#0F6668]/40 dark:border-[#2CA8AA]/50 text-[#263238] dark:text-[#F1F5F8] hover:border-[#B42318] dark:hover:border-[#F87171] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Icon
                        className="w-4 h-4 text-[#0F6668] dark:text-[#2CA8AA] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{sym.label}</span>
                      <X className="w-3.5 h-3.5 text-[#68767C] dark:text-[#9AA8BD]" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="text-sm font-semibold text-[#0F6668] dark:text-[#5AD3D5]">
              Message ready above: &ldquo;{previewSentence}&rdquo;
            </p>
          </>
        )}
      </div>

      <div className="space-y-4">
        {BUILDER_SYMBOL_GROUPS.map((group) => (
          <div key={group.id} className="space-y-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#4E5B61] dark:text-[#B6C5D3] tracking-wide">
              {group.label}
            </h3>
            <div className="grid grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-2.5">
              {group.symbols.map((symbol) => {
                const Icon = getSymbolIcon(symbol.iconKey);
                return (
                  <button
                    key={symbol.id}
                    type="button"
                    onClick={() => handleAddSymbol(symbol)}
                    aria-label={`Add symbol ${symbol.label}`}
                    className="flex flex-col items-center justify-center gap-1.5 min-h-[68px] p-2.5 rounded-2xl bg-[#FAF9F6] dark:bg-[#1F2C38] border border-[#E2DFD6] dark:border-[#2E3F4F] hover:border-[#0F6668] dark:hover:border-[#2CA8AA] hover:bg-[#EDF6F6] dark:hover:bg-[#233645] text-[#263238] dark:text-[#F1F5F8] transition-colors cursor-pointer active:scale-[0.98]"
                  >
                    <Icon
                      className="w-6 h-6 text-[#0F6668] dark:text-[#2CA8AA] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-xs sm:text-sm font-semibold leading-tight text-center break-words">
                      {symbol.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
