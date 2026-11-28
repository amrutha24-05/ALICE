const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function isEditableElement(el) {
  if (!el || typeof el.tagName !== 'string') {
    return false;
  }
  return (
    EDITABLE_TAGS.has(el.tagName.toUpperCase()) ||
    Boolean(el.isContentEditable)
  );
}

export function isCoarsePointerDevice() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

export function blurActiveEditableElement() {
  if (typeof document === 'undefined') {
    return false;
  }
  const active = document.activeElement;
  if (
    active &&
    isEditableElement(active) &&
    typeof active.blur === 'function'
  ) {
    active.blur();
    return true;
  }
  return false;
}

export function isElementVisibleInViewport(el, margin = 16) {
  if (
    !el ||
    typeof window === 'undefined' ||
    typeof el.getBoundingClientRect !== 'function'
  ) {
    return true;
  }
  const vv = window.visualViewport;
  const visibleTop = (vv?.offsetTop || 0) + margin;
  const visibleBottom =
    (vv?.offsetTop || 0) + (vv?.height || window.innerHeight || 0) - margin;
  if (visibleBottom <= visibleTop) {
    return true;
  }
  const rect = el.getBoundingClientRect();
  return rect.top >= visibleTop && rect.bottom <= visibleBottom;
}

export function ensureFocusedInputVisible(
  el,
  topPadding = 12,
  bottomPadding = 16
) {
  if (
    !el ||
    typeof window === 'undefined' ||
    typeof el.getBoundingClientRect !== 'function'
  ) {
    return false;
  }
  const vv = window.visualViewport;
  const visibleTop = (vv?.offsetTop || 0) + topPadding;
  const visibleBottom =
    (vv?.offsetTop || 0) +
    (vv?.height || window.innerHeight || 0) -
    bottomPadding;
  if (visibleBottom <= visibleTop) {
    return false;
  }
  const rect = el.getBoundingClientRect();

  if (rect.top < visibleTop || rect.bottom > visibleBottom) {
    try {
      el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    } catch {
      el.scrollIntoView();
    }
    return true;
  }
  return false;
}
