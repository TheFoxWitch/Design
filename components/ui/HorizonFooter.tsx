"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export type HorizonFooterSocial = {
  label: string;
  href: string;
  /** Overrides the built-in glyph. Without it, X, GitHub, LinkedIn and Instagram are matched by label. */
  icon?: React.ReactNode;
};

export type HorizonFooterProps = {
  heading?: string;
  socials?: HorizonFooterSocial[];
  image?: string;
  className?: string;
};

const HOSTED_IMAGE = "https://useplanes.com/images/pyramids.webp";
const LOCAL_IMAGE = "/images/pyramids.webp";

const DEFAULT_SOCIALS: HorizonFooterSocial[] = [
  { label: "X", href: "#" },
  { label: "GitHub", href: "#" },
  { label: "LinkedIn", href: "#" },
  { label: "Instagram", href: "#" },
];

export function HorizonFooter({
  heading = "Built to outlast the scroll.",
  socials = DEFAULT_SOCIALS,
  image = HOSTED_IMAGE,
  className,
}: HorizonFooterProps) {
  return (
    <footer
      className={cn(
        "@container relative flex w-full flex-col overflow-hidden bg-white pt-8 text-zinc-900 sm:pt-10 dark:bg-black dark:text-zinc-100",
        className,
      )}
    >
      <div className="relative z-10 mx-auto w-full max-w-[1920px] px-5 sm:px-8 lg:px-12">
        <h2 className="-ml-[0.04em] max-w-[10em] text-[clamp(2.25rem,4cqw,4rem)] leading-[1.02] font-medium tracking-[-0.04em] text-balance">
          {heading}
        </h2>
        <nav aria-label="Social" className="mt-6">
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {socials.map((social) => (
              <li key={social.label} className="flex">
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={social.label}
                  title={social.label}
                  className="relative inline-flex size-5 items-center justify-center rounded-sm text-zinc-500 transition-colors duration-150 outline-none after:absolute after:-inset-2 after:content-[''] hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/15 motion-reduce:transition-none dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:ring-white/20"
                >
                  {social.icon ?? ICONS[social.label.toLowerCase()] ?? <LinkIcon />}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div
        aria-hidden
        className="pointer-events-none mt-12 aspect-[2/1] w-full overflow-hidden select-none sm:mt-16 sm:aspect-[3200/876] lg:-mt-[7cqw] dark:brightness-[0.82]"
      >
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="sync"
          draggable={false}
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src === HOSTED_IMAGE) img.src = LOCAL_IMAGE;
            else img.style.visibility = "hidden";
          }}
          className="h-full w-full object-cover object-[62%_100%]"
        />
      </div>
    </footer>
  );
}

HorizonFooter.displayName = "HorizonFooter";

const glyph = { viewBox: "0 0 24 24", "aria-hidden": true, className: "size-5" } as const;

const ICONS: Record<string, React.ReactNode> = {
  x: (
    <svg {...glyph} viewBox="1.25 1.25 21.5 21.5" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  ),
  github: (
    <svg {...glyph} fill="currentColor">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  ),
  linkedin: (
    <svg {...glyph} fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z" />
    </svg>
  ),
  instagram: (
    <svg {...glyph} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="1" y="1" width="22" height="22" rx="6.5" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="18.4" cy="5.6" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  ),
};

function LinkIcon() {
  return (
    <svg {...glyph} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
    </svg>
  );
}
