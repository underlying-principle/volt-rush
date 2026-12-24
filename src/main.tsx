/// <reference types="vite/client" />
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { initAudio, markReady } from "./audio";

async function boot() {
  // Paint the menu at once; the Playgama Bridge handshake runs beside it and
  // game_ready is reported once both the first frame and the SDK are done.
  const platform = initAudio().then(() => window.dispatchEvent(new Event('vrAudio')));
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
  requestAnimationFrame(() => requestAnimationFrame(() => void platform.finally(markReady)));
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}
void boot();
