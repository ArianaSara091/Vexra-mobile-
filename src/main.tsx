import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Mark the currently running bundle as healthy so Capgo can safely apply updates.
if (Capacitor.isNativePlatform()) {
  void CapacitorUpdater.notifyAppReady().catch((error) => {
    console.error('[VEXRA] Live update readiness notification failed:', error);
  });
}

createRoot(document.getElementById('root')!).render(<App />);
