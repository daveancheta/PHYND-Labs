"use client";
import { useEffect, useRef, useState } from "react";
import type { createScene } from "./scene";

export default function Simulator() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const [status, setStatus] = useState("Loading 3D scene…");
  const [paused, setPaused] = useState(false);
  const [land, setLand] = useState(0);
  useEffect(() => {
    let active = true;
    import("./scene")
      .then(({ createScene }) => {
        if (!active || !canvas.current) return;
        scene.current = createScene(canvas.current);
        const terrain = Number(
          new URLSearchParams(window.location.search).get("terrain"),
        );
        if (terrain === 1 || terrain === 2) {
          scene.current.terrain(terrain);
          setLand(terrain);
        }
        scene.current.playing = !matchMedia("(prefers-reduced-motion: reduce)")
          .matches;
        setPaused(!scene.current.playing);
        setStatus("");
      })
      .catch(() => {
        if (active)
          setStatus(
            "3D preview unavailable. Enable WebGL 2 and reload to try again.",
          );
      });
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  return (
    <div id="simulation">
      <div className="label">Interactive 3D preview</div>
      <div className="heading">
        <h1>MQ-9 Reaper</h1>
        <div className="lands">
          {["Alpine peaks", "Red desert", "Islands"].map((title, i) => (
            <button
              key={title}
              disabled={!!status}
              aria-pressed={land === i}
              onClick={() => {
                scene.current?.terrain(i);
                setLand(i);
              }}
            >
              {title}
            </button>
          ))}
        </div>
      </div>
      <div className="stage">
        <canvas
          ref={canvas}
          aria-label="MQ-9 Reaper in flight. Drag to orbit the aircraft."
        />
        {status ? (
          <div className="loading">{status}</div>
        ) : (
          <>
            <div className="mode">
              MQ-9 Reaper &nbsp; / &nbsp; {paused ? "Paused" : "Auto flight"}
            </div>
            <div className="tools">
              <button
                onClick={() => {
                  if (scene.current) scene.current.playing = paused;
                  setPaused(!paused);
                }}
              >
                {paused ? "▶ Play" : "Ⅱ Pause"}
              </button>
              <button
                aria-label="Zoom in"
                onClick={() => scene.current?.zoom(0.8)}
              >
                +
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => scene.current?.zoom(1.25)}
              >
                −
              </button>
              <button onClick={() => scene.current?.reset()}>Reset view</button>
            </div>
          </>
        )}
      </div>
      <div className="caption">
        Drag to rotate the camera around the aircraft.
        <a href="#simulation">Back to top ↑</a>
      </div>
    </div>
  );
}
