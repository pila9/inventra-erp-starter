"use client";

import { useEffect, useState } from "react";
import { installAdvice } from "./install.js";

/** Whether the shop can be put on the home screen, and how. `install()` asks the browser when it can do it itself. */
export function useInstall() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [installed, setInstalled] = useState(false);
  // The browser is only known after the page has loaded, so the server and the first paint both say "none".
  const [device, setDevice] = useState(null);

  useEffect(() => {
    setDevice({
      userAgent: navigator.userAgent,
      touchPoints: navigator.maxTouchPoints,
      standalone: window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true,
    });
    const before = (event) => {
      event.preventDefault();
      setPromptEvent(event);
    };
    const done = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", before);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  const advice = device
    ? installAdvice({ ...device, standalone: installed || device.standalone, canPrompt: Boolean(promptEvent) })
    : "none";

  async function install() {
    if (!promptEvent) return;
    promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null);
  }

  return { advice, install };
}
