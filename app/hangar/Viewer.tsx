"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./hangar.module.css";
import type { createHangar } from "./room";

export default function Viewer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createHangar> | null>(null);
  const [status, setStatus] = useState("Opening hangar…");
  const [lights, setLights] = useState(true);

  useEffect(() => {
    let active = true;
    import("./room").then(({ createHangar }) => {
      if (!active || !canvas.current) return;
      scene.current = createHangar(canvas.current);
      setStatus("");
    }).catch(() => {
      if (active) setStatus("Unable to open the hangar. Check WebGL 2 and reload.");
    });
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} tabIndex={0} aria-label="Parked MQ-9 Reaper. Use arrow keys to orbit and plus or minus to zoom."
        onKeyDown={e => { if (scene.current?.key(e.key)) e.preventDefault(); }} />
      <div className={styles.title}>
        <span>Aircraft hangar</span>
        <h1>MQ-9 Reaper</h1>
      </div>
      {status && <p role="status">{status}</p>}
      <div className={styles.dock}>
        <p>Drag to orbit · Scroll or pinch to zoom</p>
        <div role="group" aria-label="Hangar controls">
          {["Overview", "Nose", "Wing", "Tail"].map((name, i) =>
            <button key={name} disabled={!!status} onClick={() => scene.current?.view(i)}>{name}</button>)}
          <button disabled={!!status} aria-pressed={lights} onClick={() => {
            scene.current?.light(!lights);
            setLights(!lights);
          }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>
            </svg>Lights
          </button>
        </div>
      </div>
    </>
  );
}
