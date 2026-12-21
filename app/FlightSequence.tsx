"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { Arrow } from "./Brand";

const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Project successive ridges into the camera. Moving the eye through world space
// keeps the near crests moving faster than the mountains at the horizon.
function fly(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const { sin, cos, exp, abs } = Math;
  const eye = 12 * t;
  const focal = Math.min(w * 0.82, h * 1.28);
  const horizon = h * (0.46 - 0.08 * t);
  const valley = (z: number) => 1.8 * sin(z * 0.39) + 0.9 * sin(z * 0.75);
  const camera = valley(eye);
  const project = (x: number, y: number, z: number) => {
    const scale = focal / (z - eye);
    return [
      w * 0.5 + (x - camera) * scale,
      horizon + (3.6 - y - 0.8 * t) * scale,
    ] as const;
  };
  ctx.clearRect(0, 0, w, h);
  const step = 0.32;
  const count = Math.ceil(w / 9);
  for (let row = Math.floor((eye + 47) / step); row * step > eye + 1.6; row--) {
    const z = row * step,
      depth = z - eye;
    const fog = exp(-depth * 0.085);
    const center = valley(z);
    ctx.beginPath();
    for (let i = 0; i <= count; i++) {
      const x = camera + ((i / count - 0.5) * w * depth) / focal;
      const d = abs(x - center);
      const ridges =
        2.8 +
        0.9 * sin(x * 0.83 + z * 0.41) +
        0.55 * cos(1.45 * x - z * 0.75) +
        0.26 * sin(3.7 * x + z * 2.2) +
        0.1 * cos(8 * x - z * 4);
      const y = (1 - exp(-d * d * 0.095)) * ridges + 0.14 * cos(z + x);
      ctx.lineTo(...project(x, y, z));
    }
    ctx.strokeStyle = "rgba(255,185,134," + (0.12 + 0.52 * fog) + ")";
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fillStyle =
      "rgb(" +
      (10 + 128 * (1 - fog) ** 3) +
      "," +
      (25 + 78 * (1 - fog) ** 2) +
      "," +
      (41 + 61 * (1 - fog) ** 2) +
      ")";
    ctx.fill();
  }
  ctx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const z = eye + 23 - i * 0.116;
    ctx.lineTo(...project(valley(z), 0.9, z));
  }
  ctx.strokeStyle = "#ff9e5d";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#ff7329";
  ctx.shadowBlur = 12;
  ctx.stroke();
  const z = eye + 7;
  ctx.beginPath();
  ctx.arc(...project(valley(z), 0.9, z), 5, 0, Math.PI * 2);
  ctx.fillStyle = "#fff5de";
  ctx.fill();
  ctx.shadowBlur = 0;
}

export function FlightSequence() {
  const scene = useRef<HTMLDivElement>(null);
  const opening = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const layer = scene.current!;
    const hero = layer.parentElement!;
    const track = hero.parentElement!;
    const canvas = layer.querySelector("canvas")!;
    const ctx = canvas.getContext("2d");
    const dialog = opening.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = -1,
      finished = false;
    function close() {
      if (dialog.open) dialog.close();
    }
    let seen = false;
    try {
      seen = !!sessionStorage.getItem("phynd-opening");
    } catch {}
    if (!seen && !motion.matches && !location.hash && window.scrollY < 2) {
      dialog.showModal();
      const art = new Image();
      art.src = "/dusk.webp";
      Promise.all([
        art.decode().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 1450)),
      ]).then(() => {
        if (!finished && dialog.open) dialog.classList.add("depart");
      });
    }
    const timeout = setTimeout(() => {
      if (dialog.open) close();
    }, 3000);
    function draw() {
      frame = 0;
      const range = track.offsetHeight - hero.offsetHeight;
      const p =
        range > 0 ? clamp(-track.getBoundingClientRect().top / range) : 0;
      if (p === last) return;
      last = p;
      hero.style.setProperty("--flight", String(p));
      layer.inert = p < 0.5;
      hero.querySelector<HTMLElement>(".intro")!.inert = p >= 0.5;
      if (p > 0 && ctx) fly(ctx, canvas.clientWidth, canvas.clientHeight, p);
    }
    function schedule() {
      if (dialog.open && window.scrollY > 4) close();
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function resize() {
      if (motion.matches && dialog.open) close();
      track.classList.toggle(
        "rolling",
        !!ctx && !motion.matches && hero.offsetHeight <= innerHeight + 2,
      );
      const ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
      last = -1;
      schedule();
    }
    const size = new ResizeObserver(resize);
    size.observe(hero);
    resize();
    motion.addEventListener("change", resize);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      finished = true;
      clearTimeout(timeout);
      dialog.close();
      dialog.classList.remove("depart");
      motion.removeEventListener("change", resize);
      cancelAnimationFrame(frame);
      size.disconnect();
      window.removeEventListener("scroll", schedule);
    };
  }, []);
  return (
    <>
      <dialog
        className="opening"
        ref={opening}
        aria-label="PHYND Labs introduction"
        onAnimationEnd={(e) => {
          if (e.animationName === "curtain") opening.current?.close();
        }}
        onClose={() => {
          if (!opening.current?.open) {
            try {
              sessionStorage.setItem("phynd-opening", "seen");
            } catch {}
          }
        }}
      >
        <div className="ident">
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            <circle r="44" stroke="#ffffff30" />
            <circle r="38" stroke="#ff925e" strokeDasharray="1 5" />
            <path stroke="#ffffff99" d="M0-50v12M0 50V38M-50 0h12M50 0H38" />
            <path
              className="mark"
              transform="translate(-22 -17)"
              d="M0 3h44L20 33l-4-12L32 9H5zm7 10h15l-8 6h-3z"
            />
          </svg>
          <strong>PHYND Labs</strong>
          <div className="runway" />
        </div>
        <button onClick={() => opening.current?.close()}>
          Skip intro <Arrow />
        </button>
      </dialog>
      <div ref={scene} className="flyover" inert>
        <canvas aria-hidden="true" />
        <div className="overlook">
          <div className="label">Alpine peaks</div>
          <h2>Above the ridgeline</h2>
          <Link prefetch={false} href="/simulator?terrain=0">
            Explore in 3D <Arrow />
          </Link>
        </div>
      </div>
    </>
  );
}
