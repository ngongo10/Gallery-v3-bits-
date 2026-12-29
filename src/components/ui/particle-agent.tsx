"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

interface Shape {
  pos: Float32Array;
  nor: Float32Array;
}

type Vec3 = [number, number, number];

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function smoothMax(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function collect(count: number, each: (i: number) => [Vec3, Vec3]): Shape {
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [p, n] = each(i);
    pos.set(p, i * 3);
    nor.set(n, i * 3);
  }
  return { pos, nor };
}

const BUST_TOP = 1;
const BUST_BOTTOM = -1.1;
const BUST_LIFT = 0.05;
const NECK = 0.16;
const SHOULDER = 1.0;
const COLLAR = -0.1;

function section(y: number) {
  const t = (y - 0.5) / 0.5;
  let hx = 0;
  let hz = 0;
  if (Math.abs(t) < 1) {
    const c = Math.sqrt(1 - t * t);
    hx = 0.37 * c * (1 + 0.3 * t);
    hz = 0.42 * c * (1 + 0.2 * t);
  }
  let bx = 0;
  let bz = 0;
  if (y < 0.3) {
    const slope = NECK + (COLLAR - y) * 1.9;
    bx = -smoothMax(-smoothMax(NECK, slope, 0.16), -SHOULDER, 0.3);
    bz = NECK + 0.14 * smooth(COLLAR, COLLAR - 0.5, y);
  }
  return {
    rx: smoothMax(hx, bx, 0.03),
    rz: smoothMax(hz, bz, 0.03),
    cz: -0.03 + 0.07 * smooth(-0.1, 0.25, y),
    n: 2 + 0.6 * smooth(COLLAR - 0.05, COLLAR - 0.55, y),
  };
}

function bustPoint(y: number, theta: number): Vec3 {
  const { rx, rz, cz, n } = section(y);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  return [
    rx * Math.sign(c) * Math.abs(c) ** e,
    y,
    cz + rz * Math.sign(s) * Math.abs(s) ** e,
  ];
}

function buildBust(count: number): Shape {
  const rand = mulberry(7);
  const STEPS = 400;
  const dy = (BUST_TOP - BUST_BOTTOM) / STEPS;
  const cdf = new Float32Array(STEPS);
  let total = 0;
  for (let i = 0; i < STEPS; i++) {
    const a = section(BUST_TOP - i * dy);
    const b = section(BUST_TOP - (i + 1) * dy);
    const girth = a.rx + a.rz + b.rx + b.rz;
    const slope = Math.hypot(dy, (b.rx + b.rz - a.rx - a.rz) / 2);
    total += girth * slope;
    cdf[i] = total;
  }
  const EPS = 0.004;
  return collect(count, () => {
    const pick = rand() * total;
    let lo = 0;
    let hi = STEPS - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const y = BUST_TOP - (lo + rand()) * dy;
    const { rx, rz } = section(y);
    const big = Math.max(rx, rz) || 1;
    let theta = 0;
    for (let tries = 0; tries < 10; tries++) {
      theta = rand() * Math.PI * 2;
      const speed = Math.hypot(rx * Math.sin(theta), rz * Math.cos(theta));
      if (rand() * big <= speed) break;
    }
    const p = bustPoint(y, theta);
    const a = bustPoint(y, theta + EPS);
    const b = bustPoint(y, theta - EPS);
    const c = bustPoint(y + EPS, theta);
    const d = bustPoint(y - EPS, theta);
    const tu: Vec3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const tv: Vec3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = normalize([
      tu[1] * tv[2] - tu[2] * tv[1],
      tu[2] * tv[0] - tu[0] * tv[2],
      tu[0] * tv[1] - tu[1] * tv[0],
    ]);
    const out = p[0] * n[0] + (Math.max(0, y - 0.5) + 0.05) * n[1] + (p[2] - section(y).cz) * n[2];
    if (out < 0) n = [-n[0], -n[1], -n[2]];
    p[1] += BUST_LIFT;
    return [p, n];
  });
}

const VERT = `
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec3 aSeed;

uniform vec2 uCenter;
uniform vec2 uScale;
uniform float uSize;
uniform float uTime;
uniform vec2 uBody;
uniform vec2 uHead;
uniform vec3 uColor;
uniform float uListen;
uniform float uThink;
uniform float uGrid;
uniform float uRows;
uniform float uBars;
uniform float uVoice;
uniform float uGlitch;
uniform float uSleep;
uniform float uShed;
uniform float uAssemble;

varying float vAlpha;
varying vec3 vColor;

const float CAMERA = 5.0;
const float CHIN = ${BUST_LIFT.toFixed(3)};

float hash(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

vec3 turn(vec3 v, vec2 by) {
  float cy = cos(by.x);
  float sy = sin(by.x);
  float cp = cos(by.y);
  float sp = sin(by.y);
  vec3 a = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  return vec3(a.x, cp * a.y - sp * a.z, sp * a.y + cp * a.z);
}

void main() {
  vec3 n0 = normalize(aNor + 0.0001);
  float hy = aPos.y - CHIN;
  float head = smoothstep(0.08, 0.26, hy);
  float front = smoothstep(0.0, 0.6, n0.z);
  float around = atan(aPos.x, aPos.z);

  float glow = 0.0;
  float lift = 0.0;

  // LISTENING — warm glow on the face
  glow += uListen * head * front * 0.35;

  // THINKING — rotating streaks in bands around the head + climbing wave on body
  float band = floor(hy * 10.0);
  float speed = (hash(band) - 0.5) * 5.0;
  float streak = pow(0.5 + 0.5 * sin(around * 2.0 + uTime * speed + hash(band + 7.0) * 6.283), 5.0);
  float climb = pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0);
  glow += uThink * mix(climb * 0.6, streak * 1.4, head);
  lift += uThink * head * streak * 0.04 * (0.5 + aSeed.z);

  // RESEARCH — latitude & longitude grid turning slowly
  float lat = smoothstep(0.9, 1.0, abs(sin(hy * 22.0)));
  float lon = smoothstep(0.9, 1.0, abs(sin(around * 4.0 + uTime * 0.5)));
  glow += uGrid * max(lat, lon) * mix(0.35, 1.0, head) * 0.95;

  // REVIEW — scanning beam down the front with horizontal lines
  float beamY = 1.15 - min(fract(uTime * 0.28) / 0.6, 1.0) * 2.4;
  float beam = exp(-pow((aPos.y - beamY) * 14.0, 2.0));
  float inked = step(fract(aPos.y * 14.0), 0.3);
  glow += uRows * front * (inked * smoothstep(beamY, beamY + 0.05, aPos.y) * 0.55 + beam * 0.6);

  // ANALYSE — rising and falling columns with bright caps
  float cell = aPos.x * 8.0 + 0.5;
  float level = -1.0 + (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(cell)) * 6.283))) * 2.0;
  float inColumn = step(0.18, fract(cell));
  float cap = exp(-pow((aPos.y - level) * 18.0, 2.0));
  glow += uBars * front * inColumn * (step(aPos.y, level) * 0.4 + cap * 0.9);

  // VOICE — sound rings entering from both sides of the head
  float heard = distance(vec3(abs(aPos.x), aPos.yz), vec3(0.34, CHIN + 0.5, 0.0));
  float spread = pow(0.5 + 0.5 * sin(heard * 26.0 - uTime * 6.0), 4.0) * exp(-heard * 0.9);
  float entry = exp(-heard * heard * 40.0);
  glow += uVoice * (spread * 1.4 + entry * 0.7);
  lift += uVoice * spread * 0.05;

  // ERROR — horizontal slices slip sideways
  float slice = floor(aPos.y * 16.0);
  float beat = floor(uTime * 7.0);
  float slip = (hash(slice + beat * 1.7) - 0.5) * step(0.72, hash(slice * 3.1 + beat));
  glow += uGlitch * abs(slip) * 1.1;

  // STREAMING — particles stream off both sides of the head
  float leaving = uShed * step(aSeed.x, 0.32) * head * smoothstep(0.1, 0.3, abs(aPos.x));
  float trip = fract(uTime * 0.25 + aSeed.y);
  glow += leaving * (1.0 - trip) * 0.85;

  float bend = smoothstep(-0.05, 0.3, hy);
  vec3 pivot = vec3(0.0, CHIN + 0.02, 0.0);

  vec3 drift = vec3(
    sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
    cos(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283),
    sin(uTime * (0.45 + aSeed.z) + aSeed.x * 6.283)
  );

  vec3 p = aPos + drift * 0.007 + n0 * lift;
  p.x += uGlitch * slip * 0.22;
  p += leaving * 0.9 * vec3(sign(aPos.x) * trip * (0.5 + aSeed.z), trip * trip * 0.35, (aSeed.x - 0.16) * trip);

  // Fly-in assembly: particles start scattered across the full page and fly into the bust
  float stagger = aSeed.z * 0.45;
  float arr = clamp((uAssemble - stagger) / 0.55, 0.0, 1.0);
  float arrEase = 1.0 - pow(1.0 - arr, 3.0);
  vec3 scatter = (aSeed - 0.5) * 11.0 + vec3(0.0, (aSeed.y - 0.5) * 4.0, 1.5 * aSeed.x);
  p = mix(aPos + scatter, p, arrEase);

  p = turn(p - pivot, uHead * bend) + pivot;
  vec3 n = turn(n0, uHead * bend);
  p = turn(p, uBody);
  n = turn(n, uBody);

  float persp = CAMERA / (CAMERA - p.z);
  vec2 screen = p.xy * persp;

  gl_Position = vec4(uCenter + screen * uScale, 0.0, 1.0);

  vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
  float facing = dot(n, toCamera);
  float rim = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.2);
  float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
  float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
  float patternActive = max(max(uGrid, uRows), max(uBars, max(uThink, uVoice)));
  float light = 0.14 + 0.48 * key * key + 1.2 * rim + 0.68 * pow(bounce, 3.0);
  light *= 1.0 - 0.32 * patternActive;
  light += glow;
  light *= mix(1.0, 0.35 + 0.12 * sin(uTime * 1.2), uSleep);
  light *= mix(0.14, 1.0, smoothstep(-0.2, 0.15, facing));
  light *= smoothstep(-1.05, -0.35, aPos.y);
  light *= 0.88 + 0.12 * sin(uTime * 1.3 + aSeed.x * 40.0);
  light *= 0.25 + 0.75 * arrEase;

  vColor = uColor;
  gl_PointSize = max(1.4, uSize * (0.88 + 0.65 * light) * persp * (0.75 + 0.5 * aSeed.y));
  vAlpha = clamp(light, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying float vAlpha;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.25, 0.5, d)) * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
`;

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

export type ParticleAgentState =
  | "listening"
  | "thinking"
  | "voice"
  | "research"
  | "review"
  | "analyse"
  | "streaming"
  | "error"
  | "asleep";

export interface ParticleAgentProps {
  className?: string;
  theme?: "light" | "dark";
  state?: ParticleAgentState;
}

export function ParticleAgent({ className = "", theme = "dark", state = "asleep" }: ParticleAgentProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const stateRef = useRef(state);
  stateRef.current = state;
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const slot = slotRef.current;
    const canvas = canvasRef.current;
    if (!slot || !canvas) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vert = compile(gl.VERTEX_SHADER, VERT);
    const frag = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vert || !frag || !prog) return;
    gl.attachShader(prog, vert);
    gl.attachShader(prog, frag);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const count = 16000;
    const bust = buildBust(count);
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) seed[i] = Math.random();

    const bindAttr = (name: string, data: Float32Array) => {
      const buf = gl.createBuffer();
      const loc = gl.getAttribLocation(prog, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    };
    bindAttr("aPos", bust.pos);
    bindAttr("aNor", bust.nor);
    bindAttr("aSeed", seed);

    const uCenter = gl.getUniformLocation(prog, "uCenter");
    const uScale = gl.getUniformLocation(prog, "uScale");
    const uSize = gl.getUniformLocation(prog, "uSize");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uBody = gl.getUniformLocation(prog, "uBody");
    const uHead = gl.getUniformLocation(prog, "uHead");
    const uColor = gl.getUniformLocation(prog, "uColor");
    const uListen = gl.getUniformLocation(prog, "uListen");
    const uThink = gl.getUniformLocation(prog, "uThink");
    const uGrid = gl.getUniformLocation(prog, "uGrid");
    const uRows = gl.getUniformLocation(prog, "uRows");
    const uBars = gl.getUniformLocation(prog, "uBars");
    const uVoice = gl.getUniformLocation(prog, "uVoice");
    const uGlitch = gl.getUniformLocation(prog, "uGlitch");
    const uSleep = gl.getUniformLocation(prog, "uSleep");
    const uShed = gl.getUniformLocation(prog, "uShed");
    const uAssemble = gl.getUniformLocation(prog, "uAssemble");

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(window.innerWidth * dpr));
      const h = Math.max(1, Math.round(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform1f(uSize, Math.max(1.2, dpr * 1.45));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);

    let time = 0;
    let assembleTime = 0;
    let inView = false;
    let last = performance.now();
    let raf = 0;

    // Only run particle fly-in when scrolled into view
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!inView) {
          inView = true;
          assembleTime = 0;
        }
      } else {
        inView = false;
        assembleTime = 0;
      }
    }, { threshold: 0.25 });
    io.observe(slot);

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      time += dt;
      if (inView) {
        assembleTime = Math.min(1, assembleTime + dt / 1.9);
      }

      if (!inView) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (!reduced) raf = requestAnimationFrame(tick);
        return;
      }

      const st = stateRef.current;
      const isDark =
        document.documentElement.getAttribute("data-theme") === "dark" || themeRef.current === "dark";
      if (isDark) gl.uniform3f(uColor, 0.96, 0.96, 0.98);
      else gl.uniform3f(uColor, 0.08, 0.08, 0.1);

      gl.uniform1f(uListen, st === "listening" ? 1 : 0);
      gl.uniform1f(uThink, st === "thinking" ? 1 : 0);
      gl.uniform1f(uGrid, st === "research" ? 1 : 0);
      gl.uniform1f(uRows, st === "review" ? 1 : 0);
      gl.uniform1f(uBars, st === "analyse" ? 1 : 0);
      gl.uniform1f(uVoice, st === "voice" ? 1 : 0);
      gl.uniform1f(uGlitch, st === "error" ? 1 : 0);
      gl.uniform1f(uSleep, st === "asleep" ? 1 : 0);
      gl.uniform1f(uShed, st === "streaming" ? 1 : 0);
      gl.uniform1f(uAssemble, reduced ? 1 : assembleTime);

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const rect = slot.getBoundingClientRect();
      const cx = ((rect.left + rect.width / 2) / vw) * 2 - 1;
      const cy = 1 - ((rect.top + rect.height / 2) / vh) * 2;
      const unitPx = rect.height * 0.48;
      gl.uniform2f(uCenter, cx, cy);
      gl.uniform2f(uScale, (unitPx * 2) / vw, (unitPx * 2) / vh);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, time);
      const speedMult = st === "thinking" ? 1.5 : st === "voice" ? 1.25 : 1.0;
      const idleYaw = Math.sin(time * 0.7 * speedMult) * (st === "thinking" ? 0.28 : 0.18);
      const idlePitch =
        st === "listening"
          ? 0.14 + Math.sin(time * 0.6) * 0.04
          : st === "asleep"
            ? 0.3
            : Math.sin(time * 0.45 * speedMult) * 0.08;
      gl.uniform2f(uHead, idleYaw, idlePitch);
      gl.uniform2f(uBody, Math.sin(time * 0.5) * 0.08, Math.sin(time * 0.35) * 0.04);
      gl.drawArrays(gl.POINTS, 0, count);

      if (!reduced) raf = requestAnimationFrame(tick);
    };

    tick(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [reduced]);

  return (
    <div ref={slotRef} className={className} style={{ width: "100%", height: "100%", pointerEvents: "none" }}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />
    </div>
  );
}

export default ParticleAgent;
