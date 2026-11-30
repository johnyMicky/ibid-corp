import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useLocation } from "@tanstack/react-router";
import { heartbeat } from "@/lib/activity-fns";

/**
 * Authenticated presence heartbeat: once on mount, every 30 seconds, and again
 * when the tab regains focus. Stops when the dashboard unmounts.
 */
export function useHeartbeat(enabled) {
  const send = useServerFn(heartbeat);
  const location = useLocation();
  const path = location?.pathname || "";

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;

    const beat = () => {
      if (cancelled) return;
      send({ data: { path } }).catch(() => null);
    };

    beat();
    const timer = window.setInterval(beat, 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") beat();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", beat);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", beat);
    };
  }, [enabled, path, send]);
}