"use client";

import { Share, Smartphone } from "lucide-react";
import { useInstall } from "../lib/useInstall.js";

/** Steps to put the shop on the phone's home screen, like an app. Shows nothing on a computer or once installed. */
export function InstallTip() {
  const { advice, install } = useInstall();
  if (advice === "installed" || advice === "none") return null;
  return (
    <section className="install-tip" aria-label="Install on your phone">
      <h2>
        <Smartphone size={18} aria-hidden="true" /> Put our shop on your phone
      </h2>
      {advice === "prompt" && (
        <>
          <p>Open us from your home screen like an app. It is free and takes a second.</p>
          <button className="shop-button" type="button" onClick={install}>
            Install the app
          </button>
        </>
      )}
      {advice === "ios" && (
        <p>
          Tap the Share button <Share size={15} aria-label="Share" /> at the bottom of Safari, then choose{" "}
          <strong>Add to Home Screen</strong>.
        </p>
      )}
      {advice === "android" && (
        <p>
          Tap the menu (three dots) in your browser, then choose <strong>Install app</strong> or{" "}
          <strong>Add to Home screen</strong>.
        </p>
      )}
    </section>
  );
}
