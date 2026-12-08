import { useState } from "react";
import { setSessionExpiredHandler } from "../../api/client.js";
import { authApi } from "../../api/index.js";
import { useMountEffect } from "../../hooks/useMountEffect.js";

/** `mode` is one of "checking" | "setup" | "login" | "app" | "error". */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("checking");
  const [setupAvailable, setSetupAvailable] = useState(false);
  const [startupError, setStartupError] = useState("");
  const [notice, setNotice] = useState("");

  function signIn(nextUser) {
    setUser(nextUser);
    setNotice("");
    setMode("app");
  }

  async function restore() {
    setMode("checking");
    setStartupError("");
    try {
      const status = await authApi.status();
      setSetupAvailable(status.setupAvailable);
      if (status.setupRequired) {
        setMode("setup");
        return;
      }
      try {
        signIn(await authApi.me());
      } catch (error) {
        if (error.status !== 401) throw error;
        setMode("login");
      }
    } catch (error) {
      setStartupError(error.message);
      setMode("error");
    }
  }

  /** @param action "setup" | "login" */
  async function submit(action, credentials) {
    signIn(await authApi[action](credentials));
  }

  async function logout() {
    await authApi.logout();
    setUser(null);
    setMode("login");
  }

  /** Keeps the signed-in user current after an admin edits their own profile. */
  const syncUser = (saved) => setUser((current) => (current?.id === saved.id ? saved : current));

  useMountEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setNotice("Your session ended. Please sign in again.");
      setMode("login");
    });
    restore();
  });

  return { user, mode, notice, setupAvailable, startupError, restore, submit, logout, syncUser };
}
