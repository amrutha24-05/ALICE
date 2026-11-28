import { WifiOff } from 'lucide-react';

export default function NetworkStatusBanner({ isOnline }) {
  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#FDF6EB] dark:bg-[#2C2111] border-b border-[#E5A65B] dark:border-[#8C6127] text-[#5A3A07] dark:text-[#FAD8A0]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-start sm:items-center gap-2.5 text-xs sm:text-sm font-medium">
        <WifiOff className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#A6670A] dark:text-[#F0B86E]" aria-hidden="true" />
        <p className="leading-snug">
          <span className="font-bold">Offline mode:</span> Typed messages,
          symbol builder, visual phrasebook, and installed device voices still
          work. Live AI translation needs internet access.
        </p>
      </div>
    </div>
  );
}
