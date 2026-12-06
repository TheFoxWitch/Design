"use client"

import * as React from "react"
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "motion/react"
import { cn } from "@/lib/utils"
import { ease } from "@/lib/motion-tokens";

export type HoverRevealItem = {
  name: string
  src: string
  alt?: string
}

export interface HoverRevealProps {
  items: HoverRevealItem[]
  ref?: React.Ref<HTMLDivElement>

  className?: string
  imageClassName?: string
  imageAspect?: string
  imageMinHeight?: number | string
  label?: string | null

  defaultActiveIndex?: number
  activeIndex?: number
  onActiveChange?: (index: number) => void

  formatIndex?: (index: number) => string
  hideIndex?: boolean

  imageZoom?: number
  imageScaleDuration?: number

  disableParallax?: boolean
  disableFloat?: boolean
  disableMagnetic?: boolean
  disableSkew?: boolean
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]
const SMOOTH_EASE = ease.out
const MAGNET_SPRING = { stiffness: 240, damping: 22, mass: 0.6 } as const
const PARALLAX_SPRING = { stiffness: 90, damping: 18, mass: 0.9 } as const

const PARALLAX_DEPTH = 18
const MAGNET_PULL = { x: 0.08, y: 0.22 } as const

const defaultFormatIndex = (i: number) => String(i + 1).padStart(2, "0")

function toCssLength(value: number | string) {
  return typeof value === "number" ? `${value}px` : value
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

export function HoverReveal({
  items,
  ref,
  className,
  imageClassName,
  imageAspect = "4/5",
  imageMinHeight = "34rem",
  label = "Clients",
  defaultActiveIndex = 0,
  activeIndex,
  onActiveChange,
  formatIndex = defaultFormatIndex,
  hideIndex = false,
  imageZoom = 1.4,
  imageScaleDuration = 1.4,
  disableParallax = false,
  disableFloat = false,
  disableMagnetic = false,
  disableSkew = false,
}: HoverRevealProps) {
  const total = items.length

  const isControlled = typeof activeIndex === "number"
  const [internalActive, setInternalActive] = React.useState(() =>
    clamp(defaultActiveIndex, 0, Math.max(0, total - 1)),
  )
  const active = clamp(
    isControlled ? activeIndex : internalActive,
    0,
    Math.max(0, total - 1),
  )

  const setActive = React.useCallback(
    (next: number) => {
      if (total === 0) return
      const wrapped = ((next % total) + total) % total
      if (!isControlled) setInternalActive(wrapped)
      onActiveChange?.(wrapped)
    },
    [total, isControlled, onActiveChange],
  )

  const prefersReducedMotion = !!useReducedMotion()
  const stageRef = React.useRef<HTMLDivElement>(null)
  const buttonsRef = React.useRef<(HTMLButtonElement | null)[]>([])

  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const parX = useSpring(rawX, PARALLAX_SPRING)
  const parY = useSpring(rawY, PARALLAX_SPRING)

  const parallaxOn = !disableParallax && !prefersReducedMotion
  const floatOn = !disableFloat && !prefersReducedMotion

  function handleStageMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!parallaxOn) return
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    rawX.set(((e.clientX - rect.left) / rect.width - 0.5) * PARALLAX_DEPTH)
    rawY.set(((e.clientY - rect.top) / rect.height - 0.5) * PARALLAX_DEPTH)
  }

  function handleStageLeave() {
    rawX.set(0)
    rawY.set(0)
  }

  const preloadedRef = React.useRef<Set<string>>(new Set())
  React.useEffect(() => {
    if (typeof window === "undefined") return
    items.forEach((item) => {
      if (preloadedRef.current.has(item.src)) return
      preloadedRef.current.add(item.src)
      const img = new window.Image()
      img.decoding = "async"
      img.src = item.src
    })
  }, [items])

  function handleListKeyDown(e: React.KeyboardEvent<HTMLUListElement>) {
    if (total === 0) return
    let nextIndex: number | null = null
    switch (e.key) {
      case "ArrowDown":
      case "ArrowRight":
        nextIndex = (active + 1) % total
        break
      case "ArrowUp":
      case "ArrowLeft":
        nextIndex = (active - 1 + total) % total
        break
      case "Home":
        nextIndex = 0
        break
      case "End":
        nextIndex = total - 1
        break
    }
    if (nextIndex === null) return
    e.preventDefault()
    setActive(nextIndex)
    buttonsRef.current[nextIndex]?.focus()
  }

  const reactId = React.useId()
  const frameClass = `hr-frame-${reactId.replace(/[^a-zA-Z0-9]/g, "")}`
  const frameStyles = `
    .${frameClass} { aspect-ratio: ${imageAspect}; }
    @media (min-width: 768px) {
      .${frameClass} { aspect-ratio: auto; min-height: ${toCssLength(imageMinHeight)}; }
    }
  `

  const [prevActive, setPrevActive] = React.useState(active)
  const [swapId, setSwapId] = React.useState(0)
  if (prevActive !== active) {
    setPrevActive(active)
    setSwapId((n) => n + 1)
  }

  if (total === 0) return null
  const current = items[active]

  return (
    <div
      ref={ref}
      className={cn(
        "relative w-full max-w-6xl overflow-hidden rounded-2xl",
        "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100",
        className,
      )}
    >
      <style>{frameStyles}</style>

      <div
        ref={stageRef}
        onMouseMove={handleStageMove}
        onMouseLeave={handleStageLeave}
        className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      >
        <div className={cn("relative overflow-hidden", frameClass)}>
          <motion.div
            className="absolute inset-0"
            animate={floatOn ? { y: [0, -8, 0] } : undefined}
            transition={
              floatOn
                ? { duration: 6.5, repeat: Infinity, ease: "easeInOut" }
                : undefined
            }
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.img
                key={swapId}
                src={current.src}
                alt={current.alt ?? current.name}
                draggable={false}
                decoding="sync"
                loading="eager"
                className={cn(
                  "absolute inset-0 h-full w-full object-cover will-change-transform",
                  imageClassName,
                )}
                style={{ x: parX, y: parY }}
                initial={{ opacity: 0, scale: imageZoom }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1 }}
                transition={{
                  scale: { duration: imageScaleDuration, ease: SMOOTH_EASE },
                  opacity: {
                    duration: Math.min(imageScaleDuration * 0.55, 0.8),
                    ease: EASE,
                  },
                }}
              />
            </AnimatePresence>
          </motion.div>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 80% at 50% 50%, transparent 60%, color-mix(in oklab, var(--foreground) 22%, transparent) 100%)",
            }}
          />
        </div>

        <div className="relative flex flex-col px-4 py-6 sm:px-10 sm:py-10 md:px-12 md:py-14">
          {label !== null && (
            <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4 text-[10px] font-medium uppercase tracking-[0.32em] text-zinc-500 dark:text-zinc-400">
              {label}
            </div>
          )}

          <ul
            aria-label={label ?? "Items"}
            onKeyDown={handleListKeyDown}
            className="flex flex-col"
          >
            {items.map((item, i) => (
              <HoverRevealRow
                key={`${item.name}-${i}`}
                buttonRef={(node) => {
                  buttonsRef.current[i] = node
                }}
                indexLabel={hideIndex ? null : formatIndex(i)}
                name={item.name}
                isActive={i === active}
                onActivate={() => setActive(i)}
                disableMagnetic={disableMagnetic || prefersReducedMotion}
                disableSkew={disableSkew}
              />
            ))}
          </ul>
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        Showing {current.name}
      </span>
    </div>
  )
}

HoverReveal.displayName = "HoverReveal"

type HoverRevealRowProps = {
  buttonRef: (node: HTMLButtonElement | null) => void
  indexLabel: string | null
  name: string
  isActive: boolean
  onActivate: () => void
  disableMagnetic: boolean
  disableSkew: boolean
}

function HoverRevealRow({
  buttonRef,
  indexLabel,
  name,
  isActive,
  onActivate,
  disableMagnetic,
  disableSkew,
}: HoverRevealRowProps) {
  const liRef = React.useRef<HTMLLIElement>(null)

  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, MAGNET_SPRING)
  const y = useSpring(rawY, MAGNET_SPRING)

  function handleMove(e: React.MouseEvent<HTMLLIElement>) {
    if (disableMagnetic) return
    const rect = liRef.current?.getBoundingClientRect()
    if (!rect) return
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    rawX.set(dx * MAGNET_PULL.x)
    rawY.set(dy * MAGNET_PULL.y)
  }

  function handleLeave() {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <li
      ref={liRef}
      onMouseEnter={onActivate}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="border-b border-zinc-200 dark:border-zinc-800 last:border-b-0"
    >
      <button
        ref={buttonRef}
        type="button"
        aria-current={isActive ? "true" : undefined}
        aria-label={indexLabel ? `${indexLabel} ${name}` : name}
        onClick={onActivate}
        onFocus={onActivate}
        className="group relative flex w-full items-baseline gap-3 py-3.5 text-left outline-none focus-visible:bg-zinc-900/3 dark:focus-visible:bg-zinc-100/3 sm:gap-5 sm:py-6"
      >
        {indexLabel && (
          <span
            aria-hidden
            className={cn(
              "self-start pt-3 font-mono text-[11px] tabular-nums tracking-tight transition-colors duration-300",
              isActive ? "text-zinc-900/60 dark:text-zinc-100/60" : "text-zinc-900/15 dark:text-zinc-100/15",
            )}
          >
            {indexLabel}
          </span>
        )}

        <motion.span
          style={{ x, y }}
          initial={false}
          animate={{
            skewX: !disableSkew && isActive ? -3 : 0,
            letterSpacing: isActive ? "-0.045em" : "-0.03em",
          }}
          transition={{ duration: 0.42, ease: EASE }}
          className={cn(
            "block text-[1.75rem] font-medium leading-[1.02] tracking-[-0.03em] transition-colors duration-500 will-change-transform sm:text-5xl md:text-6xl",
            isActive ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-900/25 dark:text-zinc-100/25",
          )}
        >
          {name}
        </motion.span>
      </button>
    </li>
  )
}
