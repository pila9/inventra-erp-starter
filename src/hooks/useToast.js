import { useCallback, useEffect, useState } from "react";

const durationMs = { success: 3000, error: 7000 };

/** `notify(message)` for success, `notify(message, "error")` for problems. */
export function useToast() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), durationMs[toast.type]);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const notify = useCallback((message, type = "success") => setToast({ message, type }), []);
  const dismiss = useCallback(() => setToast(null), []);

  return { toast, notify, dismiss };
}
