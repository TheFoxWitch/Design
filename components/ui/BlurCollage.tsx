"use client"

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react"
import { Pause, Play } from "lucide-react"

import { cn } from "@/lib/utils"
import { duration, ease, spring } from "@/lib/motion-tokens"

export type BlurCollageImage = {
  src: string
  alt?: string
}

export interface BlurCollageProps {
  images?: BlurCollageImage[]
  count?: number
  autoplay?: boolean
  period?: number
  interval?: number
  random?: boolean
  blur?: number
  depth?: number
  aspect?: number
  hint?: string | null
  label?: string
  className?: string
}

const FACE_LAG = 0.9
const FACE_IN = 3.2
const FACE_SHARPEN = 4.2
const FACE_DRIFT = 5
const FACE_OUT = 3
const OPEN_STAGGER = 0.12
const OPEN_IN = 0.7
const OPEN_SHARPEN = 1
const OPEN_DRIFT = 1.3
const READY_WAIT = 1200
const DOF_BLUR = 2.5
const DIM = 0.07
const SHRINK = 0.03
const PARALLAX = 0.08
const SWAP_DELAY = 800
const SWAP_GAP = 2500
const MIN_SWAP = 2000
const MAX_SWAP = 60000
const MAX_BLUR = 20
const MIN_PERIOD = 8
const MAX_PERIOD = 600
const SPIN_EASE = 1.6
const MAX_SPIN = 2.5
const USER_SPIN = 0.12
const WOBBLE_A = 0.18
const WOBBLE_B = 0.07
const DRIFT_ANGLE = 0.05
const DRIFT_RADIUS = 0.025
const DRAG_SLOP = 6
const DIAL_MIN_R = 56
const VELOCITY_WINDOW = 100
const CARD_W = 56
const CARD_H = 51
const RING_X = 22
const RING_Y = 24
const TILT = 5
const SIZE_VAR = 0.13
const RADIUS_VAR = 0.09
const ANGLE_VAR = 0.2
const FRONT = Math.sqrt(5)
const JITTER_SHARE = 0.12
const SPAWN_MIN = 0.45
const SPAWN_MAX = 0.7
const SLIDE = 6
const MIN_COUNT = 4
const MAX_COUNT = 6
const RING_GROW = 1.25
const REST = "blur(0px) saturate(1) brightness(1)"

const DEFAULT_IMAGES: BlurCollageImage[] = [
  { src: "https://useplanes.com/images/5.webp", alt: "A red phone box under leaning palms on a beach" },
  { src: "https://useplanes.com/images/3.webp", alt: "Stream running through a mossy forest" },
  { src: "https://useplanes.com/images/8.webp", alt: "Sun setting behind a sea cliff" },
  { src: "https://useplanes.com/images/4.webp", alt: "A kitesurfer in the air above rough teal water" },
  { src: "https://useplanes.com/images/1.webp", alt: "Ferris wheel cabins against a teal sky at golden hour" },
  { src: "https://useplanes.com/images/2.webp", alt: "Stingrays gliding through turquoise shallows" },
  { src: "https://useplanes.com/images/6.webp", alt: "A lifebuoy on a ship's rail in the evening light" },
  { src: "https://useplanes.com/images/10.webp", alt: "Red lighthouse at the end of a stone breakwater" },
  { src: "https://useplanes.com/images/12.webp", alt: "A small wave breaking in warm evening light" },
  { src: "https://useplanes.com/images/9.webp", alt: "Stone houses under a cliff beside turquoise water" },
  { src: "https://useplanes.com/images/7.webp", alt: "Boat anchored in a clear turquoise cove" },
  { src: "https://useplanes.com/images/11.webp", alt: "A ship's rail above its wake on open water" },
]

type Ring = {
  w: number
  h: number
  rx: number
  ry: number
  base: number
  tilt: number
  sway: [number, number, number, number]
}

type Face = {
  index: number
  focus?: string
  key: number
  ring: Ring
}

type Faces = {
  faces: Face[]
  made: number
  last: number
}

type Plan = {
  card: number
  face: Face
  moves: { card: number; base: number }[]
}

type Dial = {
  id: number
  cx: number
  cy: number
  x: number
  y: number
  angle: number
  from: number
  spun: number
  moved: boolean
  samples: { t: number; v: number }[]
}

function mod(a: number, b: number) {
  return ((a % b) + b) % b
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function finite(value: number, fallback: number) {
  return Number.isFinite(value) ? value : fallback
}

function hashString(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

function mix(...parts: number[]) {
  let h = 2166136261
  for (const part of parts) {
    h = Math.imul(h ^ (part | 0), 16777619)
    h ^= h >>> 13
  }
  return h >>> 0
}

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(list: T[], next: () => number) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    const swap = list[i]
    list[i] = list[j]
    list[j] = swap
  }
  return list
}

function wobble(t: number) {
  return 1 + WOBBLE_A * Math.sin(t * 0.11) + WOBBLE_B * Math.sin(t * 0.31 + 1.1)
}

function wrap(angle: number) {
  return angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2))
}

function forward(angle: number) {
  return mod(angle + 0.6, Math.PI * 2) - 0.6
}

function relax(spin: number, goal: number, dt: number) {
  return spin + (goal - spin) * (1 - Math.exp(-dt / SPIN_EASE))
}

function crop(next: () => number) {
  return `${(20 + next() * 60).toFixed(0)}% ${(15 + next() * 70).toFixed(0)}%`
}

function jitterReach(count: number) {
  return Math.min(ANGLE_VAR, (JITTER_SHARE * Math.PI * 2) / count)
}

function seatAngle(seat: number, count: number, random: boolean, seed: number) {
  const jitter = random ? (rng(mix(seed, seat, 17))() - 0.5) * 2 * jitterReach(count) : 0
  return -Math.PI / 2 + (seat * 2 * Math.PI) / count + jitter
}

function makeCard(base: number, count: number, random: boolean, seed: number, key: number): Ring {
  const next = rng(mix(seed, key, 13))
  const shrink = Math.min(1, Math.sqrt(4 / count))
  const grow = 1 + RING_GROW * (1 - shrink)
  const vary = (amount: number) => (random ? 1 + (next() - 0.5) * 2 * amount : 1)
  const w = CARD_W * shrink * vary(SIZE_VAR)
  const h = CARD_H * shrink * vary(SIZE_VAR)
  const rx = Math.min(RING_X * grow * vary(RADIUS_VAR), (50 - w / 2) / (1 + DRIFT_RADIUS))
  const ry = Math.min(RING_Y * grow * vary(RADIUS_VAR), (50 - h / 2) / (1 + DRIFT_RADIUS))
  const tilt = random ? (next() - 0.5) * 2 * TILT : 0
  const sway: Ring["sway"] = random
    ? [0.18 + next() * 0.17, next() * Math.PI * 2, 0.25 + next() * 0.25, next() * Math.PI * 2]
    : [0, 0, 0, 0]
  return { w, h, rx, ry, base, tilt, sway }
}

function pose(ring: Ring, turn: number, step: number, clock = 0) {
  const a = ring.base + turn * step + DRIFT_ANGLE * Math.sin(clock * ring.sway[0] + ring.sway[1])
  const r = 1 + DRIFT_RADIUS * Math.sin(clock * ring.sway[2] + ring.sway[3])
  return {
    x: ((ring.rx * r * Math.cos(a)) / ring.w) * 100,
    y: ((ring.ry * r * Math.sin(a)) / ring.h) * 100,
    z: Math.round((-2 * Math.sin(a) - Math.cos(a)) * 10),
    depth: clamp((-2 * Math.sin(a) - Math.cos(a) + FRONT) / (2 * FRONT), 0, 1),
  }
}

function windowFor(ring: Ring, amount: number) {
  return 1 + 2 * PARALLAX * amount * (1 + DRIFT_RADIUS) * Math.max(ring.rx / ring.w, ring.ry / ring.h) + 0.01
}

function respace(faces: Face[], leaving: number, random: boolean, seed: number, key: number) {
  const count = faces.length
  const step = (Math.PI * 2) / count
  const next = rng(mix(seed, key, 19))
  const gone = faces[leaving].ring.base
  const spawn = gone + step * (random ? SPAWN_MIN + next() * (SPAWN_MAX - SPAWN_MIN) : 0.5)
  const reach = random ? jitterReach(count) : 0
  const kept = faces
    .map((face, card) => ({ card, base: face.ring.base }))
    .filter((k) => k.card !== leaving)
    .sort((a, b) => mod(a.base - spawn, Math.PI * 2) - mod(b.base - spawn, Math.PI * 2))
  const targets = kept.map((_, j) => spawn + (j + 1) * step + (random ? (next() - 0.5) * 2 * reach : 0))
  let pick = 0
  let worst = Infinity
  let total = Infinity
  for (let shift = 0; shift < kept.length; shift++) {
    const moved = kept.map((k, j) => forward(targets[(j + shift) % kept.length] - k.base))
    const peak = Math.max(...moved)
    const sum = moved.reduce((a, b) => a + b, 0)
    if (peak < worst - 1e-9 || (Math.abs(peak - worst) <= 1e-9 && sum < total)) {
      pick = shift
      worst = peak
      total = sum
    }
  }
  const moves = kept.map((k, j) => ({ card: k.card, base: k.base + forward(targets[(j + pick) % kept.length] - k.base) }))
  return { spawn, moves }
}

function openFaces(n: number, count: number, random: boolean, seed: number): Faces {
  const order = Array.from({ length: n }, (_, i) => i)
  if (random) shuffle(order, rng(mix(seed, 1)))
  const faces = Array.from({ length: count }, (_, i) => ({
    index: order[i % n],
    focus: random ? crop(rng(mix(seed, i, 2))) : undefined,
    key: i,
    ring: makeCard(seatAngle(i, count, random, seed), count, random, seed, i),
  }))
  return { faces, made: 0, last: -1 }
}

function planSwap(state: Faces, n: number, random: boolean, seed: number, light = false): Plan | null {
  if (n < 2) return null
  const count = state.faces.length
  const next = rng(mix(seed, state.made, 7))
  const cards = Array.from({ length: count }, (_, i) => i).filter((i) => count === 1 || i !== state.last)
  const card = random ? cards[Math.floor(next() * cards.length)] : mod(state.made, count)
  const shown = new Set(state.faces.map((face) => face.index))
  const free = Array.from({ length: n }, (_, i) => i).filter((i) => !shown.has(i))
  if (free.length === 0 && n >= count) return null
  const current = state.faces[card].index
  let index: number
  if (free.length > 0) index = random ? free[Math.floor(next() * free.length)] : mod(count + state.made, n)
  else index = mod(current + 1 + (random ? Math.floor(next() * (n - 1)) : 0), n)
  const key = state.made + count
  const focus = random ? crop(next) : undefined
  if (light) return { card, face: { index, focus, key, ring: state.faces[card].ring }, moves: [] }
  const { spawn, moves } = respace(state.faces, card, random, seed, key)
  return { card, face: { index, focus, key, ring: makeCard(spawn, count, random, seed, key) }, moves }
}

function applySwap<T extends Faces>(state: T, plan: Plan): T {
  const faces = state.faces.slice()
  faces[plan.card] = plan.face
  for (const move of plan.moves) faces[move.card] = { ...faces[move.card], ring: { ...faces[move.card].ring, base: move.base } }
  return { ...state, faces, made: state.made + 1, last: plan.card }
}

function developed(px: number, amount: number) {
  return `blur(${px}px) saturate(${1 - 0.2 * amount}) brightness(${1 + 0.06 * amount})`
}

export function BlurCollage({
  images = DEFAULT_IMAGES,
  count = 5,
  autoplay = true,
  period = 72,
  interval = 8000,
  random = true,
  blur = 14,
  depth = 1,
  aspect = 0.84,
  hint = "Drag to rotate",
  label = "Photo collage",
  className,
}: BlurCollageProps) {
  const reduced = !!useReducedMotion()
  const seed = hashString(React.useId())
  const ref = React.useRef<HTMLDivElement>(null)
  const onScreen = useInView(ref, { amount: 0.2 })
  const near = useInView(ref, { once: true, margin: "600px 0px" })
  const [started, setStarted] = React.useState(false)
  const [paused, setPaused] = React.useState(false)
  const [dragging, setDragging] = React.useState(false)
  const [tabVisible, setTabVisible] = React.useState(true)
  const [pulse, setPulse] = React.useState(0)
  const turn = useMotionValue(0)
  const clock = useMotionValue(0)
  const spin = React.useRef(0)
  const goalRef = React.useRef(0)
  const dial = React.useRef<Dial | null>(null)
  const whole = React.useRef(0)
  const pending = React.useRef(0)
  const lastSwap = React.useRef(0)

  const n = images.length
  const live = n > 0
  const cards = clamp(Math.round(finite(count, 5)), MIN_COUNT, MAX_COUNT)
  const step = (Math.PI * 2) / cards
  const sig = React.useMemo(() => JSON.stringify([images.map((i) => i.src), cards, random]), [images, cards, random])

  const fresh = () => ({ sig, ...openFaces(Math.max(n, 1), cards, random, seed) })
  const [stored, setStored] = React.useState(fresh)
  const state = stored.sig === sig ? stored : fresh()
  if (stored.sig !== sig) setStored(state)
  if (onScreen && !started) setStarted(true)

  const awake = live && started && onScreen && tabVisible && !reduced
  const playing = awake && autoplay && !paused && !dragging
  const turning = finite(period, 72) > 0
  const goal = playing && turning ? cards / clamp(finite(period, 72), MIN_PERIOD, MAX_PERIOD) : 0
  const hold = clamp(finite(interval, 8000), MIN_SWAP, MAX_SWAP)
  const peak = clamp(finite(blur, 14), 0, MAX_BLUR)
  const amount = clamp(finite(depth, 1), 0, 1)
  const ratio = finite(aspect, 0.84) > 0 ? finite(aspect, 0.84) : 0.84
  const plan = React.useMemo(() => (live ? planSwap(state, n, random, seed) : null), [live, state, n, random, seed])
  const after = React.useMemo(
    () => (plan ? planSwap(applySwap(state, plan), n, random, seed, true) : null),
    [plan, state, n, random, seed],
  )
  const upcoming = [...state.faces, ...[plan, after].filter((p): p is Plan => !!p).map((p) => p.face)]
    .map((face) => images[face.index]?.src)
    .join("\n")

  const swapRef = React.useRef(() => {})
  React.useEffect(() => {
    goalRef.current = goal
    swapRef.current = () => {
      lastSwap.current = Date.now()
      setStored((s) => {
        const next = planSwap(s, n, random, seed)
        return next ? applySwap(s, next) : s
      })
    }
  })

  const queueSwap = () => {
    if (pending.current) return
    const wait = Math.max(SWAP_DELAY, lastSwap.current + SWAP_GAP - Date.now())
    pending.current = window.setTimeout(() => {
      pending.current = 0
      swapRef.current()
    }, wait)
  }

  const nudge = (places: number) => {
    if (reduced) {
      turn.set(turn.get() + places)
      queueSwap()
      return
    }
    spin.current = clamp(spin.current + places / SPIN_EASE, -MAX_SPIN, MAX_SPIN)
    setPulse((p) => p + 1)
  }

  useMotionValueEvent(turn, "change", (value) => {
    const place = Math.round(value)
    if (place === whole.current) return
    whole.current = place
    const driven = dial.current !== null || Math.abs(spin.current - goalRef.current) > USER_SPIN
    if (started && driven) queueSwap()
  })

  React.useEffect(() => {
    const sync = () => setTabVisible(!document.hidden)
    document.addEventListener("visibilitychange", sync)
    return () => document.removeEventListener("visibilitychange", sync)
  }, [])

  React.useEffect(() => () => window.clearTimeout(pending.current), [])

  React.useEffect(() => {
    if (!awake || dragging) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64) / 1000
      last = now
      clock.set(clock.get() + dt)
      spin.current = relax(spin.current, goal * wobble(clock.get()), dt)
      if (goal === 0 && Math.abs(spin.current) < 0.002) {
        spin.current = 0
        return
      }
      turn.set(turn.get() + spin.current * dt)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [awake, dragging, goal, pulse, turn, clock])

  React.useEffect(() => {
    if (!playing) return
    const wait = hold * (0.5 + rng(mix(seed, state.made, 3))())
    const id = window.setTimeout(() => swapRef.current(), wait)
    return () => window.clearTimeout(id)
  }, [playing, state.made, hold, seed])

  React.useEffect(() => {
    if (!near || !upcoming) return
    upcoming.split("\n").forEach((src) => {
      const img = new Image()
      img.src = src
      img.decode?.().catch(() => {})
    })
  }, [near, upcoming])

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.repeat) return
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault()
      nudge(1)
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault()
      nudge(-1)
    }
  }

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = dial.current
    if (!g || g.id !== e.pointerId) return
    dial.current = null
    if (g.moved) {
      const first = g.samples[0]
      const last = g.samples[g.samples.length - 1]
      const span = last.t - first.t
      const velocity = span > 0 && e.timeStamp - last.t < 80 ? ((last.v - first.v) / span) * 1000 : 0
      spin.current = reduced ? 0 : clamp(velocity, -MAX_SPIN, MAX_SPIN)
    }
    setDragging(false)
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dial.current || (e.pointerType === "mouse" && e.button !== 0)) return
    if ((e.target as Element).closest("button")) return
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    e.currentTarget.setPointerCapture(e.pointerId)
    dial.current = {
      id: e.pointerId,
      cx,
      cy,
      x: e.clientX,
      y: e.clientY,
      angle: Math.atan2(e.clientY - cy, e.clientX - cx),
      from: turn.get(),
      spun: 0,
      moved: false,
      samples: [{ t: e.timeStamp, v: turn.get() }],
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = dial.current
    if (!g || g.id !== e.pointerId) return
    if (e.pointerType === "mouse" && e.buttons === 0) {
      onPointerEnd(e)
      return
    }
    const dx = e.clientX - g.cx
    const dy = e.clientY - g.cy
    const angle = Math.atan2(dy, dx)
    const delta = wrap(angle - g.angle)
    g.angle = angle
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < DRAG_SLOP) return
      g.moved = true
      g.from = turn.get()
      g.spun = 0
      g.samples = [{ t: e.timeStamp, v: g.from }]
      setDragging(true)
      return
    }
    g.spun += delta * Math.min(1, Math.hypot(dx, dy) / DIAL_MIN_R)
    const value = g.from + g.spun / step
    turn.set(value)
    g.samples.push({ t: e.timeStamp, v: value })
    while (g.samples.length > 2 && e.timeStamp - g.samples[0].t > VELOCITY_WINDOW) g.samples.shift()
  }

  if (!live) return null

  return (
    <div
      ref={ref}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn(
        "mx-auto flex w-full max-w-xl flex-col items-center gap-3 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20",
        className,
      )}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        style={{ aspectRatio: ratio }}
        className="relative w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
      >
        <div className="absolute inset-0 isolate" aria-live={playing || dragging ? "off" : "polite"}>
          {started
            ? state.faces.map((face, i) => (
                <AnimatePresence key={i}>
                  <Card
                    key={face.key}
                    index={i}
                    face={face}
                    image={images[face.index]}
                    turn={turn}
                    clock={clock}
                    step={step}
                    blur={peak}
                    amount={amount}
                    reduced={reduced}
                  />
                </AnimatePresence>
              ))
            : null}
        </div>
        {started && autoplay && !reduced ? (
          <div className="absolute right-0 bottom-0 z-[100]">
            <ControlButton label={paused ? "Play" : "Pause"} onPress={() => setPaused((v) => !v)}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={paused ? "play" : "pause"}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ duration: duration.swap, ease: ease.out }}
                  className="flex"
                  aria-hidden
                >
                  {paused ? (
                    <Play className="size-3 translate-x-px" fill="currentColor" strokeWidth={2.25} />
                  ) : (
                    <Pause className="size-3" fill="currentColor" strokeWidth={2.25} />
                  )}
                </motion.span>
              </AnimatePresence>
            </ControlButton>
          </div>
        ) : null}
      </div>
      {hint ? <p className="text-[12px] leading-4 text-zinc-500 select-none dark:text-zinc-400">{hint}</p> : null}
    </div>
  )
}

const Card = React.memo(function Card({
  index,
  face,
  image,
  turn,
  clock,
  step,
  blur,
  amount,
  reduced,
}: {
  index: number
  face: Face
  image: BlurCollageImage
  turn: MotionValue<number>
  clock: MotionValue<number>
  step: number
  blur: number
  amount: number
  reduced: boolean
}) {
  const { ring } = face
  const slide = useMotionValue(0)
  const last = React.useRef(ring.base)
  React.useEffect(() => {
    const delta = last.current - ring.base
    last.current = ring.base
    if (Math.abs(delta) < 1e-9) return
    slide.set(slide.get() + delta)
    const run = animate(slide, 0, reduced ? { duration: 0 } : { duration: SLIDE, ease: "easeInOut" })
    return () => run.stop()
  }, [ring.base, reduced, slide])
  const p = useTransform<number, ReturnType<typeof pose>>([turn, slide, clock], ([t, d, c]) => pose(ring, t + d / step, step, c))
  const x = useTransform(p, (v) => `${v.x}%`)
  const y = useTransform(p, (v) => `${v.y}%`)
  const z = useTransform(p, (v) => v.z)
  const focus = useTransform(
    p,
    (v) => `blur(${((1 - v.depth) * DOF_BLUR * amount).toFixed(2)}px) brightness(${(1 - (1 - v.depth) * DIM * amount).toFixed(3)})`,
  )
  const lens = useTransform(p, (v) => 1 - (1 - v.depth) * SHRINK * amount)
  const slideX = useTransform(p, (v) => `${-v.x * PARALLAX * amount}%`)
  const slideY = useTransform(p, (v) => `${-v.y * PARALLAX * amount}%`)
  const opening = face.key === index
  const lag = reduced ? 0 : opening ? index * OPEN_STAGGER : FACE_LAG
  const curve = opening ? ease.out : "easeInOut"
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => {
    const id = window.setTimeout(() => setReady(true), READY_WAIT)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, filter: developed(blur, 1) }}
      animate={ready ? (reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: REST }) : undefined}
      exit={
        reduced
          ? { opacity: 0, transition: { duration: duration.exit, ease: ease.out } }
          : {
              opacity: 0,
              scale: 1.04,
              filter: developed(blur, 0.8),
              transition: { duration: FACE_OUT, ease: "easeInOut" },
            }
      }
      transition={
        reduced
          ? { duration: duration.swap, ease: ease.out }
          : {
              opacity: { duration: opening ? OPEN_IN : FACE_IN, delay: lag, ease: curve },
              filter: { duration: opening ? OPEN_SHARPEN : FACE_SHARPEN, delay: lag, ease: curve },
              scale: { duration: opening ? OPEN_DRIFT : FACE_DRIFT, delay: lag, ease: ease.smooth },
            }
      }
      style={{
        left: `${50 - ring.w / 2}%`,
        top: `${50 - ring.h / 2}%`,
        width: `${ring.w}%`,
        height: `${ring.h}%`,
        rotate: ring.tilt,
        x,
        y,
        zIndex: z,
      }}
      className="absolute will-change-[transform,filter]"
    >
      <motion.div
        style={reduced ? undefined : { filter: focus, scale: lens }}
        className="relative h-full w-full overflow-hidden rounded-xl bg-zinc-100 shadow-[0_28px_70px_-48px_rgba(15,23,42,0.55)] ring-1 ring-black/5 will-change-[transform,filter] dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
      >
        <motion.div
          style={reduced ? undefined : { x: slideX, y: slideY, scale: windowFor(ring, amount) }}
          className="absolute inset-0"
        >
          <motion.img
            src={image.src}
            alt={image.alt ?? ""}
            draggable={false}
            loading="eager"
            decoding="sync"
            initial={reduced ? false : { scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={reduced ? { duration: 0 } : { duration: opening ? OPEN_DRIFT : FACE_DRIFT, delay: lag, ease: ease.smooth }}
            ref={(el) => {
              if (el?.complete) setReady(true)
            }}
            onLoad={() => setReady(true)}
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden"
              setReady(true)
            }}
            style={face.focus ? { objectPosition: face.focus } : undefined}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
          />
        </motion.div>
      </motion.div>
    </motion.div>
  )
})

function ControlButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onPress}
      whileTap={{ scale: 0.92 }}
      transition={spring.press}
      className="relative flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-white text-zinc-600 shadow-[0_8px_18px_-10px_rgba(15,23,42,0.45)] ring-1 ring-black/10 transition-colors duration-150 before:absolute before:-inset-1.5 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/25 focus-visible:outline-none dark:bg-zinc-900 dark:text-zinc-400 dark:shadow-none dark:ring-white/12 dark:hover:text-zinc-100 dark:focus-visible:ring-white/30"
    >
      {children}
    </motion.button>
  )
}

BlurCollage.displayName = "BlurCollage"
