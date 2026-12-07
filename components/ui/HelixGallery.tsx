"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, cubicBezier, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ease } from "@/lib/motion-tokens";

export type HelixImage = {
  src: string;
  alt?: string;
  href?: string;
  onClick?: () => void;
};

export type HelixGalleryProps = {
  images?: HelixImage[];
  slots?: number;
  radius?: number;
  perCard?: number;
  pitch?: number;
  perspective?: number;
  cardWidth?: number;
  cardHeight?: number;
  cornerRadius?: number;
  autoDrift?: boolean;
  speed?: number;
  direction?: "up" | "down";
  draggable?: boolean;
  dragSensitivity?: number;
  glide?: number;
  wheelControl?: boolean;
  scrollControl?: boolean;
  tilt?: number;
  tiltRange?: number;
  depthFade?: number;
  entranceDuration?: number;
  popup?: boolean;
  backdropColor?: string;
  backdropBlur?: number;
  onItemClick?: (image: HelixImage, index: number) => void;
  height?: number;
  label?: string;
  className?: string;
  cardClassName?: string;
  fogClassName?: string;
};

const DEFAULT_IMAGES: HelixImage[] = Array.from({ length: 12 }, (_, i) => ({
  src: `https://useplanes.com/images/${i + 1}.webp`,
  alt: `Gallery photo ${i + 1}`,
}));

const easeOut = cubicBezier(...ease.out);

const subscribeNoop = () => () => {};

export function HelixGallery({
  images = DEFAULT_IMAGES,
  slots = 46,
  radius = 340,
  perCard = 36,
  pitch = 24,
  perspective = 1700,
  cardWidth = 170,
  cardHeight = 116,
  cornerRadius = 8,
  autoDrift = true,
  speed = 0.6,
  direction = "up",
  draggable = true,
  dragSensitivity = 0.012,
  glide = 0.94,
  wheelControl = true,
  scrollControl = false,
  tilt = -12,
  tiltRange = 6,
  depthFade = 0.9,
  entranceDuration = 1.6,
  popup = true,
  backdropColor = "rgba(9,9,11,0.78)",
  backdropBlur = 14,
  onItemClick,
  height = 640,
  label = "Image gallery",
  className,
  cardClassName,
  fogClassName,
}: HelixGalleryProps) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const helixRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const m = useRef({ pos: 0, vel: 0, tilt: 0, tiltT: 0, yaw: 0, yawT: 0, dragging: false, moved: 0, lastX: 0, lastY: 0, lastT: 0 });
  const [open, setOpen] = useState<number | null>(null);

  const count = images.length;
  const total = count ? Math.max(slots, count) : 0;

  const config = useRef({ autoDrift, speed, direction, glide, tilt, radius, perCard, pitch, depthFade, entranceDuration, reduced, total });
  useEffect(() => {
    config.current = { autoDrift, speed, direction, glide, tilt, radius, perCard, pitch, depthFade, entranceDuration, reduced, total };
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    const fit = () => {
      const s = Math.max(0.25, Math.min(1, root.clientWidth / (2 * radius + cardWidth * 1.3)));
      root.style.height = `${Math.round(Math.max(Math.min(height, 360), height * Math.pow(s, 0.7)))}px`;
      stage.style.transform = `scale(${s})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, [radius, cardWidth, height]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !total) return;
    const cw = cardWidth;
    const ch = cardHeight;
    const s = m.current;
    let raf = 0;
    let last = 0;
    let start = -1;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const c = config.current;
      if (start < 0) start = now;
      const e = c.reduced ? 1 : easeOut(Math.min(1, (now - start) / 1000 / c.entranceDuration));
      if (!s.dragging) {
        const auto = c.autoDrift && !c.reduced ? c.speed * (c.direction === "up" ? 1 : -1) : 0;
        s.pos += (auto + s.vel) * dt;
        s.vel *= Math.pow(c.glide, dt * 60);
        if (Math.abs(s.vel) < 0.001) s.vel = 0;
      }
      const k = 1 - Math.exp(-dt * 5);
      s.tilt += (s.tiltT - s.tilt) * k;
      s.yaw += (s.yawT - s.yaw) * k;
      if (helixRef.current) helixRef.current.style.transform = `rotateX(${c.tilt + s.tilt}deg) rotateY(${s.yaw}deg)`;
      const half = c.total / 2;
      const turn = Math.max(c.perCard, (2 * Math.atan((cw / 2 + 10) / c.radius) * 180) / Math.PI);
      const rise = Math.max(c.pitch, (ch + 24) / (360 / turn));
      const slope = (Math.atan(rise / ((c.radius * turn * Math.PI) / 180)) * 180) / Math.PI;
      for (let i = 0; i < c.total; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const u = ((((i - s.pos) % c.total) + c.total) % c.total) - half;
        const a = u * turn - (1 - e) * 120;
        const y = u * rise * (0.88 + 0.12 * e);
        const r = c.radius;
        const front = (Math.cos((u * turn * Math.PI) / 180) + 1) / 2;
        const edge = Math.min(1, Math.max(0, (half - Math.abs(u)) / 4));
        const grow = Math.min(1, e * 1.5);
        el.style.transform = `translateY(${y}px) rotateY(${a}deg) translateZ(${r}px) rotateZ(${slope * e}deg) scale(${grow})`;
        el.style.visibility = grow > 0.01 ? "visible" : "hidden";
        const shade = shadeRefs.current[i];
        if (shade) shade.style.opacity = String(Math.min(0.94, c.depthFade * Math.pow(1 - front, 0.8) + (1 - edge)));
      }
    };

    // Start immediately so cards aren't stuck visibility:hidden if IO is late
    // (embedded previews / first paint). Pause only when fully offscreen.
    last = 0;
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!raf) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [total, cardWidth, cardHeight]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !wheelControl) return;
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      m.current.vel += d * dragSensitivity * 1.5;
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [wheelControl, dragSensitivity]);

  useEffect(() => {
    if (!scrollControl) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      m.current.vel = Math.max(-12, Math.min(12, m.current.vel + (y - lastY) * dragSensitivity * 2));
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [scrollControl, dragSensitivity]);

  // Window listeners from a drag in progress; removed on unmount.
  const dragCleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => dragCleanup.current?.(), []);

  const endDrag = () => {
    const s = m.current;
    if (!s.dragging) return;
    s.dragging = false;
    if (performance.now() - s.lastT > 80) s.vel = 0;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const s = m.current;
    s.moved = 0;
    if (!draggable || e.button !== 0) return;
    s.dragging = true;
    s.vel = 0;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.lastT = performance.now();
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
    const s = m.current;
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect && e.pointerType === "mouse" && !reduced) {
      s.tiltT = (((e.clientY - rect.top) / rect.height) * 2 - 1) * tiltRange;
      s.yawT = (((e.clientX - rect.left) / rect.width) * 2 - 1) * tiltRange;
    }
    if (s.dragging && e.buttons === 0) {
      endDrag();
      return;
    }
    if (!s.dragging) return;
    const dx = e.clientX - s.lastX;
    const dy = e.clientY - s.lastY;
    const d = e.pointerType === "mouse" ? -dy - dx : -dx;
    if (!d) return;
    const now = performance.now();
    const dt = Math.max(1, now - s.lastT) / 1000;
    s.pos += d * dragSensitivity;
    s.vel = s.vel * 0.6 + ((d * dragSensitivity) / dt) * 0.4;
    const before = s.moved;
    s.moved += Math.abs(d);
    if (before <= 6 && s.moved > 6) rootRef.current?.setPointerCapture(e.pointerId);
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.lastT = now;
  };


  const activate = (index: number, e: React.MouseEvent) => {
    if (e.detail !== 0 && m.current.moved > 6) {
      e.preventDefault();
      return;
    }
    const image = images[index];
    image.onClick?.();
    onItemClick?.(image, index);
    if (!image.href && popup) setOpen(index);
  };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn(
        "relative w-full select-none overflow-hidden [-webkit-tap-highlight-color:transparent] [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_86%,transparent)]",
        draggable && "cursor-grab active:cursor-grabbing",
        className,
      )}
      style={{ height, perspective, touchAction: "pan-y" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => {
        m.current.tiltT = 0;
        m.current.yawT = 0;
      }}
    >
      <div ref={stageRef} className="absolute inset-0 [transform-style:preserve-3d]">
        <div ref={helixRef} className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
          {Array.from({ length: total }, (_, i) => {
            const index = i % count;
            const image = images[index];
            const primary = i < count;
            const Tag = image.href ? "a" : "button";
            // SSR / first-paint layout so the helix isn't an empty black box before RAF.
            const turn = Math.max(perCard, (2 * Math.atan((cardWidth / 2 + 10) / radius) * 180) / Math.PI);
            const rise = Math.max(pitch, (cardHeight + 24) / (360 / turn));
            const u = i - total / 2;
            const a = u * turn;
            const y = u * rise;
            return (
              <div
                key={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="absolute"
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  left: -cardWidth / 2,
                  top: -cardHeight / 2,
                  transform: `translateY(${y}px) rotateY(${a}deg) translateZ(${radius}px)`,
                }}
              >
                <Tag
                  {...(image.href ? { href: image.href } : { type: "button" as const })}
                  tabIndex={primary ? 0 : -1}
                  aria-hidden={primary ? undefined : true}
                  aria-label={image.alt ?? `Image ${index + 1}`}
                  draggable={false}
                  onClick={(e: React.MouseEvent) => activate(index, e)}
                  className={cn(
                    "relative block size-full overflow-hidden bg-zinc-100 ring-1 ring-black/5 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:bg-zinc-900 dark:ring-white/10 dark:focus-visible:ring-white/40",
                    cardClassName,
                  )}
                  style={{ borderRadius: cornerRadius }}
                >
                  <img
                    src={image.src}
                    alt=""
                    draggable={false}
                    loading={primary ? "eager" : "lazy"}
                    decoding="async"
                    className="pointer-events-none size-full object-cover"
                  />
                  <span
                    ref={(el) => {
                      shadeRefs.current[i] = el;
                    }}
                    aria-hidden
                    className={cn("pointer-events-none absolute inset-0 bg-white dark:bg-zinc-950", fogClassName)}
                    style={{ opacity: 0 }}
                  />
                </Tag>
              </div>
            );
          })}
        </div>
      </div>
      {popup && (
        <HelixViewer
          images={images}
          index={open}
          onIndex={setOpen}
          backdropColor={backdropColor}
          backdropBlur={backdropBlur}
          reduced={!!reduced}
        />
      )}
    </div>
  );
}

function HelixViewer({
  images,
  index,
  onIndex,
  backdropColor,
  backdropBlur,
  reduced,
}: {
  images: HelixImage[];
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

HelixGallery.displayName = "HelixGallery";
