"use client";

/**
 * Registers the service worker for offline support. Renders nothing and never
 * blocks the page; a failed registration is silently ignored.
 */
import { useEffect } from "react";

export default function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}
