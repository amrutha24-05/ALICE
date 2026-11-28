import {
  Compass,
  Globe,
  Hand,
  MessageSquareText,
  MessagesSquare,
  Siren,
} from 'lucide-react';
import ModeCard from '../components/ModeCard.jsx';
import QuickPhraseCard from '../components/QuickPhraseCard.jsx';
import LanguageSelector from '../components/LanguageSelector.jsx';
import { HOME_LANGUAGES, getLanguageByCode } from '../data/languages.js';
import { HOME_QUICK_PHRASES } from '../data/phrases.js';

export default function Home({
  selectedLanguage,
  onSelectLanguage,
  onOpenMode,
  onOpenQuickPhrases,
  onOpenEmergency,
  onSelectQuickPhrase,
}) {
  const activeLanguage = getLanguageByCode(selectedLanguage);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-10 space-y-7 sm:space-y-12 focus:outline-none"
    >
      <section
        aria-labelledby="welcome-heading"
        className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-9 shadow-xs"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
          <div className="max-w-2xl space-y-2.5 sm:space-y-3 min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#0F6668] dark:text-[#5AD3D5]">
              ALICE · Every voice deserves to be heard.
            </p>
            <h1
              id="welcome-heading"
              className="font-display text-2xl min-[375px]:text-3xl sm:text-4xl font-bold text-[#263238] dark:text-[#F1F5F8] tracking-tight leading-[1.15] [text-wrap:balance]"
            >
              How would you like to communicate?
            </h1>
            <p className="text-sm sm:text-lg text-[#4E5B61] dark:text-[#C5D2DE] leading-relaxed">
              Tap a visual workspace below to speak with symbols, translate
              across Indian languages, or get emergency help quickly.
            </p>
          </div>

          <div className="w-full lg:w-72 shrink-0 rounded-2xl bg-[#F7F5F0] dark:bg-[#121B23] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 space-y-2">
            <LanguageSelector
              id="home-hero-language"
              label="Active language"
              value={selectedLanguage}
              onChange={onSelectLanguage}
              languages={HOME_LANGUAGES}
            />
            <p className="text-xs text-[#4E5B61] dark:text-[#B6C5D3]">
              Selected:{' '}
              <span className="font-semibold text-[#0F6668] dark:text-[#5AD3D5]">
                {activeLanguage.nativeName}
              </span>{' '}
              ({activeLanguage.locale})
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="modes-heading" className="space-y-4 sm:space-y-5">
        <div className="space-y-1">
          <h2
            id="modes-heading"
            className="font-display text-xl sm:text-2xl font-bold text-[#263238] dark:text-[#F1F5F8] tracking-tight"
          >
            Choose a mode
          </h2>
          <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#B6C5D3]">
            Large symbol cards for quick one-tap access.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
          <ModeCard
            title="Speak & Communicate"
            description="Type a message and let ALICE speak for you."
            icon={MessageSquareText}
            actionLabel="Open Speak & Communicate"
            accentTone="teal"
            onClick={() => onOpenMode('communication')}
          />

          <ModeCard
            title="Sign to Text"
            kicker="ISL & ASL · Isolated sign camera"
            description="Show supported ISL or ASL signs to the camera and speak them aloud."
            icon={Hand}
            actionLabel="Open Sign to Text"
            accentTone="rose"
            onClick={() => onOpenMode('sign-to-text')}
          />

          <ModeCard
            title="Travel & Translation"
            description="Communicate across Indian languages."
            icon={Compass}
            actionLabel="Open Travel & Translation"
            accentTone="amber"
            onClick={() => onOpenMode('translation')}
          />

          <ModeCard
            title="Quick Phrases"
            description="Tap a symbol to express what you need."
            icon={MessagesSquare}
            actionLabel="Browse Visual Phrases"
            accentTone="teal"
            onClick={onOpenQuickPhrases}
          />

          <ModeCard
            title="Emergency"
            description="Get help quickly."
            icon={Siren}
            actionLabel="Open Emergency Phrases"
            accentTone="emergency"
            onClick={onOpenEmergency}
          />
        </div>
      </section>

      <section aria-labelledby="quick-phrases-heading" className="space-y-4 sm:space-y-5">
        <div className="space-y-1">
          <h2
            id="quick-phrases-heading"
            className="font-display text-xl sm:text-2xl font-bold text-[#263238] dark:text-[#F1F5F8] tracking-tight"
          >
            One-tap quick phrases
          </h2>
          <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#B6C5D3]">
            Tap a symbol card to open it ready to display, edit, or speak.
          </p>
        </div>

        <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {HOME_QUICK_PHRASES.map((item) => (
            <QuickPhraseCard
              key={item.id}
              shortLabel={item.shortLabel}
              phrase={item.text}
              context={item.context}
              iconKey={item.iconKey}
              onSelect={() => onSelectQuickPhrase(item)}
            />
          ))}
        </div>
      </section>

      <section
        aria-labelledby="india-languages-heading"
        className="rounded-2xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-4 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2.5 text-[#0F6668] dark:text-[#5AD3D5]">
          <Globe className="w-5 h-5" aria-hidden="true" />
          <h2
            id="india-languages-heading"
            className="font-display text-xl font-bold text-[#263238] dark:text-[#F1F5F8]"
          >
            Supported Indian Languages
          </h2>
        </div>

        <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#B6C5D3] leading-relaxed">
          Tap any language below to set it for voice input, voice output, and
          translation.
        </p>

        <div
          role="group"
          aria-label="Select preferred Indian language"
          className="flex flex-wrap gap-2"
        >
          {HOME_LANGUAGES.map((lang) => {
            const isSelected = lang.code === selectedLanguage;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                aria-pressed={isSelected}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0F6668] dark:bg-[#2CA8AA] text-white dark:text-[#0E151B] border-[#0F6668] dark:border-[#2CA8AA]'
                    : 'bg-[#F7F5F0] dark:bg-[#1F2C38] text-[#263238] dark:text-[#F1F5F8] border-[#E2DFD6] dark:border-[#2C3C4B] hover:border-[#0F6668] dark:hover:border-[#2CA8AA]'
                }`}
              >
                <span>{lang.nativeName}</span>
                {lang.nativeName !== lang.name && (
                  <span className="opacity-80 font-normal"> · {lang.name}</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <footer className="pt-4 border-t border-[#E2DFD6] dark:border-[#2C3C4B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-sm text-[#4E5B61] dark:text-[#B6C5D3]">
        <p>
          ALICE · Symbol-first inclusive communication across India.
        </p>
        <p className="text-xs sm:text-sm">
          Works offline with phrasebooks, symbols &amp; installed voices
        </p>
      </footer>
    </main>
  );
}
