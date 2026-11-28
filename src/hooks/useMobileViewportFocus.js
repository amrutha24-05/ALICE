import { useEffect } from 'react';
import {
  ensureFocusedInputVisible,
  isEditableElement,
} from '../utils/mobileFocus.js';

export function useMobileViewportFocus() {
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) {
      return undefined;
    }

    const vv = window.visualViewport;
    let settleTimer = null;

    const handleViewportResize = () => {
      if (settleTimer) {
        clearTimeout(settleTimer);
      }
      settleTimer = setTimeout(() => {
        const active = document.activeElement;
        if (active && isEditableElement(active)) {
          const isDesktop = window.innerWidth >= 768;
          ensureFocusedInputVisible(active, isDesktop ? 88 : 12, 16);
        }
      }, 90);
    };

    vv.addEventListener('resize', handleViewportResize);
    return () => {
      if (settleTimer) {
        clearTimeout(settleTimer);
      }
      vv.removeEventListener('resize', handleViewportResize);
    };
  }, []);
}
