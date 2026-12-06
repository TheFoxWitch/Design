"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ease, spring } from "@/lib/motion-tokens";

export interface ExpandingCardProps {
  image: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  height?: number;
  className?: string;
}

const MORPH_SPRING = spring.morph;
const BODY_H = 200;

type Rect = { left: number; top: number; width: number; height: number };
type Phase = "closed" | "open" | "closing";

export function ExpandingCard({
  image,
  eyebrow,
  title,
  subtitle,
  children,
  height = 340,
  className,
}: ExpandingCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = React.useRef<HTMLButtonElement>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const wasActive = React.useRef(false);
  const [phase, setPhase] = React.useState<Phase>("closed");
  const [origin, setOrigin] = React.useState<Rect | null>(null);
  const [viewport, setViewport] = React.useState<{ w: number; h: number } | null>(null);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const isActive = phase !== "closed";

  const measure = () => {
    const el = cardRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };

  const openCard = () => {
    const r = measure();
    if (!r) return;
    setOrigin(r);
    setPhase("open");
  };

  const closeCard = React.useCallback(() => {
    const r = measure();
    if (r) setOrigin(r);
    setPhase("closing");
  }, []);

  React.useEffect(() => {
    if (phase !== "open") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeCard();
        return;
      }
      if (e.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusables.length === 0) {
        e.preventDefault();
        root.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!root.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, closeCard]);

  React.useEffect(() => {
    if (phase !== "open") return;
    const id = requestAnimationFrame(() => dialogRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [phase]);

  React.useEffect(() => {
    if (isActive) {
      wasActive.current = true;
    } else if (wasActive.current) {
      wasActive.current = false;
      cardRef.current?.focus({ preventScroll: true });
    }
  }, [isActive]);

  React.useEffect(() => {
    if (!isActive) return;
    const update = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [isActive]);

  React.useEffect(() => {
    if (!isActive) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isActive]);

  const target = React.useMemo(() => {
    if (!origin || typeof window === "undefined") return null;
    const vw = viewport?.w ?? window.innerWidth;
    const vh = viewport?.h ?? window.innerHeight;
    const width = Math.min(512, vw - 32);
    const imageH = Math.round(origin.height * (width / origin.width));
    const totalH = Math.min(imageH + BODY_H, vh - 48);
    return {
      left: Math.round((vw - width) / 2),
      top: Math.max(24, Math.round((vh - totalH) / 2)),
      width,
      imageH: totalH - BODY_H,
      totalH,
    };
  }, [origin, viewport]);

  const transition = prefersReducedMotion
    ? ({ duration: 0.25, ease: ease.out } as const)
    : MORPH_SPRING;
  const opening = phase === "open";

  const face = (
    <>
      <img
        src={image}
        alt=""
        draggable={false}
        loading="eager"
        decoding="sync"
        className="absolute inset-0 h-full w-full select-none object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/10 to-black/25" />
      <div className="absolute inset-x-0 top-0 p-5">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
            {eyebrow}
          </p>
        )}
        <h3 className="mt-0.5 text-[22px] font-bold leading-tight text-white">{title}</h3>
      </div>
      {subtitle && (
        <p className="absolute inset-x-0 bottom-0 p-5 text-[13px] font-medium leading-snug text-white/85">
          {subtitle}
        </p>
      )}
    </>
  );

  return (
    <>
      <motion.button
        ref={cardRef}
        type="button"
        onClick={openCard}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
        transition={transition}
        style={{ height, borderRadius: 28, visibility: isActive ? "hidden" : "visible" }}
        className={cn(
          "relative block w-full cursor-pointer overflow-hidden text-left outline-none",
          "focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/40",
          className,
        )}
        aria-haspopup="dialog"
        aria-expanded={isActive}
      >
        {face}
      </motion.button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {isActive && origin && target && (
              <div className="fixed inset-0 z-[70]">
                <motion.div
                  className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: opening ? 1 : 0 }}
                  transition={{ duration: 0.3, ease: ease.out }}
                  onClick={closeCard}
                />
                <motion.div
                  ref={dialogRef}
                  role="dialog"
                  aria-modal="true"
                  aria-label={title}
                  tabIndex={-1}
                  className="absolute left-0 top-0 flex flex-col overflow-hidden bg-white outline-none dark:bg-zinc-900"
                  style={{ transformOrigin: "top left", willChange: "transform" }}
                  initial={
                    prefersReducedMotion
                      ? {
                          x: target.left,
                          y: target.top,
                          width: target.width,
                          height: target.totalH,
                          borderRadius: 24,
                          opacity: 0,
                        }
                      : {
                          x: origin.left,
                          y: origin.top,
                          width: origin.width,
                          height: origin.height,
                          borderRadius: 28,
                        }
                  }
                  animate={
                    prefersReducedMotion
                      ? {
                          x: target.left,
                          y: target.top,
                          width: target.width,
                          height: target.totalH,
                          borderRadius: 24,
                          opacity: opening ? 1 : 0,
                        }
                      : opening
                        ? {
                            x: target.left,
                            y: target.top,
                            width: target.width,
                            height: target.totalH,
                            borderRadius: 24,
                          }
                        : {
                            x: origin.left,
                            y: origin.top,
                            width: origin.width,
                            height: origin.height,
                            borderRadius: 28,
                          }
                  }
                  transition={transition}
                  onAnimationComplete={() => {
                    if (phase === "closing") setPhase("closed");
                  }}
                >
                  <motion.div
                    className="relative w-full shrink-0 overflow-hidden"
                    initial={{ height: prefersReducedMotion ? target.imageH : origin.height }}
                    animate={{
                      height: prefersReducedMotion
                        ? target.imageH
                        : opening
                          ? target.imageH
                          : origin.height,
                    }}
                    transition={transition}
                  >
                    {face}
                    <motion.button
                      type="button"
                      aria-label="Close"
                      onClick={closeCard}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={
                        opening ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }
                      }
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      className={cn(
                        "absolute right-4 top-4 flex h-8 w-8 items-center justify-center",
                        "rounded-full bg-black/45 text-white backdrop-blur-md",
                        "transition-colors hover:bg-black/60",
                      )}
                    >
                      <X className="h-4.5 w-4.5" />
                    </motion.button>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: opening ? 1 : 0 }}
                    transition={
                      opening
                        ? { delay: 0.18, duration: 0.25, ease: ease.out }
                        : { duration: 0.12 }
                    }
                    className="min-h-0 flex-1 overflow-y-auto p-5 text-[14px] leading-relaxed text-zinc-600 dark:text-zinc-300"
                  >
                    {children}
                  </motion.div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

ExpandingCard.displayName = "ExpandingCard";
