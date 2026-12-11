/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import './bootstrap'; // must stay the first import

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { applyDisplaySettings, watchSystemTheme } from './utils/settings';

// Free, self-hosted fonts (SIL Open Font License): rounded and kid-friendly, with matching
// Gurmukhi (Baloo Paaji 2) and Devanagari (Baloo Bhai 2) versions.
import '@fontsource/baloo-2/400.css';
import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/baloo-paaji-2/400.css';
import '@fontsource/baloo-paaji-2/600.css';
import '@fontsource/baloo-paaji-2/700.css';
import '@fontsource/baloo-bhai-2/400.css';
import '@fontsource/baloo-bhai-2/600.css';
import '@fontsource/baloo-bhai-2/700.css';
import './index.css';
import { preloadVoiceClips } from "./utils/voiceClips";
import { startVoiceRecordings } from "./utils/voiceRecordings";

preloadVoiceClips();
startVoiceRecordings();

applyDisplaySettings();
watchSystemTheme();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Installable + offline play (production builds only, so dev hot-reload isn't cached).
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
