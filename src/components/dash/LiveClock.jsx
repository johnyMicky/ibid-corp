import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

// The desk works against the clock, so the file shows the current time beside the
// status. Rendered after mount so the server and client never disagree.
export function LiveClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-navy/55">
      <Clock className="h-3 w-3" />
      {time || "--:--:--"}
    </span>
  );
}