import { ArrowLeft, AudioWaveform, Home, Moon, Sun } from 'lucide-react';
import LanguageSelector from './LanguageSelector.jsx';
import { HOME_LANGUAGES, getLanguageByCode } from '../data/languages.js';

const SCREEN_TITLES = {
  communication: 'Speak & Communicate',
  'sign-to-text': 'Sign to Text Camera',
  translation: 'Travel & Translation',
};

export default function Header({
  currentScreen,
  selectedLanguage,
  onSelectLanguage,
  onNavigate,
  onBack,
  isDark = false,
  onToggleTheme,
}) {
  const isHome = currentScreen === 'home';
  const activeLanguage = getLanguageByCode(selectedLanguage);
  const screenTitle = SCREEN_TITLES[currentScreen] || 'ALICE';

  return (
    <header className="md:sticky md:top-0 z-30 bg-[#F7F5F0]/95 dark:bg-[#0E151B]/95 backdrop-blur-md border-b border-[#E2DFD6] dark:border-[#2C3C4B] transition-colors">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8">
        {isHome ? (
          <div className="flex items-center justify-between gap-2 sm:gap-4 py-2.5 sm:py-3.5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 sm:gap-3 text-left group rounded-xl py-1 pr-1 min-h-[44px] min-w-0 transition-opacity hover:opacity-90 cursor-pointer"
              aria-label="ALICE Home"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#0F6668] dark:bg-[#1A8486] text-white flex items-center justify-center shadow-xs shrink-0">
                <AudioWaveform className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
              </span>
              <span className="flex flex-col min-w-0">
                <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#263238] dark:text-[#F1F5F8] leading-none">
                  ALICE
                </span>
                <span className="hidden min-[400px]:block text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3] mt-1 leading-snug truncate">
                  Every voice deserves to be heard.
                </span>
              </span>
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4E5B61] dark:text-[#B6C5D3]"
            >
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-current="page"
                className="py-2 min-h-[44px] text-[#0F6668] dark:text-[#5AD3D5] font-semibold border-b-2 border-[#0F6668] dark:border-[#5AD3D5] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => onNavigate('communication')}
                className="py-2 min-h-[44px] hover:text-[#0F6668] dark:hover:text-[#5AD3D5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Speak &amp; Communicate
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sign-to-text')}
                className="py-2 min-h-[44px] hover:text-[#0F6668] dark:hover:text-[#5AD3D5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign to Text
              </button>
              <button
                type="button"
                onClick={() => onNavigate('translation')}
                className="py-2 min-h-[44px] hover:text-[#0F6668] dark:hover:text-[#5AD3D5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Travel &amp; Translation
              </button>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-pressed={isDark}
                  aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#2C3C4B] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#1F2C38] text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? (
                    <Sun className="w-4 h-4 text-[#F0B86E]" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#0F6668]" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
                </button>
              )}

              <div className="w-[126px] min-[375px]:w-[152px] sm:w-auto shrink-0">
                <LanguageSelector
                  id="header-language-select"
                  label="Preferred language"
                  hideLabel
                  value={selectedLanguage}
                  onChange={onSelectLanguage}
                  languages={HOME_LANGUAGES}
                  compact
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 sm:gap-3 py-2.5 sm:py-3.5">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#2C3C4B] text-[#263238] dark:text-[#F1F5F8] font-medium text-sm hover:bg-[#EFECE4] dark:hover:bg-[#1F2C38] transition-colors shrink-0 cursor-pointer"
                aria-label="Go back to previous screen"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                <span className="hidden sm:inline whitespace-nowrap">Back</span>
              </button>

              <div className="min-w-0">
                <h1 className="font-display text-sm min-[375px]:text-base sm:text-lg font-bold text-[#263238] dark:text-[#F1F5F8] truncate">
                  {screenTitle}
                </h1>
                <p className="text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3] truncate">
                  Language:{' '}
                  <span className="font-semibold text-[#0F6668] dark:text-[#5AD3D5]">
                    {activeLanguage.nativeName}
                  </span>
                  {activeLanguage.nativeName !== activeLanguage.name && (
                    <span className="hidden min-[375px]:inline"> · {activeLanguage.name}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-pressed={isDark}
                  aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#2C3C4B] text-[#263238] dark:text-[#F1F5F8] hover:bg-[#EFECE4] dark:hover:bg-[#1F2C38] transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? (
                    <Sun className="w-4 h-4 text-[#F0B86E]" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#0F6668]" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 rounded-xl bg-white dark:bg-[#17212B] border border-[#D4CFC4] dark:border-[#2C3C4B] text-[#263238] dark:text-[#F1F5F8] text-sm font-medium hover:bg-[#EFECE4] dark:hover:bg-[#1F2C38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Return to ALICE Home"
              >
                <Home className="w-4 h-4 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
                <span className="hidden sm:inline">Home</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
