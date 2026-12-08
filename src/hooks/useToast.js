import { useEffect, useState } from "react";

const toastMs = 2600;

export function useToast() {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), toastMs);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  return [notice, setNotice];
}
