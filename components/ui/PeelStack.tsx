"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type PeelImage = {
  src: string;
  alt?: string;
};

export type PeelStackProps = {
  images?: PeelImage[];
  width?: number;
  height?: number;
  curl?: number;
  cornerRadius?: number;
  hint?: boolean;
  onChange?: (index: number) => void;
  label?: string;
  className?: string;
};

const DEFAULT_IMAGES: PeelImage[] = [7, 8, 1, 5, 2, 6].map((n) => ({
  src: `https://useplanes.com/images/${n}.webp`,
  alt: `Photo ${n}`,
}));

const VERT = `
attribute vec2 aUv;
uniform vec2 uSize;
uniform vec2 uCanvas;
uniform vec2 uL;
uniform vec2 uD;
uniform float uR;
uniform float uActive;
uniform float uDepth;
varying vec2 vUv;
varying vec2 vPos;
varying float vTheta;
void main() {
  vec2 p = (aUv - 0.5) * uSize;
  vUv = aUv;
  vPos = p;
  float s = dot(p - uL, uD);
  float th = 0.0;
  float z = 0.0;
  float along = s;
  if (uActive > 0.5 && s > 0.0) {
    if (s < 3.14159265 * uR) {
      th = s / uR;
      along = uR * sin(th);
      z = uR * (1.0 - cos(th));
    } else {
      th = 3.14159265;
      along = -(s - 3.14159265 * uR);
      z = 2.0 * uR;
    }
  }
  vec2 q = p + uD * (along - s);
  vTheta = th;
  gl_Position = vec4(q.x * 2.0 / uCanvas.x, -q.y * 2.0 / uCanvas.y, uDepth - z / (2.0 * uR + 1.0) * 0.5, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uRadius;
uniform vec2 uL;
uniform vec2 uD;
uniform float uR;
uniform float uLift;
uniform float uBase;
varying vec2 vUv;
varying vec2 vPos;
varying float vTheta;
void main() {
  vec2 e = abs(vPos) - (uSize * 0.5 - uRadius);
  if (length(max(e, 0.0)) > uRadius) discard;
  vec3 c = texture2D(uTex, vUv).rgb;
  if (uBase > 0.5) {
    float s = dot(vPos - uL, uD);
    float sh = s > 0.0 ? exp(-s / (uR * 1.6)) * 0.42 : 0.0;
    c *= 1.0 - sh * uLift;
    c *= 0.92 + 0.08 * uLift;
  } else if (vTheta > 1.5708) {
    vec3 paper = mix(vec3(0.965, 0.96, 0.95), c, 0.14);
    float shade = 0.74 + 0.26 * -cos(vTheta);
    c = paper * shade;
  } else {
    float bend = 1.0 - cos(vTheta);
    c *= 1.0 - 0.38 * bend;
    c += 0.14 * pow(sin(vTheta * 2.0), 12.0);
  }
  gl_FragColor = vec4(c, 1.0);
}
`;

type Vec = { x: number; y: number };

export function PeelStack({
  images = DEFAULT_IMAGES,
  width = 360,
  height = 460,
  curl = 42,
  cornerRadius = 14,
  hint = true,
  onChange,
  label = "Photo stack",
  className,
}: PeelStackProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [size, setSize] = useState({ w: width, h: height });
  const api = useRef<{ next: () => void; prev: () => void } | null>(null);
  const onChangeRef = useRef(onChange);
  const indexRef = useRef(0);
  const imagesRef = useRef(images);
  useEffect(() => {
    onChangeRef.current = onChange;
    indexRef.current = index;
    imagesRef.current = images;
  });

  const n = images.length;
  const srcKey = images.map((im) => im.src).join("\n");

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => {
      const s = Math.min(1, wrap.clientWidth / (width * 1.7));
      setSize((p) => {
        const w = Math.round(width * s);
        const h = Math.round(height * s);
        return p.w === w && p.h === h ? p : { w, h };
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !n) return;
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) {
      setFailed(true);
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = size.w;
    const H = size.h;
    const CW = Math.round(W * 1.7);
    const CH = Math.round(H * 1.3);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CW * dpr;
    canvas.height = CH * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const shader = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(prog);

    const SX = 48;
    const SY = 60;
    const uvs: number[] = [];
    for (let y = 0; y <= SY; y++) for (let x = 0; x <= SX; x++) uvs.push(x / SX, y / SY);
    const idx: number[] = [];
    for (let y = 0; y < SY; y++)
      for (let x = 0; x < SX; x++) {
        const a = y * (SX + 1) + x;
        idx.push(a, a + 1, a + SX + 1, a + 1, a + SX + 2, a + SX + 1);
      }
    const vbo = gl.createBuffer();
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aUv");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const U = {
      size: u("uSize"), canvas: u("uCanvas"), L: u("uL"), D: u("uD"), R: u("uR"), active: u("uActive"),
      depth: u("uDepth"), radius: u("uRadius"), lift: u("uLift"), base: u("uBase"), tex: u("uTex"),
    };
    gl.uniform2f(U.size, W, H);
    gl.uniform2f(U.canvas, CW, CH);
    gl.uniform1f(U.radius, Math.min(cornerRadius, W / 4));
    gl.uniform1i(U.tex, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const blank = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([228, 228, 231, 255]));
    const textures: (WebGLTexture | null)[] = imagesRef.current.map(() => null);
    let alive = true;
    const tw = Math.min(1600, Math.round(W * dpr));
    const th = Math.min(2000, Math.round(H * dpr));
    const list = imagesRef.current;
    list.forEach((im, i) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => {
        if (!alive) return;
        const c2 = document.createElement("canvas");
        c2.width = tw;
        c2.height = th;
        const ctx = c2.getContext("2d")!;
        const s = Math.max(tw / el.naturalWidth, th / el.naturalHeight);
        const dw = el.naturalWidth * s;
        const dh = el.naturalHeight * s;
        ctx.drawImage(el, (tw - dw) / 2, (th - dh) / 2, dw, dh);
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
        } catch {
          gl.deleteTexture(t);
          setFailed(true);
          return;
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        textures[i] = t;
        wake();
      };
      el.onerror = () => {
        if (alive) setFailed(true);
      };
      el.src = im.src;
    });

    let cur = indexRef.current % Math.max(1, n);
    const A: Vec = { x: W / 2, y: H / 2 };
    const P: Vec = { ...A };
    const T: Vec = { ...A };
    const V: Vec = { x: 0, y: 0 };
    let mode: "idle" | "drag" | "settle" | "turn" = "idle";
    const G: Vec = { ...A };
    let lastMove = { x: 0, y: 0, t: 0, vx: 0, vy: 0 };
    let raf = 0;
    let last = 0;
    const away = 2.6 * Math.max(W, H);

    const draw = () => {
      const dx = A.x - P.x;
      const dy = A.y - P.y;
      const D = Math.hypot(dx, dy);
      const active = D > 0.5;
      const R = Math.max(1, Math.min(curl * (W / width), D * 0.5));
      const d = active ? { x: dx / D, y: dy / D } : { x: 1, y: 0 };
      const sA = (D + Math.PI * R) / 2;
      gl.uniform2f(U.L, A.x - d.x * sA, A.y - d.y * sA);
      gl.uniform2f(U.D, d.x, d.y);
      gl.uniform1f(U.R, R);
      gl.uniform1f(U.lift, Math.min(1, D / (W * 0.25)));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (n > 1) {
        gl.bindTexture(gl.TEXTURE_2D, textures[(cur + 1) % n] ?? blank);
        gl.uniform1f(U.base, 1);
        gl.uniform1f(U.active, 0);
        gl.uniform1f(U.depth, 0.6);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.bindTexture(gl.TEXTURE_2D, textures[cur] ?? blank);
      gl.uniform1f(U.base, 0);
      gl.uniform1f(U.active, active ? 1 : 0);
      gl.uniform1f(U.depth, 0);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    };

    const setIndexBoth = (i: number) => {
      cur = ((i % n) + n) % n;
      setIndex(cur);
      onChangeRef.current?.(cur);
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0.016;
      last = now;
      if (mode === "drag") {
        const f = 1 - Math.exp(-dt * 30);
        P.x += (G.x - P.x) * f;
        P.y += (G.y - P.y) * f;
      } else {
        const k = mode === "turn" ? 90 : 210;
        const c = mode === "turn" ? 14 : 24;
        V.x += ((T.x - P.x) * k - V.x * c) * dt;
        V.y += ((T.y - P.y) * k - V.y * c) * dt;
        P.x += V.x * dt;
        P.y += V.y * dt;
        if (mode === "turn" && Math.hypot(P.x - A.x, P.y - A.y) > away * 0.88) {
          setIndexBoth(cur + 1);
          P.x = A.x;
          P.y = A.y;
          V.x = V.y = 0;
          T.x = A.x;
          T.y = A.y;
          mode = "idle";
        }
        const still = Math.hypot(T.x - P.x, T.y - P.y) < 0.3 && Math.hypot(V.x, V.y) < 1;
        if (still && mode !== "turn") {
          P.x = T.x;
          P.y = T.y;
          V.x = V.y = 0;
          if (T.x === A.x && T.y === A.y) mode = "idle";
          draw();
          last = 0;
          return;
        }
      }
      draw();
      raf = requestAnimationFrame(frame);
    };

    function wake() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    const toPage = (e: PointerEvent): Vec => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
    };

    const corner = (p: Vec) => {
      A.x = W / 2;
      A.y = p.y < 0 ? -H / 2 : H / 2;
    };

    const onPage = (p: Vec) => Math.abs(p.x) <= W / 2 && Math.abs(p.y) <= H / 2;
    const nearCorner = (p: Vec) =>
      p.x > W / 2 - W * 0.28 && p.x < W / 2 + 24 && Math.abs(p.y) > H / 2 - H * 0.24 && Math.abs(p.y) < H / 2 + 24;
    const lifted = () => Math.hypot(A.x - P.x, A.y - P.y) > 0.5;
    const aimDrag = (p: Vec) => {
      let gx = p.x - A.x;
      let gy = p.y - A.y;
      const cl = Math.hypot(A.x, A.y);
      if (cl > 1) {
        const ix = -A.x / cl;
        const iy = -A.y / cl;
        const inward = gx * ix + gy * iy;
        if (inward < 0) {
          gx -= ix * inward;
          gy -= iy * inward;
        }
      }
      G.x = A.x + gx;
      G.y = A.y + gy;
    };

    const turn = (dir: 1 | -1) => {
      if (n < 2 || mode === "drag") return;
      if (reduced) {
        setIndexBoth(cur + dir);
        draw();
        return;
      }
      if (dir === 1) {
        if (mode === "idle") {
          A.x = W / 2;
          A.y = H / 2;
          P.x = A.x - 1;
          P.y = A.y - 1;
        }
        mode = "turn";
        T.x = A.x - away;
        T.y = A.y - H * 0.35;
      } else {
        setIndexBoth(cur - 1);
        A.x = W / 2;
        A.y = H / 2;
        P.x = A.x - away * 0.85;
        P.y = A.y - H * 0.3;
        V.x = V.y = 0;
        T.x = A.x;
        T.y = A.y;
        mode = "settle";
      }
      wake();
    };
    api.current = { next: () => turn(1), prev: () => turn(-1) };

    const onDown = (e: PointerEvent) => {
      if (n < 2 || e.button !== 0 || mode === "turn") return;
      const p = toPage(e);
      if (!onPage(p) && !(lifted() && nearCorner(p))) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      hinting = false;
      if (!lifted()) {
        if (nearCorner(p)) corner(p);
        else {
          A.x = p.x;
          A.y = p.y;
          P.x = p.x;
          P.y = p.y;
        }
      }
      V.x = V.y = 0;
      mode = "drag";
      canvas.style.cursor = "grabbing";
      aimDrag(p);
      lastMove = { x: p.x, y: p.y, t: performance.now(), vx: 0, vy: 0 };
      wake();
    };
    const onMove = (e: PointerEvent) => {
      const p = toPage(e);
      if (e.pointerType === "mouse") hinting = false;
      if (mode === "drag") {
        if (e.buttons === 0) {
          onUp();
          return;
        }
        aimDrag(p);
        const now = performance.now();
        const dt = Math.max(1, now - lastMove.t) / 1000;
        lastMove = {
          x: p.x,
          y: p.y,
          t: now,
          vx: lastMove.vx * 0.5 + ((p.x - lastMove.x) / dt) * 0.5,
          vy: lastMove.vy * 0.5 + ((p.y - lastMove.y) / dt) * 0.5,
        };
        return;
      }
      if (e.pointerType === "mouse") canvas.style.cursor = n > 1 && (onPage(p) || (lifted() && nearCorner(p))) ? "grab" : "";
      if (e.pointerType !== "mouse" || n < 2 || reduced || (mode !== "idle" && mode !== "settle")) return;
      const sameSide = (p.y < 0) === (A.y < 0) && A.x === W / 2;
      if (nearCorner(p) && (sameSide || !lifted())) {
        if (!lifted()) corner(p);
        T.x = A.x - W * 0.07;
        T.y = A.y - Math.sign(A.y) * H * 0.045;
      } else {
        T.x = A.x;
        T.y = A.y;
      }
      mode = "settle";
      wake();
    };
    const onUp = () => {
      if (mode !== "drag") return;
      canvas.style.cursor = "";
      P.x = G.x;
      P.y = G.y;
      if (performance.now() - lastMove.t > 80) lastMove.vx = lastMove.vy = 0;
      V.x = lastMove.vx;
      V.y = lastMove.vy;
      const dx = P.x - A.x;
      const dy = P.y - A.y;
      const D = Math.hypot(dx, dy);
      const ux = D > 0 ? dx / D : -1;
      const uy = D > 0 ? dy / D : 0;
      const fling = V.x * ux + V.y * uy;
      const far = D > Math.min(W, H) * 0.42 || (D > 12 && fling > 700);
      if (far) {
        mode = "turn";
        T.x = A.x + ux * away;
        T.y = A.y + uy * away;
      } else {
        mode = "settle";
        T.x = A.x;
        T.y = A.y;
      }
      wake();
    };
    const onLeave = (e: PointerEvent) => {
      if (mode === "settle" && e.pointerType === "mouse") {
        T.x = A.x;
        T.y = A.y;
        wake();
      }
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("lostpointercapture", onUp);
    window.addEventListener("blur", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    let hinting = false;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || !hint || reduced || n < 2) return;
      io.disconnect();
      hintTimer = setTimeout(() => {
        if (mode !== "idle") return;
        A.x = W / 2;
        A.y = H / 2;
        mode = "settle";
        hinting = true;
        T.x = A.x - W * 0.16;
        T.y = A.y - H * 0.1;
        wake();
        hintTimer = setTimeout(() => {
          if (!hinting || mode !== "settle") return;
          hinting = false;
          T.x = A.x;
          T.y = A.y;
          wake();
        }, 650);
      }, 900);
    });
    io.observe(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    draw();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(hintTimer);
      io.disconnect();
      api.current = null;
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("lostpointercapture", onUp);
      window.removeEventListener("blur", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      textures.forEach((t) => t && gl.deleteTexture(t));
      gl.deleteTexture(blank);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
    };
  }, [srcKey, n, size.w, size.h, curl, cornerRadius, hint, width]);

  const current = n ? images[index % n] : undefined;

  return (
    <div
      ref={wrapRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          if (failed) {
            const v = (index + 1) % n;
            setIndex(v);
            onChange?.(v);
          }
          else api.current?.next();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (failed) {
            const v = (index - 1 + n) % n;
            setIndex(v);
            onChange?.(v);
          }
          else api.current?.prev();
        }
      }}
      className={cn(
        "relative flex w-full select-none items-center justify-center rounded-2xl [-webkit-tap-highlight-color:transparent] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20",
        className,
      )}
      style={{ height: Math.round(size.h * 1.3) }}
    >
      <div aria-hidden className="pointer-events-none absolute" style={{ width: size.w, height: size.h }}>
        <div
          className="absolute inset-0 translate-x-[3px] translate-y-[6px] rotate-[2.2deg] bg-zinc-200 shadow-[0_28px_70px_-48px_rgba(15,23,42,0.55)] dark:bg-zinc-800"
          style={{ borderRadius: cornerRadius }}
        />
        <div
          className="absolute inset-0 -translate-x-[2px] translate-y-[3px] -rotate-[1.4deg] bg-zinc-100 dark:bg-zinc-700"
          style={{ borderRadius: cornerRadius }}
        />
      </div>
      {failed ? (
        current && (
          <img
            src={current.src}
            alt={current.alt ?? ""}
            className="relative object-cover"
            style={{ width: size.w, height: size.h, borderRadius: cornerRadius }}
          />
        )
      ) : (
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={current?.alt ?? "Photo"}
          className="relative touch-pan-y [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent),linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)]"
          style={{ width: Math.round(size.w * 1.7), height: Math.round(size.h * 1.3) }}
        />
      )}
      <span className="sr-only" aria-live="polite">
        {n ? `Photo ${(index % n) + 1} of ${n}` : ""}
      </span>
    </div>
  );
}

PeelStack.displayName = "PeelStack";
