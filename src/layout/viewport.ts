/**
 * iPhone home-screen app: with status-bar-style black-translucent + viewport-fit=cover the page should cover the whole
 * screen, but some iOS versions report a layout viewport (innerHeight, 100%, 100dvh, position:fixed bottom:0) that is
 * shorter than the screen, so the tab bar floats above the bottom edge. In standalone mode the app always owns the
 * full screen, so use the screen height there; in a browser tab keep innerHeight.
 */
export interface ViewportInfo { innerHeight: number; innerWidth: number; screenW: number; screenH: number; standalone: boolean }

export function appHeight(v: ViewportInfo): number {
  if (!v.standalone) return v.innerHeight;
  const landscape = v.innerWidth > v.innerHeight;
  const full = landscape ? Math.min(v.screenW, v.screenH) : Math.max(v.screenW, v.screenH);
  // Only stretch for a status-bar / home-indicator sized shortfall, never for something like an open keyboard.
  return full > v.innerHeight && full - v.innerHeight <= 120 ? full : v.innerHeight;
}

export function isStandalone(): boolean {
  return matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function currentViewport(): ViewportInfo {
  return { innerHeight: window.innerHeight, innerWidth: window.innerWidth, screenW: screen.width, screenH: screen.height, standalone: isStandalone() };
}

/** Sets --app-h on <html> (used by html/body/#root in styles.css) and keeps it updated. */
export function initAppHeight() {
  const set = () => document.documentElement.style.setProperty('--app-h', `${appHeight(currentViewport())}px`);
  set();
  window.addEventListener('resize', set);
  window.addEventListener('orientationchange', () => setTimeout(set, 300));
  window.visualViewport?.addEventListener('resize', set);
}
