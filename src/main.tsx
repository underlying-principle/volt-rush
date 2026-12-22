import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { initAudio, markReady } from "./audio";

async function boot() {
  // Playgama: initialize the Bridge before the game loads, then report game_ready
  // only after the first interactive frame is on screen.
  await initAudio();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
  requestAnimationFrame(() => requestAnimationFrame(markReady));
}
void boot();
