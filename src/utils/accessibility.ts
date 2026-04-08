// Accessibility utilities for WorldView
// Provides ARIA helpers, keyboard navigation, and screen reader announcements

// ─── Live Region Announcer ───
// Creates an invisible aria-live region for screen reader announcements

let liveRegion: HTMLDivElement | null = null;

function ensureLiveRegion(): HTMLDivElement {
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.setAttribute('role', 'status');
    liveRegion.style.cssText = `
      position: absolute; width: 1px; height: 1px;
      padding: 0; margin: -1px; overflow: hidden;
      clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
    `;
    document.body.appendChild(liveRegion);
  }
  return liveRegion;
}

export function announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
  const region = ensureLiveRegion();
  region.setAttribute('aria-live', priority);
  // Clear then set to trigger re-announcement
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}

// ─── Focus Trap ───
// Traps tab focus within a container (for modal panels)

export function trapFocus(container: HTMLElement): () => void {
  const focusable = container.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );

  if (focusable.length === 0) return () => {};

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  const handler = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  container.addEventListener('keydown', handler);
  first.focus();

  return () => container.removeEventListener('keydown', handler);
}

// ─── Skip Navigation Link ───
export function createSkipLink(targetId: string = 'worldview-globe'): HTMLAnchorElement {
  const link = document.createElement('a');
  link.href = `#${targetId}`;
  link.textContent = 'Skip to globe view';
  link.className = 'wv-skip-link';
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.getElementById(targetId);
    if (target) {
      target.focus();
      target.scrollIntoView();
    }
  });
  return link;
}

// ─── Keyboard shortcut descriptor for screen readers ───
export const KEYBOARD_SHORTCUTS = {
  'Space': 'Play or pause timeline',
  '+': 'Increase playback speed',
  '-': 'Decrease playback speed',
  'D': 'Toggle intelligence dashboard',
  'I': 'Toggle intel correlation feed',
  'A': 'Toggle area of interest monitor',
  '/': 'Open entity search',
  'X': 'Open export tools',
  'S': 'Toggle scenario manager',
  'Escape': 'Close all panels and deselect',
} as const;

// ─── Reduced motion check ───
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ─── High contrast check ───
export function prefersHighContrast(): boolean {
  return window.matchMedia('(prefers-contrast: more)').matches;
}
