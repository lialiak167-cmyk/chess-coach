import { useEffect, useState } from 'react';
import { appHeight, currentViewport } from '../layout/viewport';

/** Probe element: reads the real env(safe-area-inset-*) values, which JS cannot get directly. */
function insets() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);';
  document.body.appendChild(el);
  const cs = getComputedStyle(el);
  const r = { top: cs.paddingTop, bottom: cs.paddingBottom };
  el.remove();
  return r;
}

function metaContent(name: string) {
  return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') ?? '(missing)';
}

function rect(sel: string) {
  const r = document.querySelector(sel)?.getBoundingClientRect();
  return r ? `top ${Math.round(r.top)} · bottom ${Math.round(r.bottom)} · h ${Math.round(r.height)}` : 'n/a';
}

function collect(): [string, string][] {
  const ins = insets();
  const nav = navigator as Navigator & { standalone?: boolean };
  const mode = ['standalone', 'fullscreen', 'minimal-ui', 'browser'].find((m) => matchMedia(`(display-mode: ${m})`).matches);
  const root = document.getElementById('root');
  const tab = document.querySelector('.tabbar')?.getBoundingClientRect();
  const rows: [string, string][] = [
    ['build', `v${__APP_VERSION__} · ${__BUILD_ID__}`],
    ['window.innerHeight', String(window.innerHeight)],
    ['window.innerWidth', String(window.innerWidth)],
    ['visualViewport.height', String(window.visualViewport?.height ?? 'n/a')],
    ['visualViewport.offsetTop', String(window.visualViewport?.offsetTop ?? 'n/a')],
    ['screen.height', String(screen.height)],
    ['screen.availHeight', String(screen.availHeight)],
    ['screen.width', String(screen.width)],
    ['window.outerHeight', String(window.outerHeight)],
    ['documentElement.clientHeight', String(document.documentElement.clientHeight)],
    ['#root clientHeight', String(root?.clientHeight ?? 'n/a')],
    ['--app-h (applied) / computed', `${document.documentElement.style.getPropertyValue('--app-h') || 'unset'} / ${appHeight(currentViewport())}px`],
    ['body rect', rect('body')],
    ['.app rect', rect('.app')],
    ['.tabbar rect', rect('.tabbar')],
    ['tabbar bottom (px) / viewport gap', tab ? `${Math.round(tab.bottom)} / ${Math.round(window.innerHeight - tab.bottom)}` : 'n/a'],
    ['tabbar gap to screen bottom', tab ? String(Math.round(Math.max(screen.width, screen.height) - tab.bottom)) : 'n/a'],
    ['env(safe-area-inset-top)', ins.top],
    ['env(safe-area-inset-bottom)', ins.bottom],
    ['display-mode', mode ?? '?'],
    ['orientation', screen.orientation?.type ?? (window.innerWidth > window.innerHeight ? 'landscape' : 'portrait')],
    ['userAgent', navigator.userAgent],
    ['navigator.standalone', String(nav.standalone)],
    ['devicePixelRatio', String(window.devicePixelRatio)],
    ['meta viewport', metaContent('viewport')],
    ['meta status-bar-style', metaContent('apple-mobile-web-app-status-bar-style')],
    ['meta web-app-capable', metaContent('apple-mobile-web-app-capable')],
  ];
  return rows;
}

/** Hidden diagnostics: open by tapping the version number in Settings 5 times. */
export function DebugPanel({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState(collect);
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
    void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false));
  };
  useEffect(() => {
    const upd = () => setRows(collect());
    window.addEventListener('resize', upd);
    window.visualViewport?.addEventListener('resize', upd);
    return () => {
      window.removeEventListener('resize', upd);
      window.visualViewport?.removeEventListener('resize', upd);
    };
  }, []);
  return (
    <div className="debug-panel" role="dialog" aria-label="Debug panel">
      <h3>Debug</h3>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <div className="row">
        <button className="mini" onClick={() => setRows(collect())}>Refresh</button>
        <button className="mini" onClick={copy}>{copied ? 'Copied ✓' : 'Copy all'}</button>
        <button className="mini ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
