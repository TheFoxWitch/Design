"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, cubicBezier, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ease } from "@/lib/motion-tokens";

export type RingImage = {
  src: string;
  alt?: string;
  href?: string;
  onClick?: () => void;
};

export type RingGalleryProps = {
  images?: RingImage[];
  slots?: number;
  radius?: number;
  perspective?: number;
  cardWidth?: number;
  cardHeight?: number;
  cornerRadius?: number;
  autoSpin?: boolean;
  speed?: number;
  direction?: "left" | "right";
  draggable?: boolean;
  dragSensitivity?: number;
  glide?: number;
  wheelControl?: boolean;
  scrollControl?: boolean;
  tilt?: number;
  tiltRange?: number;
  sway?: number;
  entrance?: "rise" | "bloom" | "deal" | "none";
  entranceDuration?: number;
  entranceStagger?: number;
  hoverLift?: number;
  popup?: boolean;
  backdropColor?: string;
  backdropBlur?: number;
  onItemClick?: (image: RingImage, index: number) => void;
  height?: number;
  label?: string;
  className?: string;
  cardClassName?: string;
};

const DEFAULT_IMAGES: RingImage[] = Array.from({ length: 12 }, (_, i) => ({
  src: `https://useplanes.com/images/${i + 1}.webp`,
  alt: `Gallery photo ${i + 1}`,
}));

const easeOut = cubicBezier(...ease.out);

const subscribeNoop = () => () => {};

export function RingGallery({
  images = DEFAULT_IMAGES,
  slots = 32,
  radius = 420,
  perspective = 1400,
  cardWidth = 150,
  cardHeight = 200,
  cornerRadius = 10,
  autoSpin = true,
  speed = 8,
  direction = "left",
  draggable = true,
  dragSensitivity = 0.22,
  glide = 0.95,
  wheelControl = true,
  scrollControl = false,
  tilt = -14,
  tiltRange = 6,
  sway = 3,
  entrance = "rise",
  entranceDuration = 1.1,
  entranceStagger = 0.025,
  hoverLift = 14,
  popup = true,
  backdropColor = "rgba(9,9,11,0.78)",
  backdropBlur = 14,
  onItemClick,
  height = 560,
  label = "Image gallery",
  className,
  cardClassName,
}: RingGalleryProps) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const motionRef = useRef({ angle: 0, vel: 0, tilt: 0, sway: 0, tiltT: 0, swayT: 0, dragging: false, moved: 0, lastX: 0, lastT: 0 });
  const [open, setOpen] = useState<number | null>(null);

  const count = images.length;
  const total = count ? Math.max(slots, count) : 0;
  const step = total ? 360 / total : 0;

  const config = useRef({ autoSpin, speed, direction, glide, tilt, tiltRange, sway, radius, step, total, entrance, entranceDuration, entranceStagger, reduced, cardHeight, paused: open !== null });
  useEffect(() => {
    config.current = { autoSpin, speed, direction, glide, tilt, tiltRange, sway, radius, step, total, entrance, entranceDuration, entranceStagger, reduced, cardHeight, paused: open !== null };
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    const fit = () => {
      const span = 2 * radius + cardWidth * 1.4;
      const s = Math.max(0.2, Math.min(1, root.clientWidth / span));
      root.style.height = `${Math.round(Math.max(Math.min(height, 300), height * Math.pow(s, 0.8)))}px`;
      stage.style.transform = `scale(${s})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, [radius, cardWidth, cardHeight, height]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !total) return;
    let raf = 0;
    let last = 0;
    let visible = false;
    let entranceStart = -1;
    let entranceDone = false;
    let placedRadius = config.current.radius;
    const m = motionRef.current;

    const place = (i: number, e: number) => {
      const el = cardRefs.current[i];
      if (!el) return;
      const c = config.current;
      const a = i * c.step;
      let t = `rotateY(${a}deg) translateZ(${c.radius}px) rotateY(90deg)`;
      let o = 1;
      if (e < 1) {
        if (c.entrance === "rise") {
          t += ` translateY(${(1 - e) * c.cardHeight * 0.35}px)`;
          o = e * e;
        } else if (c.entrance === "bloom") {
          t = `rotateY(${a}deg) translateZ(${c.radius * e}px) rotateY(90deg) scale(${0.2 + 0.8 * e})`;
          o = Math.min(1, e * 2);
        } else if (c.entrance === "deal") {
          t = `rotateY(${a * e}deg) translateZ(${c.radius}px) rotateY(90deg)`;
          o = Math.min(1, e * 4);
        }
      }
      el.style.transform = t;
      el.style.opacity = String(o);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const c = config.current;
      if (!m.dragging) {
        const auto = c.autoSpin && !c.reduced && !c.paused ? c.speed * (c.direction === "left" ? -1 : 1) : 0;
        m.angle += (auto + m.vel) * dt;
        m.vel *= Math.pow(c.glide, dt * 60);
        if (Math.abs(m.vel) < 0.01) m.vel = 0;
      }
      const k = 1 - Math.exp(-dt * 5);
      m.tilt += (m.tiltT - m.tilt) * k;
      m.sway += (m.swayT - m.sway) * k;
      if (ringRef.current) {
        ringRef.current.style.transform = `rotateZ(${m.sway}deg) rotateX(${c.tilt + m.tilt}deg) rotateY(${m.angle}deg)`;
      }
      if (!entranceDone) {
        if (entranceStart < 0) entranceStart = now;
        const elapsed = (now - entranceStart) / 1000;
        const instant = c.reduced || c.entrance === "none";
        let all = true;
        for (let i = 0; i < c.total; i++) {
          const p = instant ? 1 : Math.min(1, Math.max(0, (elapsed - i * c.entranceStagger) / c.entranceDuration));
          if (p < 1) all = false;
          place(i, easeOut(p));
        }
        entranceDone = all;
        placedRadius = c.radius;
      } else if (placedRadius !== c.radius) {
        placedRadius = c.radius;
        for (let i = 0; i < c.total; i++) place(i, 1);
      }
    };

    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    for (let i = 0; i < total; i++) place(i, config.current.reduced || config.current.entrance === "none" ? 1 : 0);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(root);
    return () => {
      io.disconnect();
      stop();
    };
  }, [total, entrance]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !wheelControl) return;
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      motionRef.current.vel -= d * dragSensitivity * 2;
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [wheelControl, dragSensitivity]);

  useEffect(() => {
    if (!scrollControl) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      motionRef.current.vel = Math.max(-240, Math.min(240, motionRef.current.vel + (y - lastY) * dragSensitivity * 3));
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [scrollControl, dragSensitivity]);

  // Window listeners from a drag in progress; removed on unmount.
  const dragCleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => dragCleanup.current?.(), []);

  const endDrag = () => {
    const m = motionRef.current;
    if (!m.dragging) return;
    m.dragging = false;
    if (performance.now() - m.lastT > 80) m.vel = 0;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const m = motionRef.current;
    m.moved = 0;
    if (!draggable || e.button !== 0) return;
    m.dragging = true;
    m.vel = 0;
    m.lastX = e.clientX;
    m.lastT = performance.now();
    dragCleanup.current?.();
    const done = () => {
      window.removeEventListener("pointerup", done);
      window.removeEventListener("pointercancel", done);
      dragCleanup.current = null;
      endDrag();
    };
    dragCleanup.current = done;
    window.addEventListener("pointerup", done);
    window.addEventListener("pointercancel", done);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const m = motionRef.current;
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect && e.pointerType === "mouse" && !reduced) {
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      m.tiltT = ny * tiltRange;
      m.swayT = -nx * sway;
    }
    if (m.dragging && e.buttons === 0) {
      endDrag();
      return;
    }
    if (!m.dragging) return;
    const dx = e.clientX - m.lastX;
    if (!dx) return;
    const now = performance.now();
    const dt = Math.max(1, now - m.lastT) / 1000;
    m.angle += dx * dragSensitivity;
    m.vel = m.vel * 0.6 + ((dx * dragSensitivity) / dt) * 0.4;
    const before = m.moved;
    m.moved += Math.abs(dx);
    if (before <= 6 && m.moved > 6) rootRef.current?.setPointerCapture(e.pointerId);
    m.lastX = e.clientX;
    m.lastT = now;
  };


  const onPointerLeave = () => {
    motionRef.current.tiltT = 0;
    motionRef.current.swayT = 0;
  };

  const activate = (index: number, e: React.MouseEvent) => {
    if (e.detail !== 0 && motionRef.current.moved > 6) {
      e.preventDefault();
      return;
    }
    const image = images[index];
    image.onClick?.();
    onItemClick?.(image, index);
    if (!image.href && popup) setOpen(index);
  };

  const cards = useMemo(() => Array.from({ length: total }, (_, i) => i), [total]);

  return (
    <>
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn(
        "relative w-full select-none overflow-x-clip [-webkit-tap-highlight-color:transparent]",
        draggable && "cursor-grab active:cursor-grabbing",
        className,
      )}
      style={{ height, perspective, touchAction: "pan-y" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={onPointerLeave}
    >
      <div ref={stageRef} className="absolute inset-0 [transform-style:preserve-3d]">
        <div ref={ringRef} className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
          {cards.map((i) => {
            const index = i % count;
            const image = images[index];
            const primary = i < count;
            const Tag = image.href ? "a" : "button";
            return (
              <div
                key={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="absolute [transform-style:preserve-3d]"
                style={{ width: cardWidth, height: cardHeight, left: -cardWidth / 2, top: -cardHeight / 2, opacity: 0 }}
              >
                <Tag
                  {...(image.href ? { href: image.href } : { type: "button" as const })}
                  tabIndex={primary ? 0 : -1}
                  aria-hidden={primary ? undefined : true}
                  aria-label={image.alt ?? `Image ${index + 1}`}
                  draggable={false}
                  onClick={(e: React.MouseEvent) => activate(index, e)}
                  className={cn(
                    "group block size-full overflow-hidden bg-zinc-100 ring-1 ring-black/5 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] [backface-visibility:visible] hover:[transform:translateY(var(--lift))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:bg-zinc-900 dark:ring-white/10 dark:focus-visible:ring-white/40",
                    cardClassName,
                  )}
                  style={{ borderRadius: cornerRadius, ["--lift" as string]: `${-hoverLift}px` }}
                >
                  <img src={image.src} alt="" draggable={false} className="pointer-events-none size-full object-cover" />
                </Tag>
              </div>
            );
          })}
        </div>
      </div>
    </div>
      {popup && (
        <RingViewer
          images={images}
          index={open}
          onIndex={setOpen}
          backdropColor={backdropColor}
          backdropBlur={backdropBlur}
          reduced={!!reduced}
        />
      )}
    </>
  );
}

function RingViewer({
  images,
  index,
  onIndex,
  backdropColor,
  backdropBlur,
  reduced,
}: {
  images: RingImage[];
  index: number | null;
  onIndex: (i: number | null) => void;
  backdropColor: string;
  backdropBlur: number;
  reduced: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnRef = useRef<Element | null>(null);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const isOpen = index !== null && !!images[index];
  const dialogRef = useRef<HTMLDivElement>(null);
  const n = images.length;

  const go = useCallback((d: number) => {
    if (index === null) return;
    onIndex((index + d + n) % n);
  }, [index, n, onIndex]);

  useEffect(() => {
    if (!isOpen) return;
    returnRef.current = document.activeElement;
    closeRef.current?.focus();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
      (returnRef.current as HTMLElement | null)?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndex(null);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab") {
        const dialog = dialogRef.current;
        const els = dialog?.querySelectorAll<HTMLElement>("button");
        if (!dialog || !els?.length) return;
        const first = els[0];
        const lastEl = els[els.length - 1];
        const active = document.activeElement;
        if (!dialog.contains(active) || (e.shiftKey && active === first) || (!e.shiftKey && active === lastEl)) {
          e.preventDefault();
          (e.shiftKey ? lastEl : first).focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, go, onIndex]);

  if (!mounted) return null;
  const image = index !== null ? images[index] : null;
  const shutter = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { clipPath: "inset(50% 0% 50% 0%)", scale: 1.06 },
        animate: { clipPath: "inset(0% 0% 0% 0%)", scale: 1 },
        exit: { clipPath: "inset(50% 0% 50% 0%)", scale: 1.02, transition: { duration: 0.28, ease: ease.out } },
      };
  const button =
    "grid size-9 place-items-center pointer-coarse:size-11 rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

  return createPortal(
    <AnimatePresence>
      {image && index !== null && (
        <motion.div
          key="viewer"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={image.alt ?? "Image viewer"}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.22, ease: ease.out } }}
          transition={{ duration: 0.3, ease: ease.out }}
          style={{ backgroundColor: backdropColor, backdropFilter: `blur(${backdropBlur}px)`, WebkitBackdropFilter: `blur(${backdropBlur}px)` }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onIndex(null);
          }}
        >
          <AnimatePresence mode="popLayout" initial={true}>
            <motion.img
              key={index}
              src={image.src}
              alt={image.alt ?? ""}
              draggable={false}
              className="max-h-[72dvh] cursor-grab touch-pan-y active:cursor-grabbing sm:max-h-[78dvh] max-w-[min(90vw,1100px)] rounded-xl object-contain shadow-[0_24px_80px_-24px_rgba(0,0,0,0.45)]"
              {...shutter}
              drag={n > 1 ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 50 || Math.abs(info.velocity.x) > 500) go(info.offset.x < 0 ? 1 : -1);
              }}
              transition={{ duration: 0.62, ease: ease.out }}
            />
          </AnimatePresence>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {n > 1 && (
              <button type="button" aria-label="Previous image" className={button} onClick={() => go(-1)}>
                <ChevronLeft className="size-4" strokeWidth={2.25} />
              </button>
            )}
            <span className="min-w-14 text-center text-[12px] tabular-nums text-white/70">
              {index + 1} / {n}
            </span>
            {n > 1 && (
              <button type="button" aria-label="Next image" className={button} onClick={() => go(1)}>
                <ChevronRight className="size-4" strokeWidth={2.25} />
              </button>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close viewer"
            className={cn(button, "absolute right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] sm:right-6 sm:top-6")}
            onClick={() => onIndex(null)}
          >
            <X className="size-4" strokeWidth={2.25} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

RingGallery.displayName = "RingGallery";
