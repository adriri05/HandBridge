import { useEffect } from "react";

/**
 * Keeps the screen on while `active` is true. The browser drops the lock
 * whenever the page is hidden, so it is requested again on return.
 * Silently does nothing where the Wake Lock API is missing or refused.
 */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    let cancelled = false;
    let sentinel = null;

    async function acquire() {
      if (sentinel || document.visibilityState !== "visible") return;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
        lock.addEventListener("release", () => {
          if (sentinel === lock) sentinel = null;
        });
      } catch {
        // Denied (e.g. low battery saver). The app works without it.
      }
    }

    function onVisibility() {
      if (document.visibilityState === "visible") acquire();
    }

    acquire();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      sentinel?.release().catch(() => {});
      sentinel = null;
    };
  }, [active]);
}
