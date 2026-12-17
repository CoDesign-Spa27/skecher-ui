"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

type Layer = {
  density: number;
  size: [number, number];
  speed: [number, number];
  alpha: [number, number];
  sway: number;
  drift: number;
  lands: boolean;
};

const LAYERS: Layer[] = [
  {
    alpha: [0.18, 0.42],
    density: 0.00006,
    drift: 0.45,
    lands: false,
    size: [0.6, 1.2],
    speed: [12, 24],
    sway: 5,
  },
  {
    alpha: [0.55, 0.92],
    density: 0.000045,
    drift: 0.8,
    lands: true,
    size: [1.2, 2.3],
    speed: [30, 52],
    sway: 11,
  },
  {
    alpha: [0.14, 0.3],
    density: 0.000007,
    drift: 1.25,
    lands: false,
    size: [3.5, 6.5],
    speed: [64, 96],
    sway: 20,
  },
];

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  alpha: number;
  phase: number;
  freq: number;
  push: number;
  layer: number;
};

type Crumb = { x: number; y: number; vx: number; vy: number; life: number; r: number };

type Origin = { left: number; top: number };

type Pile = {
  key: string;
  surface: Float32Array;
  cling: Float32Array;
  grain: Float32Array;
  depth: Float32Array;
  max: number;
  reach: number;
};

type Bulb = { x: number; y: number; angle: number; color: number; seed: number };

type Garland = {
  key: string;
  offset: number;
  wire: Float32Array;
  bulbs: Bulb[];
  scale: number;
};

const NONE = Number.POSITIVE_INFINITY;
const SLOPE = 1.05;
const OVERLAP = 1.4;
const SETTLE_DELAY = 1.3;
const BULB_COLORS = ["#ff4b4b", "#ffcf5a", "#4fe08a", "#5fb4ff", "#ff8a3d"];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function makeGlow(color: string, core = "rgba(255,255,255,1)") {
  const size = 64;
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, core);
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

function withAlpha(hex: string, alpha: number) {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16},${(value >> 8) & 255},${value & 255},${alpha})`;
}

function cornerRadius(el: HTMLElement) {
  const own = Number.parseFloat(getComputedStyle(el).borderTopLeftRadius);
  if (own) return own;
  const child = el.firstElementChild;
  return child ? Number.parseFloat(getComputedStyle(child).borderTopLeftRadius) || 0 : 0;
}

function buildPile(el: HTMLElement, rect: DOMRect, previous: Pile | undefined): Pile | null {
  const width = Math.ceil(rect.width);
  if (width < 8) return null;
  const radius = Math.min(cornerRadius(el), width / 2, rect.height / 2);
  const key = `${width}|${radius}`;
  if (previous?.key === key) return previous;

  const surface = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const dx = Math.min(x + 0.5, width - x - 0.5);
    surface[x] = dx < radius ? radius - Math.sqrt(radius * radius - (radius - dx) ** 2) : 0;
  }

  const cling = new Float32Array(width);
  const grain = new Float32Array(width);
  let wander = Math.random();
  for (let x = 0; x < width; x++) {
    wander = Math.min(1, Math.max(0, wander + (Math.random() - 0.5) * 0.16));
    grain[x] = 0.6 + wander * 0.7;
    const left = surface[x - 1] ?? NONE;
    const right = surface[x + 1] ?? NONE;
    const steep = Math.max(Math.abs(surface[x] - left), Math.abs(right - surface[x]));
    cling[x] = steep < 1.4 ? 1.3 : steep < 2.6 ? 0.5 : 0;
  }

  return { cling, depth: new Float32Array(width), grain, key, max: 10, reach: 38, surface };
}

function rasterTops(el: HTMLElement, box: DOMRect) {
  const text = el.textContent ?? "";
  const width = Math.ceil(box.width);
  const height = Math.ceil(box.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  const style = getComputedStyle(el);
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing;
  const metrics = ctx.measureText(text);
  ctx.setTransform(width / Math.max(1, metrics.width), 0, 0, 1, 0, 0);
  ctx.fillText(text, 0, metrics.fontBoundingBoxAscent);

  const pixels = ctx.getImageData(0, 0, width, height).data;
  const tops: { x: number; y: number }[] = [];
  for (let x = 0; x < width; x += 2) {
    for (let y = 0; y < height; y++) {
      if (pixels[(y * width + x) * 4 + 3] > 110) {
        tops.push({ x, y });
        break;
      }
    }
  }
  return tops;
}

function buildGarland(el: HTMLElement, box: DOMRect, previous: Garland | null): Garland | null {
  const text = el.textContent ?? "";
  if (!text || box.width < 20) return null;
  const fontSize = Number.parseFloat(getComputedStyle(el).fontSize);
  const key = `${text}|${fontSize}|${Math.round(box.width)}`;
  if (previous?.key === key) return previous;

  const tops = rasterTops(el, box);
  if (!tops || tops.length < 2) return null;

  const hull: { x: number; y: number }[] = [];
  for (const point of tops) {
    while (hull.length >= 2) {
      const o = hull[hull.length - 2];
      const a = hull[hull.length - 1];
      const cross = (a.x - o.x) * (point.y - o.y) - (a.y - o.y) * (point.x - o.x);
      if (cross > 0) break;
      hull.pop();
    }
    hull.push(point);
  }

  const lift = fontSize * 0.02;
  const tail = fontSize * 0.34;
  const offset = Math.ceil(tail);
  const first = hull[0];
  const last = hull[hull.length - 1];
  const wire = new Float32Array(Math.ceil(last.x - first.x + tail * 2) + 2).fill(Number.NaN);
  const at = (x: number, y: number) => {
    const index = Math.round(x - first.x + offset);
    if (index >= 0 && index < wire.length) wire[index] = y;
  };

  for (let x = first.x - tail; x < first.x; x++) {
    const u = (first.x - x) / tail;
    at(x, first.y - lift + u * u * fontSize * 0.42);
  }
  for (let i = 0; i < hull.length - 1; i++) {
    const a = hull[i];
    const b = hull[i + 1];
    const span = b.x - a.x;
    const sag = span > 10 ? Math.min(span * 0.16, fontSize * 0.2) : 0;
    for (let x = a.x; x <= b.x; x++) {
      const u = (x - a.x) / Math.max(1, span);
      at(x, a.y + (b.y - a.y) * u - lift + sag * 4 * u * (1 - u));
    }
  }
  for (let x = last.x; x <= last.x + tail; x++) {
    const u = (x - last.x) / tail;
    at(x, last.y - lift + u * u * fontSize * 0.42);
  }

  const bulbs: Bulb[] = [];
  const spacing = fontSize * 0.27;
  let travelled = spacing * 0.5;
  for (let i = 1; i < wire.length; i++) {
    if (Number.isNaN(wire[i]) || Number.isNaN(wire[i - 1])) continue;
    travelled += Math.hypot(1, wire[i] - wire[i - 1]);
    if (travelled < spacing) continue;
    travelled = 0;
    const slope = Math.atan2(wire[i] - wire[i - 1], 1);
    bulbs.push({
      angle: slope * 0.5 + (bulbs.length % 2 ? 0.12 : -0.12),
      color: bulbs.length % BULB_COLORS.length,
      seed: Math.random() * Math.PI * 2,
      x: i - offset + first.x,
      y: wire[i],
    });
  }

  return {
    bulbs,
    key,
    offset: offset - first.x,
    scale: Math.min(1.25, Math.max(0.55, fontSize / 128)),
    wire,
  };
}

function relax(pile: Pile, onSpill: (x: number, amount: number) => void) {
  const { surface, depth, cling } = pile;
  const n = surface.length;
  for (let pass = 0; pass < 2; pass++) {
    for (let x = 0; x < n; x++) {
      if (depth[x] <= 0) continue;
      const top = surface[x] - depth[x];
      for (let side = -1; side <= 1; side += 2) {
        const y = x + side;
        const free = depth[x] - cling[x];
        if (free <= 0) break;
        if (y < 0 || y >= n) {
          const lost = free * 0.35;
          depth[x] -= lost;
          onSpill(x, lost);
          continue;
        }
        const gap = surface[y] - depth[y] - top - SLOPE;
        if (gap <= 0) continue;
        const moved = Math.min(gap / 2, free);
        depth[x] -= moved;
        depth[y] += moved;
      }
    }
  }
  for (let x = 0; x < n; x++) {
    if (depth[x] > pile.max) depth[x] = pile.max;
  }
}

function deposit(pile: Pile, col: number, radius: number, amount: number) {
  const span = Math.ceil(radius);
  for (let i = -span; i <= span; i++) {
    const x = col + i;
    if (x < 0 || x >= pile.surface.length) continue;
    pile.depth[x] += amount * (1 - Math.abs(i) / (span + 1));
  }
}

export function HeroSnowfall({
  className,
  lightsRef,
}: {
  className?: string;
  lightsRef: React.RefObject<HTMLElement | null>;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const sprite = makeGlow("rgba(244,248,255,0.85)");
    const glows = BULB_COLORS.map((color) =>
      makeGlow(withAlpha(color, 0.55), withAlpha(color, 0.9)),
    );
    const flakes: Flake[] = [];
    const crumbs: Crumb[] = [];
    const piles = new Map<HTMLElement, Pile>();
    let garland: Garland | null = null;
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let gust = 0;
    let visible = true;
    let fontsReady = false;
    const pointer = { active: false, t: 0, vx: 0, vy: 0, x: 0, y: 0 };

    const spawn = (flake: Flake, top: boolean) => {
      const layer = LAYERS[flake.layer];
      flake.r = rand(layer.size[0], layer.size[1]);
      flake.vy = rand(layer.speed[0], layer.speed[1]);
      flake.alpha = rand(layer.alpha[0], layer.alpha[1]);
      flake.phase = rand(0, Math.PI * 2);
      flake.freq = rand(0.4, 1.3);
      flake.push = 0;
      flake.x = rand(-20, width + 20);
      flake.y = top ? rand(-40, -flake.r) : rand(-20, height);
    };

    const populate = () => {
      const area = width * height;
      LAYERS.forEach((layer, index) => {
        const target = Math.round(area * layer.density);
        const current = flakes.filter((flake) => flake.layer === index);
        for (let i = current.length; i < target; i++) {
          const flake = { layer: index } as Flake;
          spawn(flake, false);
          flakes.push(flake);
        }
        for (const flake of current.slice(target)) flakes.splice(flakes.indexOf(flake), 1);
      });
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
      if (reduceMotion) drawStill();
    };

    const measure = () => {
      const origin = host.getBoundingClientRect();
      const placed: { pile: Pile; at: Origin }[] = [];
      for (const el of host.querySelectorAll<HTMLElement>("[data-snow]")) {
        const rect = el.getBoundingClientRect();
        const pile = buildPile(el, rect, piles.get(el));
        if (!pile) continue;
        piles.set(el, pile);
        placed.push({ at: { left: rect.left - origin.left, top: rect.top - origin.top }, pile });
      }

      let lights: Origin | null = null;
      const title = lightsRef.current;
      if (title && fontsReady) {
        const range = document.createRange();
        range.selectNodeContents(title);
        const box = range.getBoundingClientRect();
        garland = buildGarland(title, box, garland);
        if (garland) lights = { left: box.left - origin.left, top: box.top - origin.top };
      }
      return { lights, placed };
    };

    const spill = (pile: Pile, at: Origin) => (x: number, amount: number) => {
      if (crumbs.length > 220 || Math.random() > amount * 1.6) return;
      crumbs.push({
        life: 1,
        r: rand(0.6, 1.3),
        vx: rand(-8, 8),
        vy: rand(-4, 10),
        x: at.left + x,
        y: at.top + pile.surface[x] - 0.5,
      });
    };

    const brush = (pile: Pile, at: Origin, dt: number) => {
      if (!pointer.active) return;
      const speed = Math.hypot(pointer.vx, pointer.vy);
      if (speed < 30) return;
      const { surface, depth, reach } = pile;
      const from = Math.max(0, Math.floor(pointer.x - at.left - reach));
      const to = Math.min(surface.length - 1, Math.ceil(pointer.x - at.left + reach));
      const strength = Math.min(1, speed / 700);
      for (let x = from; x <= to; x++) {
        if (depth[x] < 0.05) continue;
        const px = at.left + x;
        const py = at.top + surface[x] - depth[x];
        const distance = Math.hypot(px - pointer.x, py - pointer.y);
        if (distance > reach) continue;
        const taken = depth[x] * Math.min(1, (1 - distance / reach) * strength * 14 * dt);
        depth[x] -= taken;
        if (crumbs.length < 320 && Math.random() < taken * 0.9) {
          crumbs.push({
            life: 1,
            r: rand(0.7, 1.8),
            vx: pointer.vx * rand(0.15, 0.4) + rand(-30, 30),
            vy: pointer.vy * rand(0.1, 0.25) - rand(50, 150),
            x: px,
            y: py,
          });
        }
      }
    };

    const step = (dt: number) => {
      clock += dt;
      gust *= Math.exp(-dt * 0.9);
      const wind = Math.sin(clock * 0.13) * 7 + Math.sin(clock * 0.031 + 1.7) * 11 + gust;
      const scene = measure();
      const settling = clock > SETTLE_DELAY;

      for (const flake of flakes) {
        const layer = LAYERS[flake.layer];
        if (pointer.active && flake.layer > 0) {
          const dx = flake.x - pointer.x;
          const dy = flake.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 90 && distance > 0.1) {
            flake.push += (dx / distance) * (1 - distance / 90) * 260 * dt * layer.drift;
          }
        }
        flake.push *= Math.exp(-dt * 2.2);
        const before = flake.y;
        flake.x +=
          (wind * layer.drift +
            Math.sin(flake.phase + clock * flake.freq) * layer.sway +
            flake.push) *
          dt;
        flake.y += flake.vy * dt;

        let landed = false;
        if (settling && layer.lands) {
          for (const { pile, at } of scene.placed) {
            const col = Math.round(flake.x - at.left);
            if (col < 0 || col >= pile.surface.length || pile.cling[col] === 0) continue;
            const top = at.top + pile.surface[col] - pile.depth[col];
            if (before < top && flake.y >= top) {
              deposit(pile, col, flake.r * 2 + 2, 0.9 + flake.r * 0.5);
              landed = true;
              break;
            }
          }
        }

        if (landed || flake.y > height + flake.r) spawn(flake, true);
        if (flake.x < -30) flake.x += width + 60;
        else if (flake.x > width + 30) flake.x -= width + 60;
      }

      if (settling) {
        for (const { pile, at } of scene.placed) {
          const { depth, cling, grain, max } = pile;
          for (let x = 0; x < depth.length; x++) {
            if (cling[x] === 0) continue;
            if (depth[x] < max * 0.78 * grain[x]) depth[x] += 0.9 * grain[x] * dt;
          }
          brush(pile, at, dt);
          relax(pile, spill(pile, at));
        }
      }

      for (let i = crumbs.length - 1; i >= 0; i--) {
        const crumb = crumbs[i];
        crumb.vy += 420 * dt;
        crumb.vx *= Math.exp(-dt * 1.5);
        crumb.x += crumb.vx * dt;
        crumb.y += crumb.vy * dt;
        crumb.life -= dt * 0.9;
        if (crumb.life <= 0 || crumb.y > height) crumbs.splice(i, 1);
      }

      pointer.vx *= Math.exp(-dt * 6);
      pointer.vy *= Math.exp(-dt * 6);
      return scene;
    };

    const drawPile = (pile: Pile, at: Origin) => {
      const { surface, depth } = pile;
      const n = surface.length;
      let x = 0;
      while (x < n) {
        if (depth[x] < 0.25) {
          x++;
          continue;
        }
        const start = x;
        while (x < n && depth[x] >= 0.25) x++;
        const end = x - 1;
        if (end - start < 1) continue;

        const path = new Path2D();
        path.moveTo(at.left + start, at.top + surface[start] + OVERLAP);
        for (let i = start; i <= end; i++) {
          let sum = 0;
          let weight = 0;
          for (let k = -3; k <= 3; k++) {
            const j = Math.min(end, Math.max(start, i + k));
            const w = 4 - Math.abs(k);
            sum += (surface[j] - depth[j]) * w;
            weight += w;
          }
          path.lineTo(at.left + i + 0.5, at.top + Math.min(surface[i] - 0.4, sum / weight));
        }
        for (let i = end; i >= start; i--) {
          path.lineTo(at.left + i + 0.5, at.top + surface[i] + OVERLAP);
        }
        path.closePath();

        ctx.save();
        ctx.translate(0, 1.4);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fill(path);
        ctx.restore();
        ctx.fillStyle = "#eef3fc";
        ctx.fill(path);
      }

      ctx.fillStyle = "#ffffff";
      for (let i = 3; i < n; i += 6) {
        if (depth[i] < 2) continue;
        const twinkle = Math.sin(clock * 2.3 + i * 12.9898 + at.left) * 0.5 + 0.5;
        if (twinkle < 0.82) continue;
        ctx.globalAlpha = (twinkle - 0.82) * 5;
        ctx.fillRect(at.left + i, at.top + surface[i] - depth[i] + 0.6, 1.2, 1.2);
      }
      ctx.globalAlpha = 1;
    };

    const drawGarland = (at: Origin) => {
      if (!garland) return;
      const fade = reduceMotion ? 1 : Math.min(1, Math.max(0, (clock - SETTLE_DELAY) / 0.9));
      if (fade <= 0) return;
      const { wire, offset, bulbs, scale } = garland;

      ctx.globalAlpha = fade;
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i < wire.length; i++) {
        if (Number.isNaN(wire[i])) {
          drawing = false;
          continue;
        }
        const x = at.left + i - offset;
        const y = at.top + wire[i];
        if (drawing) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        drawing = true;
      }
      ctx.strokeStyle = "#16301f";
      ctx.lineWidth = 1.6 * scale;
      ctx.lineCap = "round";
      ctx.stroke();

      bulbs.forEach((bulb, index) => {
        const x = at.left + bulb.x;
        const y = at.top + bulb.y;
        let glow = reduceMotion
          ? 0.85
          : 0.55 + 0.45 * Math.sin(clock * 1.7 - index * 0.85 + bulb.seed * 0.3);
        if (!reduceMotion && Math.sin(clock * 7 + bulb.seed * 9) > 0.985) glow *= 0.4;
        if (pointer.active) {
          const distance = Math.hypot(pointer.x - x, pointer.y - y);
          if (distance < 80) glow = Math.min(1.35, glow + (1 - distance / 80) * 0.8);
        }
        const color = BULB_COLORS[bulb.color];

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(bulb.angle);
        ctx.fillStyle = "#3b3a2a";
        ctx.fillRect(-1.6 * scale, 0, 3.2 * scale, 3 * scale);
        ctx.beginPath();
        ctx.ellipse(0, 7.2 * scale, 3 * scale, 4.6 * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = fade * (0.55 + 0.45 * Math.min(1, glow));
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-0.9 * scale, 5.6 * scale, 0.9 * scale, 1.6 * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = fade * Math.min(1, glow * 0.75);
        const size = (30 + glow * 16) * scale;
        const cx = x - Math.sin(bulb.angle) * 7 * scale;
        const cy = y + Math.cos(bulb.angle) * 7 * scale;
        ctx.drawImage(glows[bulb.color], cx - size / 2, cy - size / 2, size, size);
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    };

    const draw = (scene: ReturnType<typeof measure>) => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        if (flake.layer === 2) continue;
        ctx.globalAlpha = flake.alpha;
        const size = flake.r * 2.6;
        ctx.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      for (const { pile, at } of scene.placed) drawPile(pile, at);
      if (scene.lights) drawGarland(scene.lights);
      ctx.fillStyle = "#eef3fc";
      for (const crumb of crumbs) {
        ctx.globalAlpha = Math.max(0, crumb.life);
        ctx.fillRect(crumb.x - crumb.r / 2, crumb.y - crumb.r / 2, crumb.r, crumb.r);
      }
      for (const flake of flakes) {
        if (flake.layer !== 2) continue;
        ctx.globalAlpha = flake.alpha;
        const size = flake.r * 3;
        ctx.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };

    function drawStill() {
      const scene = measure();
      for (const { pile } of scene.placed) {
        for (let x = 0; x < pile.depth.length; x++) {
          if (pile.cling[x] > 0) pile.depth[x] = pile.max * 0.7 * pile.grain[x];
        }
        for (let i = 0; i < 40; i++) relax(pile, () => {});
      }
      draw(scene);
    }

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      draw(step(dt));
      schedule();
    };

    function schedule() {
      if (!frame && visible && !reduceMotion && !document.hidden)
        frame = requestAnimationFrame(tick);
    }

    const pause = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };

    const onMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const now = performance.now();
      const elapsed = Math.max(8, now - pointer.t) / 1000;
      if (pointer.active) {
        pointer.vx = pointer.vx * 0.4 + ((x - pointer.x) / elapsed) * 0.6;
        pointer.vy = pointer.vy * 0.4 + ((y - pointer.y) / elapsed) * 0.6;
        gust = Math.max(-90, Math.min(90, gust + pointer.vx * 0.012));
      }
      pointer.x = x;
      pointer.y = y;
      pointer.t = now;
      pointer.active = true;
    };

    const onLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    const onVisibility = () => (document.hidden ? pause() : schedule());

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else pause();
    });
    watcher.observe(host);

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);

    resize();
    document.fonts.ready.then(() => {
      fontsReady = true;
      if (reduceMotion) drawStill();
    });
    schedule();

    return () => {
      pause();
      observer.disconnect();
      watcher.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduceMotion, lightsRef]);

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    >
      <canvas className="block h-full w-full" ref={canvasRef} />
    </div>
  );
}
