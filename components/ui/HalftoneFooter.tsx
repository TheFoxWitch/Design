"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type HalftoneFooterLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type HalftoneFooterProps = {
  brand?: { name: string; href?: string; logo?: React.ReactNode };
  tagline?: string;
  socials?: HalftoneFooterLink[];
  links?: HalftoneFooterLink[];
  copyright?: string;
  wordmark?: string;
  accent?: string;
  year?: number;
  className?: string;
};

const BREATHE_DURATION = 7;

const VB_W = 1000;
const DRAW_H = 232;
const VB_H = 206;
const DOT_GRID = 10;
const DOT_RADIUS = 1.7;

const DEFAULT_SOCIALS: HalftoneFooterLink[] = [
  { label: "X", href: "https://x.com", external: true },
  { label: "GitHub", href: "https://github.com", external: true },
  { label: "hello@example.com", href: "mailto:hello@example.com" },
];

const DEFAULT_LINKS: HalftoneFooterLink[] = [
  { label: "About", href: "#" },
  { label: "Contact", href: "#" },
  { label: "Privacy", href: "#" },
];

function glow(accent: string, inner: number, outer: number, a1: number, a2: number) {
  return `drop-shadow(0 0 ${inner}px color-mix(in srgb, ${accent} calc(${a1}% * var(--hf-glow, 1)), transparent)) drop-shadow(0 0 ${outer}px color-mix(in srgb, ${accent} calc(${a2}% * var(--hf-glow, 1)), transparent))`;
}

function FooterLink({ link, className }: { link: HalftoneFooterLink; className: string }) {
  return (
    <a
      href={link.href}
      className={className}
      {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {link.label}
    </a>
  );
}

function Wordmark({ text, accent, reduced }: { text: string; accent: string; reduced: boolean }) {
  const svg = React.useRef<SVGSVGElement>(null);
  const [scale, setScale] = React.useState(1);
  const uid = React.useId().replace(/:/g, "");
  const animName = `hf-breathe-${uid}`;
  const dotsId = `${uid}-dots`;

  React.useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (w > 0) setScale(VB_W / w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const grid = DOT_GRID * scale;

  return (
    <div aria-hidden="true" className="mt-10 select-none overflow-hidden">
      <style>{`@keyframes ${animName}{0%,100%{filter:${glow(accent, 10, 30, 55, 28)}}50%{filter:${glow(accent, 16, 52, 80, 45)}}}`}</style>
      <svg
        ref={svg}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="block w-full opacity-90 [--hf-glow:0.4] dark:opacity-[0.62] dark:[--hf-glow:1]"
        style={{
          filter: glow(accent, 10, 34, 60, 34),
          animation: reduced ? undefined : `${animName} ${BREATHE_DURATION}s ease-in-out infinite`,
          willChange: reduced ? undefined : "filter",
        }}
      >
        <defs>
          <pattern id={dotsId} patternUnits="userSpaceOnUse" width={grid} height={grid}>
            <circle cx={grid / 2} cy={grid / 2} r={DOT_RADIUS * scale} fill={accent} />
          </pattern>
        </defs>
        <text
          x={VB_W / 2}
          y={DRAW_H - 4}
          textAnchor="middle"
          textLength={VB_W}
          lengthAdjust="spacingAndGlyphs"
          fill={`url(#${dotsId})`}
          style={{ fontWeight: 700, fontSize: 262, letterSpacing: "-0.04em" }}
        >
          {text}
        </text>
      </svg>
    </div>
  );
}

export function HalftoneFooter({
  brand = { name: "Acme", href: "#" },
  tagline = "The lightest way to ship your next idea.",
  socials = DEFAULT_SOCIALS,
  links = DEFAULT_LINKS,
  copyright,
  wordmark,
  accent = "#4087f7",
  year,
  className,
}: HalftoneFooterProps) {
  const reduced = !!useReducedMotion();
  const shownYear = year ?? new Date().getFullYear();

  const linkClass =
    "rounded-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500";

  return (
    <footer
      className={cn("relative w-full overflow-hidden bg-white px-5 pt-12 text-zinc-900 sm:px-8 dark:bg-zinc-950 dark:text-white", className)}
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col items-start gap-2">
            <a
              href={brand.href ?? "#"}
              className={cn(linkClass, "flex items-center gap-2.5 text-[14px] font-semibold text-zinc-900 dark:text-white")}
            >
              {brand.logo ?? (
                <span
                  aria-hidden="true"
                  className="block size-[22px] shrink-0 rounded-[6px]"
                  style={{ background: accent }}
                />
              )}
              {brand.name}
            </a>
            <p className="max-w-[36ch] text-[13px] leading-5 text-pretty text-zinc-500 dark:text-zinc-400">{tagline}</p>
          </div>
          {links.length > 0 && (
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-zinc-600 sm:pt-0.5 dark:text-zinc-400">
                {links.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} className={cn(linkClass, "hover:text-zinc-900 dark:hover:text-white")} />
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-zinc-100 pt-5 text-[12px] sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/80">
          <p suppressHydrationWarning className="text-zinc-400 dark:text-zinc-500">
            {copyright ?? `© ${shownYear} ${brand.name}`}
          </p>
          {socials.length > 0 && (
            <nav aria-label="Social">
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-zinc-500 dark:text-zinc-400">
                {socials.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} className={cn(linkClass, "hover:text-zinc-900 dark:hover:text-white")} />
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
      <Wordmark text={wordmark ?? brand.name.toUpperCase()} accent={accent} reduced={reduced} />
    </footer>
  );
}

HalftoneFooter.displayName = "HalftoneFooter";
