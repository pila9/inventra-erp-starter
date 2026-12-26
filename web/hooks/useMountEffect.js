"use client";

import { useEffect } from "react";

/** Runs `effect` once, when the component first appears. */
export function useMountEffect(effect) {
  useEffect(() => {
    effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- running only on mount is the point
  }, []);
}
