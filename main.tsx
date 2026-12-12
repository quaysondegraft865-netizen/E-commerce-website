import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { OfflineIndicator } from './components/OfflineIndicator';
import './index.css';

registerSW({
  immediate: true,
  onRegisterError() {
    // Ignore service worker registration errors in restricted iframe sandboxes
  },
});

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <OfflineIndicator />
  </>
);
