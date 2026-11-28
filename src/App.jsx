import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import MobileNavBar from './components/MobileNavBar.jsx';
import NetworkStatusBanner from './components/NetworkStatusBanner.jsx';
import Home from './pages/Home.jsx';
import Communication from './pages/Communication.jsx';
import SignToText from './pages/SignToText.jsx';
import Translation from './pages/Translation.jsx';
import { useNetworkStatus } from './hooks/useNetworkStatus.js';
import { useMobileViewportFocus } from './hooks/useMobileViewportFocus.js';
import { useTheme } from './hooks/useTheme.js';
import { blurActiveEditableElement } from './utils/mobileFocus.js';

const STORAGE_KEY = 'alice_prototype_state_v1';
const VALID_SCREENS = new Set([
  'home',
  'communication',
  'sign-to-text',
  'translation',
]);

const SCREEN_NAMES = {
  home: 'ALICE Home',
  communication: 'Speak and Communicate',
  'sign-to-text': 'Sign to Text Camera',
  translation: 'Travel and Translation',
};

function loadSavedState() {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return null;
    }
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const history = Array.isArray(parsed.history)
      ? parsed.history.filter((s) => VALID_SCREENS.has(s))
      : ['home'];

    return {
      history: history.length > 0 ? history : ['home'],
      selectedLanguage:
        typeof parsed.selectedLanguage === 'string'
          ? parsed.selectedLanguage
          : 'en',
      communicationTargetLanguage:
        typeof parsed.communicationTargetLanguage === 'string'
          ? parsed.communicationTargetLanguage
          : 'te',
      communicationMessage:
        typeof parsed.communicationMessage === 'string'
          ? parsed.communicationMessage
          : '',
      activeCategoryId:
        typeof parsed.activeCategoryId === 'string'
          ? parsed.activeCategoryId
          : 'basic-needs',
      yourLanguage:
        typeof parsed.yourLanguage === 'string' ? parsed.yourLanguage : 'en',
      otherLanguage:
        typeof parsed.otherLanguage === 'string' ? parsed.otherLanguage : 'te',
      conversationMessages: Array.isArray(parsed.conversationMessages)
        ? parsed.conversationMessages
        : [],
    };
  } catch {
    return null;
  }
}

export default function App() {
  useMobileViewportFocus();
  const { isOnline } = useNetworkStatus();
  const { isDark, toggleTheme } = useTheme();
  const [initialState] = useState(() => loadSavedState());

  const [history, setHistory] = useState(
    () => initialState?.history || ['home']
  );
  const [selectedLanguage, setSelectedLanguage] = useState(
    () => initialState?.selectedLanguage || 'en'
  );
  const [communicationTargetLanguage, setCommunicationTargetLanguage] =
    useState(() => initialState?.communicationTargetLanguage || 'te');

  const [communicationMessage, setCommunicationMessage] = useState(
    () => initialState?.communicationMessage || ''
  );
  const [activeCategoryId, setActiveCategoryId] = useState(
    () => initialState?.activeCategoryId || 'basic-needs'
  );
  const [commFocusSection, setCommFocusSection] = useState(null);

  const [yourLanguage, setYourLanguage] = useState(
    () => initialState?.yourLanguage || 'en'
  );
  const [otherLanguage, setOtherLanguage] = useState(
    () => initialState?.otherLanguage || 'te'
  );
  const [conversationMessages, setConversationMessages] = useState(
    () => initialState?.conversationMessages || []
  );

  const [routeAnnouncement, setRouteAnnouncement] = useState('');

  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) {
        return;
      }
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          history,
          selectedLanguage,
          communicationTargetLanguage,
          communicationMessage,
          activeCategoryId,
          yourLanguage,
          otherLanguage,
          conversationMessages,
        })
      );
    } catch {
      // Ignore storage errors in restricted preview iframes
    }
  }, [
    history,
    selectedLanguage,
    communicationTargetLanguage,
    communicationMessage,
    activeCategoryId,
    yourLanguage,
    otherLanguage,
    conversationMessages,
  ]);

  const currentScreen = history[history.length - 1];

  const scrollToTopSafely = (behavior = 'smooth') => {
    try {
      window.scrollTo({ top: 0, behavior });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  const focusMainLandmarkSafely = () => {
    if (typeof requestAnimationFrame !== 'function') return;
    requestAnimationFrame(() => {
      const mainEl = document.getElementById('main-content');
      if (mainEl && typeof mainEl.focus === 'function') {
        try {
          mainEl.focus({ preventScroll: true });
        } catch {
          mainEl.focus();
        }
      }
    });
  };

  const navigateTo = (screen, { instantScroll = false } = {}) => {
    if (!VALID_SCREENS.has(screen)) {
      return;
    }
    blurActiveEditableElement();
    setHistory((prev) => {
      if (prev[prev.length - 1] === screen) {
        return prev;
      }
      if (screen === 'home') {
        return ['home'];
      }
      return [...prev, screen];
    });
    setRouteAnnouncement(`Navigated to ${SCREEN_NAMES[screen] || screen}.`);
    scrollToTopSafely(instantScroll ? 'auto' : 'smooth');
    focusMainLandmarkSafely();
  };

  const handleBack = () => {
    blurActiveEditableElement();
    setHistory((prev) => {
      const next = prev.length <= 1 ? ['home'] : prev.slice(0, -1);
      const nextScreen = next[next.length - 1];
      setRouteAnnouncement(
        `Returned to ${SCREEN_NAMES[nextScreen] || nextScreen}.`
      );
      return next;
    });
    scrollToTopSafely('auto');
    focusMainLandmarkSafely();
  };

  const handleSelectQuickPhrase = (phraseItem) => {
    setCommunicationMessage(phraseItem.text);
    if (phraseItem.categoryId) {
      setActiveCategoryId(phraseItem.categoryId);
    }
    setCommFocusSection(null);
    navigateTo('communication', { instantScroll: true });
  };

  const handleOpenQuickPhrases = () => {
    setCommFocusSection('phrases');
    navigateTo('communication', { instantScroll: true });
  };

  const handleOpenEmergency = () => {
    setActiveCategoryId('emergency');
    setCommFocusSection('emergency');
    navigateTo('communication', { instantScroll: true });
  };

  const handleUseSignTextInCommunication = (text) => {
    if (typeof text === 'string' && text.trim()) {
      setCommunicationMessage(text.trim());
    }
    setCommFocusSection(null);
    navigateTo('communication', { instantScroll: true });
  };

  const handleSwapLanguages = () => {
    setYourLanguage(otherLanguage);
    setOtherLanguage(yourLanguage);
  };

  const handleAddConversationMessage = ({
    sender,
    text,
    languageCode,
    sourceLanguageCode,
    translatedText = '',
    targetLanguageCode = null,
  }) => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender,
      text,
      languageCode: sourceLanguageCode || languageCode,
      sourceLanguageCode: sourceLanguageCode || languageCode,
      translatedText,
      targetLanguageCode,
      timestamp,
    };

    setConversationMessages((prev) => [...prev, newMessage]);
  };

  const handleClearConversation = () => {
    setConversationMessages([]);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] dark:bg-[#0E151B] text-[#263238] dark:text-[#F1F5F8] flex flex-col overflow-x-hidden transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-3 focus:rounded-xl focus:bg-[#0F6668] focus:text-white focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div className="sr-only" role="status" aria-live="polite">
        {routeAnnouncement}
      </div>

      <NetworkStatusBanner isOnline={isOnline} />

      <Header
        currentScreen={currentScreen}
        selectedLanguage={selectedLanguage}
        onSelectLanguage={setSelectedLanguage}
        onNavigate={(screen) => {
          setCommFocusSection(null);
          navigateTo(screen);
        }}
        onBack={handleBack}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      <div className="flex-1 min-w-0 pb-24 lg:pb-0">
        {currentScreen === 'home' && (
          <Home
            selectedLanguage={selectedLanguage}
            onSelectLanguage={setSelectedLanguage}
            onOpenMode={(screen) => {
              setCommFocusSection(null);
              navigateTo(screen);
            }}
            onOpenQuickPhrases={handleOpenQuickPhrases}
            onOpenEmergency={handleOpenEmergency}
            onSelectQuickPhrase={handleSelectQuickPhrase}
          />
        )}

        {currentScreen === 'communication' && (
          <Communication
            isOnline={isOnline}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={setSelectedLanguage}
            targetLanguage={communicationTargetLanguage}
            onSelectTargetLanguage={setCommunicationTargetLanguage}
            message={communicationMessage}
            onChangeMessage={setCommunicationMessage}
            activeCategoryId={activeCategoryId}
            onSelectCategory={setActiveCategoryId}
            initialFocusSection={commFocusSection}
            onConsumedFocusSection={() => setCommFocusSection(null)}
          />
        )}

        {currentScreen === 'sign-to-text' && (
          <SignToText
            selectedLanguage={selectedLanguage}
            onSelectLanguage={setSelectedLanguage}
            onUseInCommunication={handleUseSignTextInCommunication}
          />
        )}

        {currentScreen === 'translation' && (
          <Translation
            isOnline={isOnline}
            yourLanguage={yourLanguage}
            otherLanguage={otherLanguage}
            onChangeYourLanguage={setYourLanguage}
            onChangeOtherLanguage={setOtherLanguage}
            onSwapLanguages={handleSwapLanguages}
            messages={conversationMessages}
            onAddMessage={handleAddConversationMessage}
            onClearConversation={handleClearConversation}
          />
        )}
      </div>

      <MobileNavBar
        currentScreen={currentScreen}
        onNavigate={(screen) => {
          setCommFocusSection(null);
          navigateTo(screen);
        }}
      />
    </div>
  );
}
