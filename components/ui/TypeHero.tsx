"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react";
import { ArrowRight, Pause, Play } from "lucide-react";

import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/_hooks";
import { ease, spring } from "@/lib/motion-tokens";

export type TypeHeroProps = {
  brand?: string;
  meta?: string;
  word?: string;
  title?: string;
  subtitle?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  images?: string[];
  speed?: number;
  className?: string;
};

const IMG = "https://useplanes.com";

const DEFAULT_IMAGES = [
  `${IMG}/cars/car-5.webp`,
  `${IMG}/HoverReveal/novagrid.webp`,
  `${IMG}/cars/car-4.webp`,
  `${IMG}/cars/car-1.webp`,
  `${IMG}/HoverReveal/ather.webp`,
  `${IMG}/cars/car-2.webp`,
  `${IMG}/cars/car-7.webp`,
  `${IMG}/HoverReveal/phantom.webp`,
];

export function TypeHero({
  brand = "fieldnote",
  meta = "Selected work, 2024 to 2026",
  word = "Renders",
  title = "A small CGI studio for product launches",
  subtitle = "Stills, motion and launch films, lit and framed for the screen they end up on.",
  primaryLabel = "See the work",
  primaryHref,
  secondaryLabel = "Start a project",
  secondaryHref,
  images = DEFAULT_IMAGES,
  speed = 2.2,
  className,
}: TypeHeroProps) {
  const reduced = !!useReducedMotion();
  // Markup reads the media query: false on the server and during hydration, so the tree matches.
  // Initial values never branch either; reduced motion only zeroes the transitions.
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [paused, setPaused] = React.useState(false);
  const ref = React.useRef<HTMLElement>(null);
  const sizer = React.useRef<HTMLDivElement>(null);
  const inView = React.useRef(true);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => (inView.current = e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const boost = useSpring(useTransform(scrollVelocity, (v) => Math.min(Math.abs(v) / 120, 14)), { stiffness: 120, damping: 30 });

  return (
    <section
      ref={ref}
      className={cn(
        "relative isolate flex min-h-svh w-full flex-col items-center justify-center overflow-hidden bg-zinc-50 px-4 py-24 dark:bg-zinc-950",
        className,
      )}
    >
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.45, ease: ease.out, delay: 0.45 }}
        className="absolute inset-x-0 top-0 mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-5 py-6 text-[13px] sm:px-8"
      >
        <span className="font-semibold tracking-[-0.02em] text-zinc-900 dark:text-white">{brand}</span>
        <span className="text-zinc-500 dark:text-zinc-400">{meta}</span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.97, filter: "blur(10px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={reduced ? { duration: 0 } : { duration: 0.9, ease: ease.smooth }}
        className="relative w-full max-w-[1400px]"
      >
        <h1 className="sr-only">
          {word}. {title}
        </h1>
        <div
          ref={sizer}
          aria-hidden
          className="invisible select-none text-center text-[clamp(5rem,23vw,23rem)] font-bold leading-[0.86] tracking-[-0.06em]"
        >
          <span className="block pb-[0.08em] pt-[0.02em]">{word}</span>
        </div>
        <WordCanvas
          sizer={sizer}
          word={word}
          images={images}
          speed={speed}
          still={reduced || paused || speed === 0}
          inView={inView}
          boost={boost}
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={reduced ? { duration: 0 } : { duration: 0.55, ease: ease.out, delay: 0.35 }}
        className="mt-8 flex w-full max-w-sm flex-col items-center text-center sm:mt-10 sm:max-w-2xl"
      >
        <p className="text-balance text-[clamp(1.25rem,2.4vw,1.75rem)] font-semibold leading-tight tracking-[-0.03em] text-zinc-900 dark:text-white">
          {title}
        </p>
        {subtitle ? (
          <p className="mt-3 max-w-[44ch] text-pretty text-[15px] leading-6 text-zinc-500 sm:text-[17px] sm:leading-7 dark:text-zinc-400">
            {subtitle}
          </p>
        ) : null}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <HeroAction href={primaryHref} primary reduced={reduced}>
            {primaryLabel}
            <ArrowRight className="size-4" strokeWidth={1.75} />
          </HeroAction>
          {secondaryLabel ? (
            <HeroAction href={secondaryHref} reduced={reduced}>
              {secondaryLabel}
            </HeroAction>
          ) : null}
        </div>
      </motion.div>

      {still ? null : (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play background" : "Pause background"}
          className="absolute bottom-5 right-5 inline-flex size-8 items-center justify-center rounded-full text-zinc-500 pointer-coarse:size-11 transition-colors duration-150 hover:bg-zinc-900/5 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100 dark:focus-visible:ring-white/20"
        >
          {paused ? <Play className="size-3.5" strokeWidth={2} /> : <Pause className="size-3.5" strokeWidth={2} />}
        </button>
      )}
    </section>
  );
}

const FADE = 0.22;
const MAX_DPR = 2;

function WordCanvas({
  sizer,
  word,
  images,
  speed,
  still,
  inView,
  boost,
}: {
  sizer: React.RefObject<HTMLDivElement | null>;
  word: string;
  images: string[];
  speed: number;
  still: boolean;
  inView: React.RefObject<boolean>;
  boost: MotionValue<number>;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const stillRef = React.useRef(still);
  const wake = React.useRef<() => void>(() => {});
  const imagesRef = React.useRef(images);
  React.useEffect(() => {
    imagesRef.current = images;
  });
  const imageKey = images.join("|");

  React.useEffect(() => {
    stillRef.current = still;
    wake.current();
  }, [still]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const box = sizer.current;
    const ctx = canvas?.getContext("2d");
    const images = imagesRef.current;
    if (!canvas || !box || !ctx || images.length === 0) return;
    let alive = true;
    let raf = 0;
    let last = performance.now();
    let offset = 0;
    let tiles: HTMLCanvasElement[] = [];
    let step = 1;
    let font = "";
    let spacing = 0;
    let baseline = 0;
    let boxW = 1;

    const loaded = images.map((src) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      return img;
    });

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      boxW = Math.max(box.clientWidth, 1);
      const w = Math.max(1, Math.round(boxW * dpr));
      const h = Math.max(1, Math.round(box.clientHeight * dpr));
      canvas.width = w;
      canvas.height = h;
      const cs = getComputedStyle(box);
      let size = parseFloat(cs.fontSize) * dpr;
      const track = (parseFloat(cs.letterSpacing) || 0) / parseFloat(cs.fontSize);
      const setFont = () => {
        font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
        spacing = track * size;
        ctx.font = font;
        if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing}px`;
      };
      setFont();
      const fit = w - 16 * dpr;
      const wide = ctx.measureText(word).width;
      if (wide > fit) {
        size *= fit / wide;
        setFont();
      }
      const m = ctx.measureText(word);
      baseline = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      const tileW = Math.round(Math.min(Math.max(window.innerWidth * 0.32, 220), 520) * dpr);
      const fade = Math.round(tileW * FADE);
      step = tileW - fade;
      tiles = loaded.map((img) => {
        const t = document.createElement("canvas");
        t.width = tileW;
        t.height = h;
        const c = t.getContext("2d");
        if (!c || !img.complete || !img.naturalWidth) return t;
        const scale = Math.max(tileW / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        c.drawImage(img, (tileW - dw) / 2, (h - dh) / 2, dw, dh);
        c.globalCompositeOperation = "destination-out";
        const g = c.createLinearGradient(0, 0, fade, 0);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, fade, h);
        return t;
      });
    };

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      const loop = step * tiles.length;
      const shift = ((offset % loop) + loop) % loop;
      const first = Math.floor(shift / step) - 1;
      for (let k = first; k * step - shift < w; k++) {
        const tile = tiles[((k % tiles.length) + tiles.length) % tiles.length];
        ctx.drawImage(tile, Math.round(k * step - shift), 0);
      }
      ctx.globalCompositeOperation = "destination-in";
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#000";
      ctx.fillText(word, w / 2 + spacing / 2, baseline);
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(now - last, 64) / 1000;
      last = now;
      const moving = !stillRef.current;
      if (moving) offset += dt * (speed + boost.get()) * 60 * (canvas.width / boxW);
      draw();
      if (alive && inView.current && !document.hidden && moving) raf = requestAnimationFrame(tick);
    };

    wake.current = () => {
      if (!raf && alive) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const rebuild = () => {
      if (!alive) return;
      build();
      draw();
      wake.current();
    };

    let pending = loaded.length;
    loaded.forEach((img) => {
      const done = () => {
        pending -= 1;
        if (pending <= 0) rebuild();
      };
      if (img.complete) done();
      else {
        img.onload = done;
        img.onerror = done;
      }
    });
    document.fonts?.ready.then(rebuild);

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(rebuild);
    });
    ro.observe(box);
    const onVis = () => !document.hidden && wake.current();
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && wake.current());
    io.observe(canvas);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      loaded.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
    };
  }, [sizer, word, imageKey, speed, inView, boost]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full dark:[filter:brightness(1.3)_contrast(0.82)]" />;
}

function HeroAction({
  href,
  primary,
  reduced,
  children,
}: {
  href?: string;
  primary?: boolean;
  reduced: boolean;
  children: React.ReactNode;
}) {
  const cls = cn(
    "inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-[14px] font-medium transition-[filter,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20",
    primary
      ? "bg-[linear-gradient(to_bottom,#3f3f46,#18181b_55%,#09090b)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(0,0,0,0.5),0_0_0_1px_#09090b,0_1px_2px_rgba(0,0,0,0.25),0_10px_24px_-8px_rgba(0,0,0,0.55)] hover:brightness-125 dark:bg-[linear-gradient(to_bottom,#ffffff,#e4e4e7)] dark:text-zinc-900 dark:shadow-[inset_0_1px_0_rgba(255,255,255,1),inset_0_-1px_0_rgba(0,0,0,0.12),0_0_0_1px_rgba(255,255,255,0.6),0_10px_28px_-8px_rgba(0,0,0,0.8)] dark:hover:brightness-95"
      : "text-zinc-700 ring-1 ring-black/10 hover:bg-zinc-900/5 dark:text-zinc-300 dark:ring-white/12 dark:hover:bg-white/5",
  );
  const tap = reduced ? undefined : { scale: 0.96 };
  if (href) {
    return (
      <motion.a href={href} whileTap={tap} transition={spring.press} className={cls}>
        {children}
      </motion.a>
    );
  }
  return (
    <motion.button type="button" whileTap={tap} transition={spring.press} className={cls}>
      {children}
    </motion.button>
  );
}

TypeHero.displayName = "TypeHero";
