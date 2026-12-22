"use client";
import { FlightSound } from "./Sound";
import { useContext, useEffect, useRef, useState } from "react";
import { cameraHints, type CameraMode } from "./cameraModes";
import type { createScene } from "./scene";

export default function Simulator() {
  const mixer = useContext(FlightSound);
  const [throttle, setThrottle] = useState(65);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const [status, setStatus] = useState("Loading 3D scene…");
  const [paused, setPaused] = useState(false);
  const [camera, setCamera] = useState<CameraMode>("Orbit");
  const pointer = useRef<{id:number; x:number; y:number} | null>(null);
  const [land, setLand] = useState(0);
  useEffect(() => {
    let active = true;
    import("./scene")
      .then(({ createScene }) => {
        if (!active || !canvas.current) return;
        scene.current = createScene(canvas.current, () => mixer?.current);
        const terrain = Number(
          new URLSearchParams(window.location.search).get("terrain"),
        );
        if (terrain === 1 || terrain === 2 || terrain === 3) {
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
  }, [mixer]);
  return (
    <div id="simulation">
      <div className="label">Interactive 3D preview</div>
      <div className="heading">
        <h1>MQ-9 Reaper</h1>
        <div className="lands">
          {["Suburbs", "Town center", "Downtown", "Air base"].map((title, i) => (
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
          aria-label={`MQ-9 Reaper, ${camera} camera. ${cameraHints[camera]}`}
          data-interactive={camera === "Orbit" || camera === "Sensor"}
          onPointerDown={event => {
            if (camera !== "Sensor" || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointer.current = {id:event.pointerId, x:event.clientX, y:event.clientY};
          }}
          onPointerMove={event => {
            const last = pointer.current;
            if (!last || last.id !== event.pointerId) return;
            scene.current?.drag(event.clientX-last.x, event.clientY-last.y);
            last.x = event.clientX;
            last.y = event.clientY;
          }}
          onLostPointerCapture={() => { pointer.current = null; }}
        />
        {status ? (
          <div className="loading">{status}</div>
        ) : (
          <>
            <div className="mode">
              <span>MQ-9 Reaper &nbsp; / &nbsp;</span> {paused ? "Paused" : "Auto flight"}
            </div>
            <label className="cameraPicker">
              <span>Camera</span>
              <select aria-label="Camera mode" value={camera} onChange={event => {
                const next = event.target.value as CameraMode;
                scene.current?.camera(next);
                setCamera(next);
              }}>
                {Object.keys(cameraHints).map(name => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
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
      <div className="configuration">
        <label>
          Throttle
          <input type="range" min="0" max="100" value={throttle}
            aria-label="Throttle" aria-valuetext={throttle + "%"} disabled={!!status}
            onChange={event => {
              const value = event.target.valueAsNumber;
              setThrottle(value);
              if (scene.current) scene.current.throttle = value / 100;
            }} />
          <output>{throttle}%</output>
        </label>
        <label>
          Loadout
          <select disabled={!!status} defaultValue="1"
            onChange={event=>scene.current?.loadout(Number(event.target.value))}>
            <option value="0">Empty pylons</option>
            <option value="1">4 × AGM-114 Hellfire</option>
            <option value="2">8 × AGM-114 Hellfire</option>
            <option value="3">4 Hellfires + 2 GBU-12 Paveway II</option>
            <option value="4">4 Hellfires + 2 GBU-38 JDAM</option>
            <option value="5">4 Hellfires + 2 GBU-49</option>
            <option value="6">2 external fuel tanks</option>
          </select>
        </label>
        <label>
          Wings
          <select disabled={!!status} defaultValue="20"
            onChange={event=>scene.current?.wings(event.target.value==="24")}>
            <option value="20">Standard · 20 m</option>
            <option value="24">Extended range · 24 m</option>
          </select>
        </label>
        <label>
          <input type="checkbox" disabled={!!status}
            onChange={event=>{
              scene.current?.gear(event.target.checked);
            }} />
          Gear down
        </label>
      </div>
      <div className="caption">
        <span aria-live="polite">{cameraHints[camera]}</span>
        <a href="#simulation">Back to top ↑</a>
      </div>
    </div>
  );
}
