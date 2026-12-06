"use client";

import * as React from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";
import { useMediaQuery, useTimeouts } from "@/hooks/_hooks";
import { duration, ease, spring } from "@/lib/motion-tokens";

export type CurtainLink = { label: string; href?: string };
export type CurtainGroup = { label: string; links: CurtainLink[] };
export type CurtainSection = { id: string; label: string; href?: string; groups?: CurtainGroup[] };

export type CurtainNavProps = {
  logo?: React.ReactNode;
  logoHref?: string;
  sections?: CurtainSection[];
  actions?: React.ReactNode;
  /** Shown under the links in the phone menu, set large. */
  menuFooter?: React.ReactNode;
  menuLabel?: string;
  onOpenChange?: (open: boolean) => void;
  wideAt?: number;
  children?: React.ReactNode;
  className?: string;
  panelClassName?: string;
};

const ALL = "__all";
const STAR_SRC = "https://useplanes.com/images/star-mark.webp";
const CLOSE_DELAY = 140;
const VIEWPORT_CAP = 0.72;
const EASE_CSS = `cubic-bezier(${ease.out.join(",")})`;
const FOCUSABLE = "a[href],button:not([disabled]),[tabindex]:not([tabindex='-1'])";

const TRIGGER =
  "relative inline-flex h-11 shrink-0 items-center rounded-sm px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20";
const GROUP_LABEL = "text-[12px] text-zinc-400 dark:text-zinc-500";
const LEAD_LINK =
  "inline-flex text-[clamp(1.25rem,2.2vw,1.75rem)] leading-[1.25] font-semibold tracking-[-0.03em] text-zinc-900 transition-colors duration-150 outline-none hover:text-zinc-500 dark:hover:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:text-zinc-100 dark:focus-visible:ring-white/20";
const LIST_LINK =
  "inline-flex text-[13px] font-semibold tracking-[-0.01em] text-zinc-800 transition-colors duration-150 outline-none hover:text-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:text-zinc-200 dark:hover:text-zinc-400 dark:focus-visible:ring-white/20";

const DEFAULT_SECTIONS: CurtainSection[] = [
  {
    id: "product",
    label: "Product",
    groups: [
      {
        label: "Explore the product",
        links: [
          { label: "Overview" },
          { label: "Automations" },
          { label: "Integrations" },
          { label: "Analytics" },
          { label: "Workflows" },
          { label: "Templates" },
          { label: "Mobile app" },
          { label: "Security" },
        ],
      },
      {
        label: "Latest releases",
        links: [{ label: "Shared inboxes" }, { label: "Scheduling rules" }, { label: "Audit log" }, { label: "Mobile 2.0" }],
      },
      {
        label: "Solutions",
        links: [{ label: "Support teams" }, { label: "Engineering" }, { label: "Operations" }, { label: "Finance" }],
      },
    ],
  },
  {
    id: "developers",
    label: "Developers",
    groups: [
      {
        label: "Build on Acme",
        links: [
          { label: "Documentation" },
          { label: "API reference" },
          { label: "SDKs" },
          { label: "Command line" },
          { label: "Sandbox" },
          { label: "Examples" },
          { label: "Changelog" },
        ],
      },
      {
        label: "Guides",
        links: [{ label: "Quickstart" }, { label: "Webhooks" }, { label: "Rate limits" }, { label: "Migrating from v3" }],
      },
      {
        label: "Community",
        links: [{ label: "Forum" }, { label: "Open source" }, { label: "Events" }, { label: "Status" }],
      },
    ],
  },
  {
    id: "company",
    label: "Company",
    groups: [
      {
        label: "About us",
        links: [
          { label: "Our story" },
          { label: "Careers" },
          { label: "Customers" },
          { label: "Leadership" },
          { label: "Investors" },
          { label: "Press" },
          { label: "Contact" },
        ],
      },
      {
        label: "Writing",
        links: [{ label: "Engineering blog" }, { label: "Field notes" }, { label: "Release notes" }],
      },
      {
        label: "Legal",
        links: [{ label: "Privacy policy" }, { label: "Terms of service" }, { label: "Data processing" }, { label: "Accessibility" }],
      },
    ],
  },
  {
    id: "pricing",
    label: "Pricing",
    groups: [
      {
        label: "Plans",
        links: [
          { label: "Free" },
          { label: "Starter" },
          { label: "Pro" },
          { label: "Team" },
          { label: "Business" },
          { label: "Enterprise" },
          { label: "Education" },
        ],
      },
      {
        label: "Compare",
        links: [{ label: "Compare plans" }, { label: "Feature matrix" }, { label: "Cost calculator" }, { label: "Switching to Acme" }],
      },
      {
        label: "Billing",
        links: [{ label: "Billing FAQ" }, { label: "Invoices and receipts" }, { label: "Student discount" }, { label: "Nonprofit discount" }],
      },
    ],
  },
];

function StarMark() {
  const [failed, setFailed] = React.useState(false);
  if (failed) {
    return (
      <svg role="img" aria-label="Acme" viewBox="0 0 20 20" className="size-6" fill="currentColor">
        <path d="M10 1.5C10.6 6.4 13.6 9.4 18.5 10c-4.9.6-7.9 3.6-8.5 8.5-.6-4.9-3.6-7.9-8.5-8.5C6.4 9.4 9.4 6.4 10 1.5Z" />
      </svg>
    );
  }
  return (
    <img
      src={STAR_SRC}
      alt="Acme"
      width={28}
      height={28}
      draggable={false}
      onError={() => setFailed(true)}
      className="size-7 select-none"
    />
  );
}

function DefaultActions() {
  return (
    <a
      href="#"
      className="-mr-3.5 inline-flex h-11 shrink-0 items-center rounded-sm px-3.5 text-[13px] font-medium whitespace-nowrap text-zinc-500 transition-colors duration-150 outline-none hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900/15 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:ring-white/20"
    >
      Get started
    </a>
  );
}

const BIG_LINK =
  "flex w-full items-center gap-3 py-1.5 text-left text-[clamp(1.75rem,8vw,2.25rem)] leading-[1.15] font-medium tracking-[-0.035em] outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20";

function MobileMenu({ sections, footer, reduced }: { sections: CurtainSection[]; footer: React.ReactNode; reduced: boolean }) {
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const rise = (i: number) =>
    reduced
      ? { initial: false as const }
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.06 + Math.min(i, 6) * 0.035, duration: duration.enter, ease: ease.out },
        };
  return (
    <div>
      <ul>
        {sections.map((section, i) => {
          const links = section.groups?.flatMap((g) => g.links) ?? [];
          const isOpen = expanded === section.id;
          return (
            <motion.li key={section.id} {...rise(i)}>
              {links.length ? (
                <>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : section.id)}
                    className={cn(BIG_LINK, "justify-between text-zinc-900 dark:text-zinc-100")}
                  >
                    {section.label}
                    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-4 text-zinc-400 transition-transform duration-200", isOpen && "rotate-45")} style={{ transitionTimingFunction: EASE_CSS }} fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M8 3v10M3 8h10" />
                    </svg>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0, transition: { duration: duration.exit, ease: ease.out } }}
                        transition={reduced ? { duration: 0 } : spring.flow}
                        className="grid overflow-hidden"
                      >
                        {links.map((link) => (
                          <li key={link.label}>
                            <a href={link.href ?? "#"} className="block py-1.5 text-[17px] text-zinc-500 outline-none hover:text-zinc-900 focus-visible:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:text-zinc-100">
                              {link.label}
                            </a>
                          </li>
                        ))}
                        <li aria-hidden className="h-3" />
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <a href={section.href ?? "#"} className={cn(BIG_LINK, "text-zinc-900 dark:text-zinc-100")}>
                  {section.label}
                </a>
              )}
            </motion.li>
          );
        })}
      </ul>
      {footer ? (
        <motion.div {...rise(sections.length)} className="mt-8 border-t border-black/8 pt-8 dark:border-white/10">
          {footer}
        </motion.div>
      ) : null}
    </div>
  );
}

function LinkList({ group, lead }: { group: CurtainGroup; lead: boolean }) {
  return (
    <div className="min-w-0">
      <p data-rise className={GROUP_LABEL}>
        {group.label}
      </p>
      <ul className={cn("mt-4 grid", lead ? "gap-1" : "gap-2")}>
        {group.links.map((link) => (
          <li key={link.label} data-rise>
            <a href={link.href ?? "#"} className={lead ? LEAD_LINK : LIST_LINK}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionBlock({ section, play }: { section: CurtainSection; play: boolean }) {
  const root = React.useRef<HTMLDivElement>(null);
  const groups = section.groups ?? [];

  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el || !play) return;
    const animations = Array.from(el.children).flatMap((column, c) =>
      Array.from(column.querySelectorAll<HTMLElement>("[data-rise]")).map((node, i) =>
        node.animate(
          [
            { opacity: 0, transform: "translateY(14px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 600, delay: 120 + c * 70 + Math.min(i, 8) * 40, easing: EASE_CSS, fill: "backwards" },
        ),
      ),
    );
    return () => animations.forEach((a) => a.cancel());
  }, [play]);

  if (!groups.length) return null;
  return (
    <div ref={root} className="flex flex-wrap gap-x-16 gap-y-10 lg:gap-x-20">
      {groups.map((group, i) => (
        <LinkList key={group.label} group={group} lead={i === 0} />
      ))}
    </div>
  );
}

export function CurtainNav({
  logo = <StarMark />,
  logoHref = "#",
  sections = DEFAULT_SECTIONS,
  actions = <DefaultActions />,
  menuFooter,
  menuLabel = "Menu",
  onOpenChange,
  wideAt = 880,
  children,
  className,
  panelClassName,
}: CurtainNavProps) {
  const reduced = !!useReducedMotion();
  const wide = useMediaQuery(`(min-width: ${wideAt}px)`, true);
  const [active, setActive] = React.useState<string | null>(null);
  const height = useMotionValue(0);
  const settled = React.useRef(false);
  const [capped, setCapped] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const headerRef = React.useRef<HTMLElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const { set, clear } = useTimeouts();
  const railId = React.useId();
  const panelId = `${railId}-panel`;

  const menus = React.useMemo(() => sections.filter((s) => (s.groups?.length ?? 0) > 0), [sections]);
  const current = menus.find((s) => s.id === active) ?? null;
  const open = active !== null;
  const openChange = React.useRef(onOpenChange);
  React.useEffect(() => {
    openChange.current = onOpenChange;
  });
  const lastOpen = React.useRef(open);
  const hoverOpened = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (lastOpen.current === open) return;
    lastOpen.current = open;
    openChange.current?.(open);
  }, [open]);
  const [prevActive, setPrevActive] = React.useState(active);
  const [intro, setIntro] = React.useState<string | null>(null);
  if (prevActive !== active) {
    setPrevActive(active);
    setIntro(prevActive === null ? active : null);
  }

  React.useEffect(() => {
    setActive((a) => (a === null ? null : wide ? (a === ALL ? null : a) : ALL));
  }, [wide]);

  React.useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || !open) return;
    const apply = (h: number) => {
      if (!settled.current || reduced) {
        height.jump(h);
        settled.current = true;
      } else {
        animate(height, h, spring.flow);
      }
    };
    const measure = () => {
      const next = el.scrollHeight;
      if (!wide) {
        const barBottom = headerRef.current?.firstElementChild?.getBoundingClientRect().bottom ?? 64;
        const fill = Math.max(window.innerHeight - barBottom, 0);
        setCapped(next > fill);
        apply(fill);
        return;
      }
      const cap = window.innerHeight * VIEWPORT_CAP;
      setCapped(next > cap);
      apply(Math.min(next, cap));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, active, wide, height, reduced]);

  React.useEffect(() => {
    if (!open) settled.current = false;
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing) return;
      if (headerRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      setActive(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setActive(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const toggle = (id: string, el: HTMLButtonElement) => {
    clear();
    hoverOpened.current = null;
    triggerRef.current = el;
    setActive((a) => (a === id ? null : id));
  };

  const intoPanel = () => contentRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

  const rendered = current ? [current] : [];

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate", className)}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            key="scrim"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: duration.exit, ease: ease.out } }}
            transition={reduced ? { duration: 0 } : { duration: 0.35, ease: ease.out }}
            onPointerDown={() => setActive(null)}
            className="absolute inset-0 z-20 bg-white/40 backdrop-blur-[28px] dark:bg-black/55"
          />
        )}
      </AnimatePresence>

      <header
        ref={headerRef}
        className="sticky top-0 z-30"
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse" || !wide) return;
          clear();
          set(() => {
            hoverOpened.current = null;
            setActive(null);
          }, CLOSE_DELAY);
        }}
        onPointerEnter={clear}
      >
        <div
          className={cn(
            "transition-colors duration-300",
            open
              ? "bg-white dark:bg-zinc-950"
              : "bg-white/80 backdrop-blur-xl backdrop-saturate-150 dark:bg-zinc-950/75",
          )}
        >
          <div className="mx-auto flex h-[72px] w-full max-w-[1200px] items-center gap-1 px-4 sm:px-6 lg:px-8">
            <a
              href={logoHref}
              className="mr-2 flex h-11 shrink-0 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20"
            >
              {logo}
            </a>

            <nav aria-label="Main" className="relative flex min-w-0 items-center gap-1">
              {wide ? (
                sections.map((section) => {
                  const isMenu = (section.groups?.length ?? 0) > 0;
                  const isActive = section.id === active;
                  if (!isMenu) {
                    return (
                      <a
                        key={section.id}
                        href={section.href ?? "#"}
                        className={cn(TRIGGER, "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100")}
                      >
                        {section.label}
                      </a>
                    );
                  }
                  return (
                    <button
                      key={section.id}
                      type="button"
                      aria-expanded={isActive}
                      aria-controls={isActive ? panelId : undefined}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "mouse") return;
                        clear();
                        hoverOpened.current = section.id;
                        triggerRef.current = e.currentTarget;
                        setActive(section.id);
                      }}
                      onClick={(e) => {
                        if (e.detail > 0 && hoverOpened.current === section.id) {
                          hoverOpened.current = null;
                          return;
                        }
                        toggle(section.id, e.currentTarget);
                      }}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowDown") return;
                        e.preventDefault();
                        if (isActive) intoPanel();
                        else toggle(section.id, e.currentTarget);
                      }}
                      className={cn(
                        TRIGGER,
                        isActive
                          ? "text-zinc-900 dark:text-zinc-100"
                          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
                      )}
                    >
                      {section.label}
                    </button>
                  );
                })
              ) : null}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              {actions}
              {!wide && (
                <button
                  type="button"
                  aria-label={menuLabel}
                  aria-expanded={open}
                  aria-controls={open ? panelId : undefined}
                  onClick={(e) => toggle(ALL, e.currentTarget)}
                  className="relative -mr-2 ml-1 inline-flex size-9 items-center justify-center rounded-full text-zinc-900 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:text-zinc-100 dark:focus-visible:ring-white/20"
                >
                  {[-1, 1].map((dir) => (
                    <span
                      key={dir}
                      aria-hidden
                      className="absolute h-[1.5px] w-[18px] rounded-full bg-current transition-transform duration-300"
                      style={{
                        transitionTimingFunction: EASE_CSS,
                        transform: open ? `rotate(${dir * 45}deg)` : `translateY(${dir * 3.5}px)`,
                      }}
                    />
                  ))}
                </button>
              )}
            </div>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="curtain"
              id={panelId}
              style={{ height }}
              className={cn("absolute inset-x-0 top-full overflow-hidden", panelClassName)}
            >
              <motion.div
                aria-hidden
                initial={reduced ? { opacity: 0 } : { scaleY: 0 }}
                animate={{ opacity: 1, scaleY: 1 }}
                exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { scaleY: 0, transition: { duration: 0.3, ease: ease.out } }}
                transition={reduced ? { duration: 0 } : { duration: 0.6, ease: ease.out }}
                className="absolute inset-0 origin-top bg-white will-change-transform dark:bg-zinc-950"
              />
              <motion.div
                exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.14, ease: ease.out } }}
                className={cn("relative h-full", capped && "overflow-y-auto overscroll-contain")}
              >
                <div ref={contentRef} className={cn("mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8", wide ? "py-10 sm:py-12" : "pt-4 pb-10")}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={active}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: duration.exit, ease: ease.out } }}
                      transition={reduced ? { duration: 0 } : { duration: duration.enter, ease: ease.out }}
                      className="grid gap-10"
                    >
                      {active === ALL ? (
                        <MobileMenu sections={sections} footer={menuFooter} reduced={reduced} />
                      ) : (
                        rendered.map((section) => <SectionBlock key={section.id} section={section} play={!reduced && section.id === intro} />)
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {children}
    </div>
  );
}

CurtainNav.displayName = "CurtainNav";
