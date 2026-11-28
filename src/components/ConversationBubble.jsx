import { Square, User, Users, Volume2 } from 'lucide-react';
import { getLanguageByCode } from '../data/languages.js';

export default function ConversationBubble({
  message,
  onSpeakTranslation,
  onStopSpeaking,
  isSpeakingThis = false,
  isTtsSupported = true,
}) {
  const isUser = message.sender === 'you';
  const sourceLang = getLanguageByCode(
    message.sourceLanguageCode || message.languageCode
  );
  const targetLang = message.targetLanguageCode
    ? getLanguageByCode(message.targetLanguageCode)
    : null;
  const hasTranslation = Boolean(
    message.translatedText && message.translatedText.trim()
  );

  return (
    <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      <div
        className={`flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#4E5B61] dark:text-[#B6C5D3] mb-1.5 px-1 ${
          isUser ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#263238] dark:text-[#F1F5F8]">
          {isUser ? (
            <User className="w-3.5 h-3.5 text-[#0F6668] dark:text-[#5AD3D5]" aria-hidden="true" />
          ) : (
            <Users className="w-3.5 h-3.5 text-[#8F530B] dark:text-[#F0B86E]" aria-hidden="true" />
          )}
          <span>{isUser ? 'You' : 'Other person'}</span>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {sourceLang.nativeName}
          {targetLang && targetLang.code !== sourceLang.code
            ? ` → ${targetLang.nativeName}`
            : ''}
        </span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{message.timestamp}</span>
      </div>

      <div
        className={`max-w-[94%] sm:max-w-[78%] min-w-0 rounded-2xl px-3.5 sm:px-4 py-3 sm:py-3.5 border space-y-3 ${
          isUser
            ? 'bg-[#0F6668] dark:bg-[#135355] text-white border-[#0F6668] dark:border-[#1E7577] rounded-br-sm'
            : 'bg-white dark:bg-[#17212B] text-[#263238] dark:text-[#F1F5F8] border-[#DDD9CF] dark:border-[#2C3C4B] rounded-bl-sm shadow-xs'
        }`}
      >
        <div className="space-y-1">
          <p
            className={`text-xs font-semibold ${
              isUser ? 'text-[#CBE7EC]' : 'text-[#4E5B61] dark:text-[#B6C5D3]'
            }`}
          >
            Original · {sourceLang.nativeName} ({sourceLang.name})
          </p>
          <p className="text-base sm:text-lg leading-relaxed whitespace-pre-wrap break-words">
            {message.text}
          </p>
        </div>

        {hasTranslation && targetLang && (
          <div
            className={`pt-2.5 border-t space-y-2 ${
              isUser ? 'border-white/20' : 'border-[#ECE9E0] dark:border-[#2C3C4B]'
            }`}
          >
            <div className="space-y-1">
              <p
                className={`text-xs font-semibold ${
                  isUser ? 'text-[#CBE7EC]' : 'text-[#0F6668] dark:text-[#5AD3D5]'
                }`}
              >
                Translation · {targetLang.nativeName} ({targetLang.name})
              </p>
              <p className="text-base sm:text-xl font-semibold leading-relaxed whitespace-pre-wrap break-words">
                {message.translatedText}
              </p>
            </div>

            {isTtsSupported && onSpeakTranslation && (
              <div className="pt-0.5">
                {isSpeakingThis ? (
                  <button
                    type="button"
                    onClick={onStopSpeaking}
                    aria-label={`Stop speaking ${targetLang.name} translation`}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#B42318] text-white text-xs sm:text-sm font-semibold hover:bg-[#911B12] transition-colors cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onSpeakTranslation(
                        message.id,
                        message.translatedText,
                        targetLang.code
                      )
                    }
                    aria-label={`Speak ${targetLang.name} translation aloud`}
                    className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      isUser
                        ? 'bg-white/15 hover:bg-white/25 text-white'
                        : 'bg-[#EEF5F6] dark:bg-[#1F2C38] hover:bg-[#DCEBED] dark:hover:bg-[#273848] text-[#0F6668] dark:text-[#5AD3D5]'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Speak {targetLang.nativeName}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
