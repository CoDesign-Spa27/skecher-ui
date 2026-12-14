"use client";

import {
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils";

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

// 3D simplex noise by Ian McEwan and Stefan Gustavson (MIT), from webgl-noise.
const SIMPLEX_3D = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

const FIELD_SHADER = `
precision highp float;
varying vec2 vUv;

uniform float uAspect;
uniform float uTime;
uniform float uScale;
uniform float uDevelop;
uniform vec4 uCover;
uniform sampler2D uImage;
uniform vec3 uPointer;

${SIMPLEX_3D}

float fbm(vec3 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * snoise(p);
    p.xy = p.xy * 2.02 + vec2(17.3, -9.1);
    p.z *= 1.6;
    amp *= 0.5;
  }
  return sum;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * uScale * 1.6;
  float t = uTime;

  vec2 q = vec2(fbm(vec3(p, t * 0.22)), fbm(vec3(p + vec2(5.2, 1.3), t * 0.22)));
  vec2 w = p + 1.2 * q - vec2(0.4, 0.15) * t * 0.6;
  float n0 = 0.5 + 0.62 * fbm(vec3(w, t * 0.35));
  float n1 = 0.5 + 0.62 * fbm(vec3(w + vec2(0.6, -0.4), t * 0.35 + 0.7));

  float ink = clamp((n0 - 0.5) * 1.6 + 0.34, 0.0, 1.0);
  float glint = clamp((n1 - 0.6) * 2.4, 0.0, 1.0);
  float foil = smoothstep(0.66, 0.86, n1) * smoothstep(0.3, 0.55, n0);

  vec3 photo = texture2D(uImage, vUv * uCover.xy + uCover.zw).rgb;
  float lum = dot(photo, vec3(0.299, 0.587, 0.114));
  float imageInk = clamp((0.82 - lum) * 1.3, 0.0, 1.0);
  float imageGlint = clamp((lum - 0.62) * 2.4, 0.0, 1.0);

  ink = mix(ink, imageInk, uDevelop);
  glint = mix(glint, imageGlint, uDevelop);
  foil *= 1.0 - uDevelop;

  vec2 d = (vUv - uPointer.xy) * vec2(uAspect, 1.0);
  float bloom = uPointer.z * exp(-dot(d, d) / 0.02);
  ink = clamp(ink + bloom * 0.45, 0.0, 1.0);
  foil = clamp(foil + bloom * 0.5, 0.0, 1.0);

  gl_FragColor = vec4(ink, glint, foil, 1.0);
}
`;

const SCREEN_SHADER = `
precision highp float;
varying vec2 vUv;

uniform sampler2D uField;
uniform sampler2D uImage;
uniform vec4 uCover;
uniform vec2 uResolution;
uniform float uAspect;
uniform float uTime;
uniform float uCell;
uniform float uReveal;
uniform float uChroma;
uniform float uHasImage;
uniform vec3 uPaper;
uniform vec3 uSheen;
uniform vec3 uInk;
uniform vec3 uGlint;

const vec3 RED = vec3(1.0, 0.22, 0.32);
const vec3 GREEN = vec3(0.2, 1.0, 0.55);
const vec3 BLUE = vec3(0.28, 0.45, 1.0);

vec2 rotate(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

float radiusFor(float c) {
  return mix(sqrt(c * 0.31831), 0.7071 * sqrt(c), c * c);
}

float dotEdge(vec2 q, vec2 centre, float radius) {
  float aa = 0.85 / uCell;
  return (1.0 - smoothstep(radius - aa, radius + aa, length(q - centre))) * step(0.003, radius);
}

float frontAt(vec2 uv) {
  return 0.6 * uv.x + 0.4 * (1.0 - uv.y)
    + 0.035 * sin(uv.y * 13.0 + uTime * 1.2)
    + 0.03 * sin(uv.x * 10.0 - uTime * 0.9);
}

float revealAt(vec2 uv) {
  float progress = mix(-0.28, 1.32, uReveal);
  return clamp((progress - frontAt(uv)) / 0.22, 0.0, 1.0);
}

float fringeAt(vec2 uv) {
  float t = revealAt(uv);
  return 4.0 * t * (1.0 - t);
}

float screen(vec2 px, float angle, int mode, vec2 shift) {
  vec2 q = rotate(px, -angle) / uCell;
  vec2 base = floor(q - 0.5) + 0.5;
  float result = 0.0;
  for (int i = 0; i < 2; i++) {
    for (int j = 0; j < 2; j++) {
      vec2 centre = base + vec2(float(i), float(j));
      vec2 uv = rotate(centre * uCell, angle) / uResolution;
      vec4 field = texture2D(uField, uv + shift);
      float c;
      if (mode == 0) c = field.r;
      else if (mode == 1) c = field.g;
      else if (mode == 2) c = uChroma * clamp(field.b * 0.7 + fringeAt(uv) * 0.9, 0.0, 1.0) * 0.55;
      else c = revealAt(uv);
      float r = mode == 3 ? 0.7071 * c * 1.04 : radiusFor(c);
      result = max(result, dotEdge(q, centre, r));
    }
  }
  return result;
}

vec3 screenBlend(vec3 base, vec3 light, float amount) {
  return 1.0 - (1.0 - base) * (1.0 - light * amount);
}

void main() {
  vec2 px = vUv * uResolution;

  float band = dot(vUv * vec2(uAspect, 1.0), vec2(0.86, 0.5));
  float sheen = pow(0.5 + 0.5 * sin(band * 3.4 - uTime * 0.5), 2.5);
  vec3 color = mix(uPaper, uSheen, sheen * 0.75);

  float ink = screen(px, 0.7854, 0, vec2(0.0));
  float glint = screen(px, 0.2618, 1, vec2(0.0));
  color = mix(color, uInk, ink * 0.92);
  color = mix(color, uGlint, glint * 0.9);

  if (uChroma > 0.0) {
    float shift = 1.5 / uResolution.x;
    float r = screen(px, 0.0, 2, vec2(-shift, 0.0));
    float g = screen(px, 0.5236, 2, vec2(0.0, shift));
    float b = screen(px, 1.0472, 2, vec2(shift, 0.0));
    color = screenBlend(color, RED, r * 0.9);
    color = screenBlend(color, GREEN, g * 0.9);
    color = screenBlend(color, BLUE, b * 0.9);
  }

  if (uHasImage > 0.5 && uReveal > 0.0) {
    vec3 photo = texture2D(uImage, vUv * uCover.xy + uCover.zw).rgb;
    color = mix(color, photo, screen(px, 0.0, 3, vec2(0.0)));
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

export type HalftoneRevealMetal = "silver" | "gold";

export type HalftoneRevealColors = {
  paper: string;
  sheen: string;
  ink: string;
  glint: string;
};

const METALS: Record<HalftoneRevealMetal, HalftoneRevealColors> = {
  silver: { paper: "#a9aeb6", sheen: "#eef0f3", ink: "#17191e", glint: "#ffffff" },
  gold: { paper: "#a8813d", sheen: "#f6dc98", ink: "#24180a", glint: "#fff3d2" },
};

const MAX_DPR = 2;
const FIELD_DOWNSCALE = 4;
const DEVELOP_SECONDS = 0.9;
const REVEAL_SECONDS = 1.3;
const POINTER_EASE = 10;

type RGB = [number, number, number];

let colorContext: CanvasRenderingContext2D | null = null;

function resolveColor(color: string, host: HTMLElement): RGB {
  let value = color;
  if (color.includes("var(")) {
    const probe = document.createElement("span");
    probe.style.color = color;
    probe.style.display = "none";
    host.appendChild(probe);
    value = getComputedStyle(probe).color;
    probe.remove();
  }
  if (!colorContext) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    colorContext = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!colorContext) return [0, 0, 0];
  colorContext.clearRect(0, 0, 1, 1);
  colorContext.fillStyle = "#000";
  colorContext.fillStyle = value;
  colorContext.fillRect(0, 0, 1, 1);
  const [r, g, b] = colorContext.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

function link(gl: WebGLRenderingContext, fragment: string) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

function locations<T extends string>(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  names: readonly T[],
) {
  return Object.fromEntries(
    names.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<T, WebGLUniformLocation | null>;
}

function makeTexture(gl: WebGLRenderingContext) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function approach(value: number, target: number, step: number) {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

export type HalftoneRevealProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  src?: string;
  alt?: string;
  generating?: boolean;
  metal?: HalftoneRevealMetal;
  colors?: Partial<HalftoneRevealColors>;
  chroma?: number;
  cellSize?: number;
  scale?: number;
  speed?: number;
  aspectRatio?: string;
  interactive?: boolean;
  onRevealComplete?: () => void;
  crossOrigin?: "anonymous" | "use-credentials" | "";
  children?: ReactNode;
};

type Live = {
  generating: boolean;
  chroma: number;
  cellSize: number;
  scale: number;
  speed: number;
  interactive: boolean;
  onRevealComplete?: () => void;
};

export function HalftoneReveal({
  src,
  alt = "",
  generating = false,
  metal = "silver",
  colors,
  chroma = 0.6,
  cellSize = 5,
  scale = 1,
  speed = 0.4,
  aspectRatio = "1 / 1",
  interactive = true,
  onRevealComplete,
  crossOrigin = "anonymous",
  className,
  style,
  children,
  ...props
}: HalftoneRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [fallback, setFallback] = useState(false);

  const palette = { ...METALS[metal], ...colors };
  const paletteKey = `${palette.paper}|${palette.sheen}|${palette.ink}|${palette.glint}`;

  const live = useRef<Live>({
    generating,
    chroma,
    cellSize,
    scale,
    speed,
    interactive,
    onRevealComplete,
  });
  live.current = {
    generating,
    chroma: Math.max(0, chroma),
    cellSize: Math.max(2, cellSize),
    scale: Math.max(0.1, scale),
    speed,
    interactive,
    onRevealComplete,
  };
  const resolved = useRef<RGB[]>([
    [0.66, 0.68, 0.71],
    [0.93, 0.94, 0.95],
    [0.09, 0.1, 0.12],
    [1, 1, 1],
  ]);
  const wake = useRef<() => void>(() => {});
  const setSource = useRef<(src: string | undefined) => void>(() => {});

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;
    const resolve = () => {
      resolved.current = paletteKey.split("|").map((color) => resolveColor(color, host));
      wake.current();
    };
    resolve();
    const observer = new MutationObserver(resolve);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
    return () => observer.disconnect();
  }, [paletteKey]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props are the triggers.
  useEffect(() => {
    wake.current();
  }, [generating, chroma, cellSize, scale, speed, interactive]);

  useEffect(() => {
    setSource.current(src);
  }, [src]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: WebGL is set up once; src and other props are read through refs.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement("canvas");
    canvas.className = "pointer-events-none absolute inset-0 block size-full";
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    const fieldProgram = gl && link(gl, FIELD_SHADER);
    const screenProgram = gl && link(gl, SCREEN_SHADER);
    if (!gl || !fieldProgram || !screenProgram) {
      setFallback(true);
      return;
    }

    const fieldU = locations(gl, fieldProgram, [
      "uAspect",
      "uTime",
      "uScale",
      "uDevelop",
      "uCover",
      "uImage",
      "uPointer",
    ] as const);
    const screenU = locations(gl, screenProgram, [
      "uField",
      "uImage",
      "uCover",
      "uResolution",
      "uAspect",
      "uTime",
      "uCell",
      "uReveal",
      "uChroma",
      "uHasImage",
      "uPaper",
      "uSheen",
      "uInk",
      "uGlint",
    ] as const);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const fieldTexture = makeTexture(gl);
    const imageTexture = makeTexture(gl);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([128, 128, 128, 255]),
    );
    const framebuffer = gl.createFramebuffer();

    container.insertBefore(canvas, container.firstChild);
    canvasRef.current = canvas;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let fieldWidth = 0;
    let fieldHeight = 0;
    let dpr = 1;
    let time = 0;
    let last = 0;
    let frame = 0;
    let visible = true;
    let lost = false;

    let develop = 0;
    let reveal = 0;
    let isRevealed = false;
    let hasImage = false;
    let textureSize: [number, number] = [1, 1];
    let pending: HTMLImageElement | null = null;
    let loadToken = 0;

    const pointer = { x: 0.5, y: 0.5, strength: 0, tx: 0.5, ty: 0.5, target: 0 };

    const cover = (): [number, number, number, number] => {
      const frameRatio = width / height;
      const imageRatio = textureSize[0] / textureSize[1];
      const sx = imageRatio > frameRatio ? frameRatio / imageRatio : 1;
      const sy = imageRatio > frameRatio ? 1 : imageRatio / frameRatio;
      return [sx, -sy, (1 - sx) / 2, 1 - (1 - sy) / 2];
    };

    const draw = () => {
      if (lost || width === 0 || height === 0) return;
      const s = live.current;
      const [paper, sheen, ink, glint] = resolved.current;
      const [cx, cy, ox, oy] = cover();

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, imageTexture);

      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, fieldWidth, fieldHeight);
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram is not a React hook.
      gl.useProgram(fieldProgram);
      gl.uniform1f(fieldU.uAspect, width / height);
      gl.uniform1f(fieldU.uTime, time);
      gl.uniform1f(fieldU.uScale, s.scale);
      gl.uniform1f(fieldU.uDevelop, hasImage ? develop : 0);
      gl.uniform4f(fieldU.uCover, cx, cy, ox, oy);
      gl.uniform1i(fieldU.uImage, 1);
      gl.uniform3f(fieldU.uPointer, pointer.x, pointer.y, s.interactive ? pointer.strength : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram is not a React hook.
      gl.useProgram(screenProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
      gl.uniform1i(screenU.uField, 0);
      gl.uniform1i(screenU.uImage, 1);
      gl.uniform4f(screenU.uCover, cx, cy, ox, oy);
      gl.uniform2f(screenU.uResolution, canvas.width, canvas.height);
      gl.uniform1f(screenU.uAspect, width / height);
      gl.uniform1f(screenU.uTime, time);
      gl.uniform1f(screenU.uCell, s.cellSize * dpr);
      gl.uniform1f(screenU.uReveal, reveal);
      gl.uniform1f(screenU.uChroma, s.chroma);
      gl.uniform1f(screenU.uHasImage, hasImage ? 1 : 0);
      gl.uniform3fv(screenU.uPaper, paper);
      gl.uniform3fv(screenU.uSheen, sheen);
      gl.uniform3fv(screenU.uInk, ink);
      gl.uniform3fv(screenU.uGlint, glint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const markRevealed = (value: boolean) => {
      if (value === isRevealed) return;
      isRevealed = value;
      if (!value) canvas.style.visibility = "visible";
      setRevealed(value);
      if (value) live.current.onRevealComplete?.();
    };

    const advance = (dt: number) => {
      const instant = reducedMotion.matches;
      const show = !live.current.generating && hasImage && !pending;
      const developStep = instant ? 1 : dt / DEVELOP_SECONDS;
      const revealStep = instant ? 1 : dt / REVEAL_SECONDS;
      const before = develop + reveal;

      if (show) {
        develop = approach(develop, 1, developStep);
        if (develop >= 1) reveal = approach(reveal, 1, revealStep);
      } else {
        reveal = approach(reveal, 0, revealStep);
        if (reveal <= 0) develop = approach(develop, 0, developStep);
        if (pending && reveal <= 0 && develop <= 0) upload(pending);
      }
      return develop + reveal !== before;
    };

    const upload = (image: HTMLImageElement) => {
      pending = null;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, imageTexture);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        textureSize = [image.naturalWidth, image.naturalHeight];
        hasImage = true;
      } catch {
        hasImage = false;
        canvas.style.transition = "opacity 600ms";
        canvas.style.opacity = "0";
      }
    };

    const settled = () => {
      if (live.current.generating) return false;
      return hasImage && !pending ? reveal >= 1 : false;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!reducedMotion.matches) time += dt * live.current.speed;

      const ease = 1 - Math.exp(-POINTER_EASE * dt);
      pointer.x += (pointer.tx - pointer.x) * ease;
      pointer.y += (pointer.ty - pointer.y) * ease;
      pointer.strength += (pointer.target - pointer.strength) * ease * 0.6;

      const changing = advance(dt);
      if (settled()) {
        draw();
        markRevealed(true);
        return;
      }
      markRevealed(false);
      draw();
      if (visible && !lost && (!reducedMotion.matches || changing))
        frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (frame || lost) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    wake.current = start;

    setSource.current = (next) => {
      const token = ++loadToken;
      if (!next) {
        pending = null;
        hasImage = false;
        start();
        return;
      }
      const image = new Image();
      if (crossOrigin !== undefined) image.crossOrigin = crossOrigin;
      image.decoding = "async";
      image.onload = () => {
        if (token !== loadToken) return;
        if (!hasImage) upload(image);
        else pending = image;
        start();
      };
      image.src = next;
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      fieldWidth = Math.max(8, Math.ceil(width / FIELD_DOWNSCALE));
      fieldHeight = Math.max(8, Math.ceil(height / FIELD_DOWNSCALE));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        fieldWidth,
        fieldHeight,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTexture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      draw();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!live.current.interactive || reducedMotion.matches || isRevealed) return;
      const rect = container.getBoundingClientRect();
      pointer.tx = (event.clientX - rect.left) / rect.width;
      pointer.ty = 1 - (event.clientY - rect.top) / rect.height;
      if (pointer.target === 0) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.target = 1;
    };
    const onPointerLeave = () => {
      pointer.target = 0;
    };
    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) start();
      else stop();
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      stop();
      setFallback(true);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden;
      if (visible) start();
      else stop();
    });
    intersectionObserver.observe(container);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    reducedMotion.addEventListener("change", start);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onLost);

    resize();
    setSource.current(src);
    start();

    return () => {
      stop();
      wake.current = () => {};
      setSource.current = () => {};
      loadToken++;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      reducedMotion.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buffer);
      gl.deleteTexture(fieldTexture);
      gl.deleteTexture(imageTexture);
      gl.deleteFramebuffer(framebuffer);
      gl.deleteProgram(fieldProgram);
      gl.deleteProgram(screenProgram);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      canvasRef.current = null;
    };
  }, [crossOrigin]);

  const showImage = src && (revealed || fallback) && !generating;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) canvas.style.visibility = revealed && showImage ? "hidden" : "visible";
  }, [revealed, showImage]);

  return (
    <div
      aria-busy={generating || undefined}
      className={cn("relative isolate overflow-hidden", className)}
      data-slot="halftone-reveal"
      data-state={generating ? "generating" : revealed ? "revealed" : "revealing"}
      ref={containerRef}
      style={{ aspectRatio, backgroundColor: palette.paper, ...style }}
      {...props}
    >
      {src ? (
        // biome-ignore lint/performance/noImgElement: the shader samples this exact source.
        <img
          alt={alt}
          className={cn(
            "pointer-events-none absolute inset-0 size-full object-cover",
            fallback && "transition-opacity duration-700",
            showImage ? "opacity-100" : "opacity-0",
          )}
          crossOrigin={crossOrigin}
          draggable={false}
          src={src}
        />
      ) : null}
      {fallback && !showImage ? (
        <div
          aria-hidden
          className="absolute inset-0 animate-pulse"
          style={{
            backgroundImage: `radial-gradient(circle, ${palette.ink} 30%, transparent 32%)`,
            backgroundSize: "8px 8px",
            opacity: 0.35,
          }}
        />
      ) : null}
      {children ? <div className="relative z-10 size-full">{children}</div> : null}
    </div>
  );
}
