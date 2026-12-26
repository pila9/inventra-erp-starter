"use client";

import { useState } from "react";

/** Saving flag and error message for a form. Wrap the submit work in `run`. */
export function useSubmit() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function run(event, task) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await task();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  return { saving, error, setError, run };
}
