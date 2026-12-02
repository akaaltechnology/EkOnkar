/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import './bootstrap'; // must stay the first import

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { applyDisplaySettings, watchSystemTheme } from './utils/settings';

import './index.css';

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
