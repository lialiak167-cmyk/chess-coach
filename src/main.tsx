import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { useUpdate } from './components/UpdateBanner';
import { initBackup } from './store/backup';
import { initAppHeight } from './layout/viewport';
import './design/tokens.css';
import './styles.css';

initAppHeight(); // full-screen height in the iPhone home-screen app (tab bar gap fix)
createRoot(document.getElementById('root')!).render(<App />);
void initBackup(); // backup reminder status + ask the browser to keep our storage (navigator.storage.persist)

// PWA auto-update: when a new version is deployed the service worker waits; we show a banner and
// reload on tap. An installed iPhone app is rarely restarted, so also look for updates hourly and on resume.
const updateSW = registerSW({
  onNeedRefresh() {
    useUpdate.setState({ ready: true, apply: () => void updateSW(true) });
  },
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => void reg.update().catch(() => undefined);
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  },
});
