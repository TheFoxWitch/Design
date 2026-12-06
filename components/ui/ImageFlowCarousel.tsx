"use client"

import * as React from "react"
import {
  motion,
  AnimatePresence,
  type Transition,
  useReducedMotion,
} from "motion/react"
import { cn } from "@/lib/utils"
import { useInViewRef, useMediaQuery } from "@/hooks/_hooks"
import { ease, spring } from "@/lib/motion-tokens";

export type ImageItem = {
  src: string
  title?: string
  subtitle?: string
}

export interface ImageFlowCarouselProps {
  images: ImageItem[]
  autoPlay?: boolean
  interval?: number
  width?: number
  height?: number
  mobileHeight?: number
  imageFit?: React.CSSProperties["objectFit"]
  activeRatio?: number
  className?: string
}

const RADIUS = 6

const EASE_SMOOTH = ease.smooth
const SPRING_FLEX: Transition = { type: "spring", stiffness: 170, damping: 25, mass: 1 }
const SPRING_IMG: Transition = { type: "spring", stiffness: 170, damping: 25, mass: 1 }
const TWEEN_REDUCED: Transition = { duration: 0.2, ease: EASE_SMOOTH }

export function ImageFlowCarousel({
  images,
  autoPlay = false,
  interval = 2500,
  width = 1000,
  height = 520,
  mobileHeight = 400,
  imageFit = "cover",
  activeRatio = 5,
  className,
}: ImageFlowCarouselProps) {
  const count = images.length
  const [active, setActive] = React.useState(0)
  const isMobile = useMediaQuery("(max-width: 639px)")
  const reduced = !!useReducedMotion()

  const { ref: inViewMarker, inView } = useInViewRef<HTMLDivElement>()
  const [hovered, setHovered] = React.useState(false)
  const [focusWithin, setFocusWithin] = React.useState(false)
  const userChangeRef = React.useRef(false)
  const [announcement, setAnnouncement] = React.useState("")

  const clampedActive = count > 0 ? Math.min(active, count - 1) : 0

  const goTo = React.useCallback(
    (next: number) => {
      if (count === 0) return
      userChangeRef.current = true
      setActive(Math.min(Math.max(next, 0), count - 1))
    },
    [count],
  )

  const paginate = React.useCallback(
    (step: number, user = true) => {
      if (count === 0) return
      userChangeRef.current = user
      setActive((prev) => (prev + step + count) % count)
    },
    [count],
  )

  React.useEffect(() => {
    if (!autoPlay || reduced || count <= 1 || hovered || focusWithin) return
    const id = setInterval(() => {
      if (!inView.current) return
      paginate(1, false)
    }, interval)
    return () => clearInterval(id)
  }, [autoPlay, interval, count, reduced, paginate, hovered, focusWithin, inView])

  React.useEffect(() => {
    if (!userChangeRef.current) return
    userChangeRef.current = false
    const slide = images[clampedActive]
    if (!slide) return
    setAnnouncement(
      [`Slide ${clampedActive + 1} of ${count}`, slide.title, slide.subtitle]
        .filter(Boolean)
        .join(". "),
    )
  }, [clampedActive, count, images])

  function handleKey(e: React.KeyboardEvent) {
    if (count === 0) return
    if (e.key === "ArrowRight") { e.preventDefault(); paginate(1) }
    else if (e.key === "ArrowLeft") { e.preventDefault(); paginate(-1) }
    else if (e.key === "Home") { e.preventDefault(); goTo(0) }
    else if (e.key === "End") { e.preventDefault(); goTo(count - 1) }
  }

  if (count === 0) return null

  return (
    <div
      ref={inViewMarker}
      tabIndex={0}
      onKeyDown={handleKey}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocusWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocusWithin(false)
      }}
      role="region"
      aria-label="Image carousel"
      aria-roledescription="carousel"
      style={width != null ? { width, maxWidth: "100%", marginInline: "auto" } : undefined}
      className={cn(
        "relative w-full select-none outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500",
        className,
      )}
    >
      {isMobile ? (
        <MobileCarousel
          images={images}
          active={clampedActive}
          goTo={goTo}
          height={mobileHeight}
          imageFit={imageFit}
          reduced={reduced}
        />
      ) : (
        <DesktopCarousel
          images={images}
          active={clampedActive}
          goTo={goTo}
          height={height}
          imageFit={imageFit}
          activeRatio={activeRatio}
          reduced={reduced}
        />
      )}

      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}

function DesktopCarousel({
  images, active, goTo, height, imageFit, activeRatio, reduced,
}: {
  images: ImageItem[]
  active: number
  goTo: (i: number) => void
  height: number
  imageFit: React.CSSProperties["objectFit"]
  activeRatio: number
  reduced: boolean
}) {
  return (
    <div className="flex w-full" style={{ gap: 6, height }} role="group" aria-label="Slides">
      {images.map((img, i) => {
        const isActive = i === active
        return (
          <motion.div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={img.title ? `${i + 1} of ${images.length}: ${img.title}` : `Slide ${i + 1} of ${images.length}`}
            aria-current={isActive ? "true" : undefined}
            onMouseEnter={() => goTo(i)}
            onFocus={() => goTo(i)}
            tabIndex={0}
            className="relative cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            style={{ borderRadius: RADIUS }}
            animate={{ flex: isActive ? activeRatio : 1 }}
            transition={reduced ? TWEEN_REDUCED : SPRING_FLEX}
          >
            <motion.img
              src={img.src}
              alt={img.title ?? `Slide ${i + 1}`}
              draggable={false}
              loading="lazy"
              decoding="sync"
              className="pointer-events-none absolute inset-0 h-full w-full"
              style={{ objectFit: imageFit }}
              animate={{
                scale: reduced ? 1 : isActive ? 1.04 : 1.12,
                filter: isActive
                  ? "brightness(0.82) saturate(1.05)"
                  : "brightness(0.3) saturate(0.55)",
              }}
              transition={{
                scale: reduced ? TWEEN_REDUCED : SPRING_IMG,
                filter: { duration: 0.5, ease: EASE_SMOOTH },
              }}
            />

            <AnimatePresence>
              {isActive && (
                <motion.div
                  className="pointer-events-none absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE_SMOOTH }}
                  style={{
                    background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 32%, transparent 55%)",
                    borderRadius: RADIUS,
                  }}
                  aria-hidden
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isActive && (img.title || img.subtitle) && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 p-5 text-white"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, filter: "blur(6px)" }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(4px)" }}
                  transition={{ duration: 0.28, ease: EASE_SMOOTH }}
                  aria-hidden
                >
                  {img.title && (
                    <div className="text-[15px] font-semibold leading-snug tracking-tight">
                      {img.title}
                    </div>
                  )}
                  {img.subtitle && (
                    <div className="mt-0.5 text-[13px] font-medium tracking-wide text-white/55">
                      {img.subtitle}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )
      })}
    </div>
  )
}

function MobileCarousel({
  images, active, goTo, height, imageFit, reduced,
}: {
  images: ImageItem[]
  active: number
  goTo: (i: number) => void
  height: number
  imageFit: React.CSSProperties["objectFit"]
  reduced: boolean
}) {
  const trackRef = React.useRef<HTMLDivElement>(null)
  const pendingRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    const el = trackRef.current
    if (!el || el.clientWidth === 0) return
    const target = active * el.clientWidth
    if (Math.abs(el.scrollLeft - target) <= 1) return
    pendingRef.current = active
    el.scrollTo({ left: target, behavior: reduced ? "auto" : "smooth" })
  }, [active, reduced])

  const onPointerDown = () => {
    pendingRef.current = null
  }

  const onScroll = () => {
    const el = trackRef.current
    if (!el || el.clientWidth === 0) return
    const idx = Math.round(el.scrollLeft / el.clientWidth)
    if (pendingRef.current !== null) {
      if (idx === pendingRef.current) pendingRef.current = null
      return
    }
    if (idx !== active) goTo(idx)
  }

  return (
    <div className="relative w-full overflow-hidden" style={{ height, minHeight: "100%", borderRadius: RADIUS }}>
      <div
        ref={trackRef}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Slides"
      >
        {images.map((img, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={img.title ? `${i + 1} of ${images.length}: ${img.title}` : `Slide ${i + 1} of ${images.length}`}
            aria-current={i === active ? "true" : undefined}
            className="relative h-full w-full shrink-0 snap-start"
          >
            <img
              src={img.src}
              alt={img.title ?? `Slide ${i + 1}`}
              draggable={false}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full select-none"
              style={{ objectFit: imageFit }}
            />

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: "linear-gradient(to top, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.08) 38%, transparent 55%)",
              }}
              aria-hidden
            />

            {(img.title || img.subtitle) && (
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 p-5 text-white" aria-hidden>
                {img.title && (
                  <div className="text-[15px] font-semibold leading-snug tracking-tight">
                    {img.title}
                  </div>
                )}
                {img.subtitle && (
                  <div className="mt-1 text-[13px] font-medium text-white/55">
                    {img.subtitle}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5" role="group" aria-label="Slide navigation">
          {images.map((img, i) => (
            <motion.button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-current={i === active ? "true" : undefined}
              aria-label={img.title ? `Slide ${i + 1}: ${img.title}` : `Go to slide ${i + 1}`}
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              animate={{ width: i === active ? 20 : 6 }}
              transition={reduced ? { duration: 0 } : spring.layout}
              style={{
                height: 6,
                backgroundColor: i === active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.3)",
                transition: "background-color 300ms cubic-bezier(0.25,1,0.5,1)",
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
