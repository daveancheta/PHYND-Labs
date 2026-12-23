"use client";

import { useEffect, useState } from "react";

export default function Fullscreen() {
  const [active, setActive] = useState<boolean | null>(null);

  useEffect(() => {
    if (!document.fullscreenEnabled) return;
    const sync = () => setActive(Boolean(document.fullscreenElement));
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  if (active === null) return null;
  const label = active ? "Exit fullscreen" : "Enter fullscreen";

  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setActive(Boolean(document.fullscreenElement));
    }
  }

  return (
    <button className="fullscreen" type="button" title={label} aria-label={label} onClick={toggle}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d={active
          ? "M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"
          : "M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"} />
      </svg>
    </button>
  );
}
