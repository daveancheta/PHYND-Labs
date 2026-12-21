"use client";
import { useEffect, useRef } from "react";

type Point = [number, number];
const { cos, sin, exp, PI } = Math;

function ridge(x: number, z: number) {
  const axis = z + 0.32 * sin(x * 4) + 0.1 * cos(11 * x);
  const teeth =
    0.62 +
    0.19 * cos(8 * x + 3 * z) +
    0.09 * sin(19 * x - 7 * z) +
    0.05 * cos(28 * x + 32 * z) +
    0.03 * sin(51 * x - 37 * z);
  return (
    Math.max(
      0,
      teeth * exp(-5 * axis * axis) + 0.21 * exp(-12 * (axis - 0.68) ** 2),
    ) *
    (1 - 0.6 * x * x)
  );
}

function path(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

function relief(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  angle: number,
) {
  const scale = w * 0.32;
  const c = cos(angle),
    s = sin(angle);
  function project(x: number, z: number, y: number): Point {
    return [
      w * 0.5 + scale * (x * c - z * s),
      h * 0.58 + scale * ((x * s + z * c) * 0.46 - y),
    ];
  }
  const n = 54;
  const grid = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => {
      const x = (i * 2) / n - 1,
        z = (j * 2) / n - 1;
      return { x, z, y: ridge(x, z) };
    }),
  );
  ctx.lineWidth = 0.65;
  // Paint the furthest rows first in both axes so the ridges hide the slopes behind them.
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      const i = s > 0 ? a : n - 1 - a,
        j = c > 0 ? b : n - 1 - b;
      const f = grid[i][j],
        g = grid[i + 1][j],
        k = grid[i][j + 1],
        l = grid[i + 1][j + 1];
      const corners = [f, g, l, k];
      const points = corners.map((p) => project(p.x, p.z, p.y));
      for (const edge of [0, 1, 2, 3]) {
        if (
          ![
            j === 0 && c < 0,
            i === n - 1 && s > 0,
            j === n - 1 && c > 0,
            i === 0 && s < 0,
          ][edge]
        )
          continue;
        const next = (edge + 1) % 4;
        const u = corners[edge],
          v = corners[next];
        ctx.strokeStyle = ctx.fillStyle = edge % 2 ? "#233c50" : "#40596b";
        path(ctx, [
          points[edge],
          points[next],
          project(v.x, v.z, -0.15),
          project(u.x, u.z, -0.15),
        ]);
        ctx.fill();
      }
      const light = Math.max(
        22,
        Math.min(97, 49 + f.y * 50 + 155 * (g.y - k.y)),
      );
      ctx.fillStyle = "hsl(204 23% " + light + "%)";
      ctx.strokeStyle = "#213d5266";
      path(ctx, [...points, points[0]]);
      ctx.fill();
      ctx.stroke();
    }
  const flight = (t: number) =>
    project(1.72 * t - 0.86, 0.42 * sin(t * 5), 0.85 + 0.22 * sin(PI * t));
  ctx.strokeStyle = "#ee602a";
  ctx.lineWidth = 2;
  path(
    ctx,
    Array.from({ length: 70 }, (_, i) => flight(i / 69)),
  );
  for (const t of [0, 0.56, 1]) {
    const [x, y] = flight(t);
    ctx.fillStyle = "#ff773a";
    ctx.beginPath();
    ctx.arc(x, y, t === 0.56 ? 5 : 3, 0, 2 * PI);
    ctx.fill();
  }
}

function horizon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  offset: number,
) {
  const point = (x: number, z: number): Point => {
    const depth = 0.7 + z * 0.68;
    const u = x + 0.022 * offset * z;
    const peak =
      0.32 * exp(-24 * (u - 0.6 + 0.14 * sin(4 * z)) ** 2) +
      0.23 * exp(-12 * (u + 0.8 - 0.23 * z) ** 2);
    const y =
      peak * (0.74 + 0.18 * sin(15 * u + 6 * z) + 0.08 * cos(31 * u - 3 * z)) +
      0.047 * sin(10 * u - 5 * z);
    return [w * (0.5 + 0.5 * u * depth), h * (0.53 + 0.62 * z * z - y)];
  };
  ctx.lineWidth = 0.8;
  for (let i = 0; i <= 38; i++) {
    const z = i / 38;
    ctx.strokeStyle = "rgba(186,219,236," + 0.34 * sin(z * PI) + ")";
    path(
      ctx,
      Array.from({ length: 145 }, (_, j) => point(j / 48 - 1.5, z)),
    );
  }
  ctx.strokeStyle = "#cedee818";
  for (let i = -42; i <= 42; i++)
    path(
      ctx,
      Array.from({ length: 39 }, (_, j) => point(i / 28, j / 38)),
    );
  const route = (t: number): Point => {
    const [x, y] = point(0.06 + t * 0.96, 0.78 - t * 0.55);
    return [x, y - h * (0.09 + 0.1 * sin(t * PI))];
  };
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#ffa16a";
  ctx.shadowColor = "#ff6a22";
  ctx.shadowBlur = 9;
  path(
    ctx,
    Array.from({ length: 121 }, (_, i) => route(i / 120)),
  );
  for (const t of [0, 0.48, 1]) {
    const [x, y] = route(t);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, 2 * PI);
    ctx.fillStyle = "#fff3dd";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, 2 * PI);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
}

export function Landscape({ hero = false }: { hero?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const parent = canvas.closest("section")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let angle = hero ? 0 : 0.68,
      drag: number | null = null,
      frame = 0;
    function render() {
      frame = 0;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      ctx!.clearRect(0, 0, w, h);
      if (hero) horizon(ctx!, w, h, angle);
      else relief(ctx!, w, h, angle);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      schedule();
    });
    resize.observe(canvas);
    function move(event: PointerEvent) {
      if (hero) {
        if (reduce.matches || event.pointerType === "touch") return;
        angle = (event.clientX / window.innerWidth) * 2 - 1;
        parent.style.setProperty("--drift", -angle * 12 + "px");
      } else {
        if (drag === null) return;
        angle += (event.clientX - drag) * 0.012;
        drag = event.clientX;
      }
      schedule();
    }
    function start(event: PointerEvent) {
      if (hero) return;
      canvas.setPointerCapture(event.pointerId);
      drag = event.clientX;
    }
    function end() {
      drag = null;
    }
    function keys(event: KeyboardEvent) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        angle += event.key === "ArrowLeft" ? -0.18 : 0.18;
        schedule();
      }
    }
    parent.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("keydown", keys);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      parent.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("lostpointercapture", end);
      canvas.removeEventListener("keydown", keys);
    };
  }, [hero]);
  return hero ? (
    <canvas className="horizon" aria-hidden="true" ref={ref} />
  ) : (
    <figure className="relief">
      <canvas
        ref={ref}
        tabIndex={0}
        aria-label="Mountain terrain with an orange flight path. Drag or use left and right arrows to rotate."
      />
      <figcaption>↔ &nbsp; Drag to rotate terrain</figcaption>
    </figure>
  );
}
