"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";

import { cn } from "@/lib/utils";

export type ScrollSettleItem = {
  src: string;
  alt?: string;
  aspect?: number;
};

export type ScrollSettleGalleryProps = {
  items?: ScrollSettleItem[];
  columns?: 2 | 3;
  travel?: number;
  tilt?: number;
  scrollContainer?: React.RefObject<HTMLElement | null>;
  className?: string;
};

const SETTLE = { stiffness: 60, damping: 18, mass: 1, restDelta: 0.0005 };

export const SCROLL_SETTLE_DEFAULT_ITEMS: ScrollSettleItem[] = [
  { src: "https://useplanes.com/images/1.webp", aspect: 4 / 5 },
  { src: "https://useplanes.com/images/2.webp", aspect: 3 / 4 },
  { src: "https://useplanes.com/images/3.webp", aspect: 1 },
  { src: "https://useplanes.com/images/4.webp", aspect: 1 },
  { src: "https://useplanes.com/images/5.webp", aspect: 4 / 5 },
  { src: "https://useplanes.com/images/6.webp", aspect: 3 / 4 },
  { src: "https://useplanes.com/images/7.webp", aspect: 3 / 4 },
  { src: "https://useplanes.com/images/8.webp", aspect: 1 },
  { src: "https://useplanes.com/images/9.webp", aspect: 4 / 5 },
  { src: "https://useplanes.com/images/10.webp", aspect: 3 / 4 },
  { src: "https://useplanes.com/images/11.webp", aspect: 3 / 4 },
  { src: "https://useplanes.com/images/12.webp", aspect: 3 / 4 },
];

function SettleCard({
  item,
  side,
  travel,
  tilt,
  reduced,
  scrollContainer,
}: {
  item: ScrollSettleItem;
  side: number;
  travel: number;
  tilt: number;
  reduced: boolean;
  scrollContainer?: React.RefObject<HTMLElement | null>;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, container: scrollContainer, offset: ["start end", "start 62%"] });
  const progress = useSpring(scrollYProgress, SETTLE);
  React.useEffect(() => {
    if (reduced) return;
    const id = requestAnimationFrame(() => progress.jump(scrollYProgress.get()));
    return () => cancelAnimationFrame(id);
  }, [reduced, progress, scrollYProgress]);
  const x = useTransform(progress, [0, 1], [`${side * travel * 100}%`, "0%"]);
  const y = useTransform(progress, [0, 1], [`${0.6 * travel * 100}%`, "0%"]);
  const rotate = useTransform(progress, [0, 1], [side * tilt, 0]);
  const rotateY = useTransform(progress, [0, 1], [-side * tilt * 3, 0]);
  const rotateX = useTransform(progress, [0, 1], [tilt * 2.5, 0]);
  const scale = useTransform(progress, [0, 1], [0.78, 1]);
  const opacity = useTransform(progress, [0.1, 0.6], [0, 1]);

  return (
    <motion.div
      ref={ref}
      style={reduced ? undefined : { x, y, rotate, rotateX, rotateY, scale, opacity }}
      className="overflow-hidden rounded-sm border border-black/10 bg-zinc-100 shadow-[0_20px_70px_-58px_rgba(15,23,42,0.32)] dark:border-white/10 dark:bg-zinc-900 dark:shadow-none"
    >
      <motion.img
        src={item.src}
        alt={item.alt ?? ""}
        loading="lazy"
        draggable={false}
        className="block w-full object-cover"
        style={{ aspectRatio: item.aspect ?? 4 / 5 }}
      />
    </motion.div>
  );
}

export function ScrollSettleGallery({
  items = SCROLL_SETTLE_DEFAULT_ITEMS,
  columns = 3,
  travel = 0.7,
  tilt = 6,
  scrollContainer,
  className,
}: ScrollSettleGalleryProps) {
  const reduced = !!useReducedMotion();
  const cols = Array.from({ length: columns }, (_, c) => items.filter((_, i) => i % columns === c));
  const sideOf = (c: number, row: number) =>
    c === 0 ? -1 : c === columns - 1 ? 1 : row % 2 === 0 ? -1 : 1;

  return (
    <section className={cn("w-full overflow-x-clip", className)}>
      <div className={cn("grid items-start gap-3 sm:gap-6", columns === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {cols.map((col, c) => (
          <div key={c} className={cn("flex flex-col gap-3 sm:gap-6")} style={{ perspective: 1400 }}>
            {col.map((item, row) => (
              <SettleCard
                key={`${item.src}-${row}`}
                item={item}
                side={sideOf(c, row)}
                travel={travel}
                tilt={tilt}
                reduced={reduced}
                scrollContainer={scrollContainer}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

ScrollSettleGallery.displayName = "ScrollSettleGallery";
