import { Compass, Hand, Home, MessageSquareText } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'communication', label: 'Speak', icon: MessageSquareText },
  { id: 'sign-to-text', label: 'Sign', icon: Hand },
  { id: 'translation', label: 'Travel', icon: Compass },
];

export default function MobileNavBar({ currentScreen, onNavigate }) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F7F5F0]/95 dark:bg-[#0E151B]/95 backdrop-blur-md border-t border-[#E2DFD6] dark:border-[#2C3C4B] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.35)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="max-w-xl mx-auto grid grid-cols-4 gap-1 px-2 py-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[52px] px-1 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#E8F3F5] dark:bg-[#143538] text-[#0F6668] dark:text-[#5AD3D5]'
                  : 'text-[#4E5B61] dark:text-[#B6C5D3] hover:bg-[#EFECE4] dark:hover:bg-[#17212B]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
