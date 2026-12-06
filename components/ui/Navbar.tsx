"use client";

import * as React from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { useMediaQuery, useTimeouts } from "@/hooks/_hooks";
import { duration, ease, spring, stagger } from "@/lib/motion-tokens";

export type NavLink = { label: string; href: string; active?: boolean };
export type NavDropdown = { label: string; content: React.ReactNode };
export type NavItem = NavLink | NavDropdown;

export type NavbarProps = {
  logo?: React.ReactNode;
  logoHref?: string;
  items?: NavItem[];
  actions?: React.ReactNode;
  mobileAction?: React.ReactNode;
  banner?: React.ReactNode;
  variant?: "bar" | "floating";
  align?: "start" | "center";
  sticky?: boolean;
  hideOnScroll?: boolean;
  skipHref?: string;
  skipLabel?: string;
  openLabel?: string;
  closeLabel?: string;
  scrollContainer?: React.RefObject<HTMLElement | null>;
  className?: string;
};

const DESKTOP_AT = 880;
const SCROLLED_AT = 8;
const HIDE_AT = 64;
const CLOSE_DELAY = 140;
const EDGE = 8;
const FOCUSABLE = "a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex='-1'])";
const EASE_CSS = `cubic-bezier(${ease.out.join(",")})`;

const PRIMARY =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-zinc-900 whitespace-nowrap px-3.5 text-[13px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] transition-colors duration-150 outline-none hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300 dark:focus-visible:ring-white/20";
const GHOST =
  "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[13px] font-medium whitespace-nowrap text-zinc-600 transition-colors duration-150 outline-none hover:bg-zinc-900/5 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100 dark:focus-visible:ring-white/20";

const DEFAULT_PRODUCT = [
  {
    label: "Overview",
    href: "#",
    description: "See everything your team is working on in one place.",
  },
  {
    label: "Automations",
    href: "#",
    description: "Set up rules once and let the busywork run itself.",
  },
  {
    label: "Integrations",
    href: "#",
    description: "Connect the tools your team already uses.",
  },
  {
    label: "Analytics",
    href: "#",
    description: "Understand what is working and what is not.",
  },
];

function AcmeLogo() {
  return (
    <span className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-zinc-900 dark:text-zinc-100">
      <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="currentColor">
        <path d="M10 2 18 17H2L10 2Zm0 5.4L6.1 14.6h7.8L10 7.4Z" />
      </svg>
      Acme
    </span>
  );
}

function ProductMenu() {
  return (
    <ul className="grid gap-0.5 p-1.5 sm:w-[460px] sm:grid-cols-2">
      {DEFAULT_PRODUCT.map((link) => (
        <li key={link.label}>
          <a
            href={link.href}
            className="block rounded-lg px-3 py-2.5 outline-none transition-colors duration-150 hover:bg-zinc-100/80 focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:hover:bg-white/5 dark:focus-visible:ring-white/20"
          >
            <span className="block text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{link.label}</span>
            <span className="mt-0.5 block text-[12px] leading-5 text-zinc-500 dark:text-zinc-400">{link.description}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const DEFAULT_ITEMS: NavItem[] = [
  { label: "Product", content: <ProductMenu /> },
  { label: "Pricing", href: "#" },
  { label: "Customers", href: "#" },
  { label: "Changelog", href: "#" },
  { label: "Docs", href: "#" },
];

const DEFAULT_ACTIONS = (
  <>
    <a href="#" className={GHOST}>
      Log in
    </a>
    <a href="#" className={cn(PRIMARY, "group")}>
      Get started
      <ArrowRight aria-hidden className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
    </a>
  </>
);

const DEFAULT_MOBILE_ACTION = (
  <a href="#" className={PRIMARY}>
    Get started
  </a>
);

const isDropdown = (item: NavItem): item is NavDropdown => "content" in item;

export function Navbar({
  logo = <AcmeLogo />,
  logoHref = "#",
  items = DEFAULT_ITEMS,
  actions = DEFAULT_ACTIONS,
  mobileAction = DEFAULT_MOBILE_ACTION,
  banner,
  variant = "bar",
  align = "start",
  sticky = true,
  hideOnScroll = false,
  skipHref = "#content",
  skipLabel = "Skip to content",
  openLabel = "Open menu",
  closeLabel = "Close menu",
  scrollContainer,
  className,
}: NavbarProps) {
  const reduced = !!useReducedMotion();
  const [desktop, setDesktop] = React.useState(true);
  const canHover = useMediaQuery("(hover: hover) and (pointer: fine)", true);
  const id = React.useId();
  const header = React.useRef<HTMLElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const toggle = React.useRef<HTMLButtonElement>(null);
  const focusInside = React.useRef(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  const [menuH, setMenuH] = React.useState("calc(100dvh - 56px)");

  const { scrollY } = useScroll({ container: scrollContainer });
  React.useEffect(() => setScrolled(scrollY.get() > SCROLLED_AT), [scrollY]);
  const flags = React.useRef({ scrolled: false, hidden: false });
  flags.current.hidden = hidden;
  useMotionValueEvent(scrollY, "change", (y) => {
    const isScrolled = y > SCROLLED_AT;
    if (isScrolled !== flags.current.scrolled) {
      flags.current.scrolled = isScrolled;
      setScrolled(isScrolled);
    }
    if (!hideOnScroll || reduced || !sticky) return;
    const prev = scrollY.getPrevious() ?? 0;
    if (menu || focusInside.current) return;
    const next = y > prev && y > HIDE_AT ? true : y < prev ? false : flags.current.hidden;
    if (next !== flags.current.hidden) {
      flags.current.hidden = next;
      setHidden(next);
    }
  });

  React.useLayoutEffect(() => {
    const el = header.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setDesktop(entry.contentRect.width >= DESKTOP_AT));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    if (desktop) setMenu(false);
  }, [desktop]);

  React.useEffect(() => {
    if (!menu) return;
    const el = header.current;
    if (!el) return;
    const scroller = scrollContainer?.current ?? null;
    const floatingGap = variant === "floating" ? 8 : 0;
    const top = el.getBoundingClientRect().bottom + floatingGap;
    const inset = top + floatingGap;
    setMenuH(scroller ? `${scroller.getBoundingClientRect().bottom - inset}px` : `calc(100dvh - ${inset}px)`);
    const siblings = Array.from(el.parentElement?.children ?? []).filter((n) => n !== el && !n.hasAttribute("inert"));
    siblings.forEach((n) => n.setAttribute("inert", ""));
    const lock = scroller ?? document.body;
    const overflow = lock.style.overflow;
    lock.style.overflow = "hidden";
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    const raf = requestAnimationFrame(() => first?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenu(false);
        toggle.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const nodes = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null);
      if (!nodes.length) return;
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === firstNode) {
        e.preventDefault();
        lastNode.focus();
      } else if (!e.shiftKey && document.activeElement === lastNode) {
        e.preventDefault();
        firstNode.focus();
      }
    };
    const close = () => setMenu(false);
    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", close);
    return () => {
      cancelAnimationFrame(raf);
      siblings.forEach((n) => n.removeAttribute("inert"));
      lock.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", close);
    };
  }, [menu, scrollContainer, variant]);

  const floating = variant === "floating";
  const lifted = scrolled || menu;
  const panelId = `${id}-menu`;

  return (
    <motion.header
      ref={header}
      initial={false}
      animate={{ y: hidden ? "-100%" : "0%" }}
      transition={reduced ? { duration: 0 } : { duration: duration.swap, ease: ease.out }}
      onFocusCapture={() => {
        focusInside.current = true;
        setHidden(false);
      }}
      onBlurCapture={(e) => {
        if (!header.current?.contains(e.relatedTarget as Node)) focusInside.current = false;
      }}
      className={cn("relative z-40 w-full", sticky && "sticky top-0", floating && "px-3 sm:px-4", floating && lifted && "pt-2", className)}
    >
      <a
        href={skipHref}
        className="sr-only z-50 rounded-md bg-zinc-900 px-3 py-2 text-[13px] font-medium text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {skipLabel}
      </a>
      {banner}
      <motion.div
        layout={floating && !reduced}
        transition={reduced ? { duration: 0 } : spring.layout}
        animate={{ borderRadius: floating && lifted ? 32 : 0 }}
        style={{ transitionTimingFunction: EASE_CSS }}
        className={cn(
          "mx-auto border transition-[background-color,border-color,box-shadow] duration-200",
          floating ? (lifted && align !== "center" ? "w-fit max-w-full" : "w-full max-w-[1200px]") : "w-full max-w-none",
          lifted
            ? "border-black/5 bg-white backdrop-blur-md backdrop-saturate-150 supports-[backdrop-filter]:bg-white/70 dark:border-white/10 dark:bg-zinc-950 dark:supports-[backdrop-filter]:bg-zinc-950/70 [@media(prefers-reduced-transparency:reduce)]:bg-white dark:[@media(prefers-reduced-transparency:reduce)]:bg-zinc-950"
            : "border-transparent bg-transparent",
          floating && lifted && "shadow-[0_12px_40px_-12px_rgba(15,23,42,0.18),0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)]",
          !floating && "border-x-0 border-t-0",
        )}
      >
        <motion.div
          layout={floating && !reduced}
          transition={reduced ? { duration: 0 } : spring.layout}
          className={cn("relative mx-auto flex w-full items-center gap-2", desktop ? "h-16" : "h-14", floating ? cn("px-3 sm:px-4", desktop && "gap-6") : "max-w-[1200px] px-4 sm:px-6")}
        >
          <a
            href={logoHref}
            className="flex shrink-0 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20"
          >
            {logo}
          </a>

          <DesktopNav items={items} align={align} canHover={canHover} reduced={reduced} desktop={desktop} />

          <div className={cn("items-center gap-1", desktop ? "flex" : "hidden", align === "start" && "ml-auto")}>{actions}</div>

          <div className={cn("ml-auto items-center gap-2", desktop ? "hidden" : "flex")}>
            <span className="hidden min-[360px]:inline-flex">{mobileAction}</span>
            <button
              ref={toggle}
              type="button"
              aria-expanded={menu}
              aria-controls={menu && !desktop ? panelId : undefined}
              aria-label={menu ? closeLabel : openLabel}
              onClick={() => setMenu((m) => !m)}
              className="relative -mr-2 flex size-11 items-center justify-center rounded-md text-zinc-900 outline-none select-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:text-zinc-100 dark:focus-visible:ring-white/20 [-webkit-tap-highlight-color:transparent]"
            >
              <span aria-hidden className="relative block h-3 w-[18px]">
                {[0, 1].map((i) => (
                  <motion.span
                    key={i}
                    initial={false}
                    animate={menu ? { y: 0, rotate: i ? -45 : 45 } : { y: i ? 5 : -5, rotate: 0 }}
                    transition={reduced ? { duration: 0 } : { duration: duration.swap, ease: ease.out }}
                    className="absolute top-1/2 left-0 h-[1.5px] w-full -translate-y-1/2 rounded-full bg-current"
                  />
                ))}
              </span>
            </button>
          </div>
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {menu && !desktop ? (
          <motion.nav
            key="menu"
            ref={panel}
            id={panelId}
            aria-label="Main"
            initial={reduced ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }}
            exit={{
              opacity: 0,
              transition: { duration: duration.exit, ease: ease.out },
            }}
            transition={reduced ? { duration: duration.exit } : { duration: 0.28, ease: ease.out }}
            style={{ height: menuH }}
            className={cn(
              "absolute inset-x-0 top-full flex flex-col border-t border-zinc-100 bg-white dark:border-zinc-800 dark:bg-zinc-950",
              floating && "mx-3 mt-2 rounded-2xl border sm:mx-4",
            )}
          >
            <ul className="flex-1 overflow-y-auto overscroll-contain px-2 pt-2">
              {items.map((item, i) => (
                <motion.li
                  key={`${item.label}-${i}`}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          delay: Math.min(i, 5) * stagger.list,
                          duration: duration.enter,
                          ease: ease.out,
                        }
                  }
                >
                  {isDropdown(item) ? (
                    <MobileDisclosure item={item} reduced={reduced} />
                  ) : (
                    <a
                      href={item.href}
                      aria-current={item.active ? "page" : undefined}
                      onClick={() => setMenu(false)}
                      className={cn(
                        "flex min-h-12 items-center rounded-xl px-3 py-2 text-[18px] font-medium wrap-break-word outline-none transition-colors duration-150 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20",
                        item.active
                          ? "bg-zinc-900/8 text-zinc-900 dark:bg-zinc-100/8 dark:text-zinc-100"
                          : "text-zinc-700 hover:bg-zinc-100/80 dark:text-zinc-300 dark:hover:bg-white/5",
                      )}
                    >
                      {item.label}
                    </a>
                  )}
                </motion.li>
              ))}
            </ul>
            <div className="grid auto-cols-fr grid-flow-col gap-2 border-t border-zinc-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-zinc-800 [&>*]:h-11 [&>*]:w-full [&>*]:justify-center [&>*]:text-[15px] [&>*:not(:last-child)]:border [&>*:not(:last-child)]:border-zinc-200 [&>*:not(:last-child)]:text-zinc-900 dark:[&>*:not(:last-child)]:border-zinc-800 dark:[&>*:not(:last-child)]:text-zinc-100">
              {actions}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}

function DesktopNav({
  items,
  align,
  canHover,
  reduced,
  desktop,
}: {
  items: NavItem[];
  align: "start" | "center";
  canHover: boolean;
  reduced: boolean;
  desktop: boolean;
}) {
  const id = React.useId();
  const timers = useTimeouts();
  const nav = React.useRef<HTMLElement>(null);
  const triggers = React.useRef<(HTMLElement | null)[]>([]);
  const content = React.useRef<HTMLDivElement>(null);
  const [hover, setHover] = React.useState<number | null>(null);
  const [open, setOpen] = React.useState<number | null>(null);
  const [x, setX] = React.useState(0);
  const pointer = React.useRef("");
  const pill = hover ?? open;

  const show = (i: number) => {
    timers.clear();
    setOpen(i);
  };
  const hide = React.useCallback(() => {
    timers.clear();
    setOpen(null);
  }, [timers]);
  const hideSoon = () => {
    timers.clear();
    timers.set(() => setOpen(null), CLOSE_DELAY);
  };

  React.useEffect(() => {
    if (!desktop) hide();
  }, [desktop, hide]);

  React.useLayoutEffect(() => {
    if (open === null) return;
    const root = nav.current?.parentElement;
    const trigger = triggers.current[open];
    const el = content.current;
    if (!root || !trigger || !el) return;
    const r = root.getBoundingClientRect();
    const t = trigger.getBoundingClientRect();
    const w = el.offsetWidth;
    if (w === 0) return;
    const want = t.left - r.left + t.width / 2 - w / 2;
    setX(Math.max(EDGE, Math.min(want, r.width - w - EDGE)));
  }, [open]);

  const within = React.useCallback(
    (node: EventTarget | null) => !!node && (!!nav.current?.contains(node as Node) || !!content.current?.contains(node as Node)),
    [],
  );

  React.useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (within(document.activeElement)) triggers.current[open]?.focus();
      hide();
    };
    const onDown = (e: PointerEvent) => {
      if (!within(e.target)) hide();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, hide, within]);

  const current = open !== null ? items[open] : null;
  const panelId = `${id}-panel`;
  const link =
    "relative flex h-8 items-center rounded-full px-3 text-[14px] font-medium whitespace-nowrap outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:focus-visible:ring-white/20";

  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    setHover(null);
    hideSoon();
  };
  const blur = (e: React.FocusEvent) => {
    if (!within(e.relatedTarget)) {
      setHover(null);
      hide();
    }
  };

  return (
    <>
      <nav
        ref={nav}
        aria-label="Main"
        className={cn(desktop ? "block" : "hidden", align === "center" ? "absolute left-1/2 -translate-x-1/2" : "ml-4")}
        onPointerLeave={leave}
        onPointerEnter={() => timers.clear()}
        onBlur={blur}
      >
        <ul className="relative isolate flex items-center gap-0.5">
          {items.map((item, i) => {
            const lit = pill === i;
            const dropdown = isDropdown(item);
            const active = !dropdown && item.active;
            const tone = lit || active || open === i ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-600 dark:text-zinc-400";
            const inner = (
              <>
                {lit ? (
                  <motion.span
                    layoutId={`${id}-pill`}
                    aria-hidden
                    transition={reduced ? { duration: 0 } : spring.layout}
                    className="absolute inset-0 -z-10 rounded-full bg-zinc-900/5 dark:bg-white/5"
                  />
                ) : null}
                {active && !lit ? <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-zinc-900/8 dark:bg-zinc-100/8" /> : null}
                <span className="relative">{item.label}</span>
                {dropdown ? (
                  <motion.svg
                    aria-hidden
                    viewBox="0 0 12 12"
                    className="ml-1 size-3 text-zinc-400 dark:text-zinc-500"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    animate={{ rotate: open === i ? 180 : 0 }}
                    transition={reduced ? { duration: 0 } : { duration: duration.swap, ease: ease.out }}
                  >
                    <path d="M3 4.5 6 7.5l3-3" />
                  </motion.svg>
                ) : null}
              </>
            );
            const hoverProps = {
              onPointerEnter: (e: React.PointerEvent) => {
                if (!canHover || e.pointerType !== "mouse") return;
                setHover(i);
                if (dropdown) show(i);
                else if (open !== null) hide();
              },
              onFocus: (e: React.FocusEvent<HTMLElement>) => {
                if (e.currentTarget.matches(":focus-visible")) setHover(i);
              },
              onBlur: () => setHover((h) => (h === i ? null : h)),
            };
            return (
              <li key={`${item.label}-${i}`}>
                {dropdown ? (
                  <button
                    ref={(el) => {
                      triggers.current[i] = el;
                    }}
                    type="button"
                    aria-expanded={open === i}
                    aria-controls={open === i ? panelId : undefined}
                    {...hoverProps}
                    onPointerDown={(e) => {
                      pointer.current = e.pointerType;
                    }}
                    onClick={(e) => {
                      const by = e.detail === 0 ? "keyboard" : pointer.current;
                      if (open !== i) show(i);
                      else if (by === "keyboard") content.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
                      else hide();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown" && open === i) {
                        e.preventDefault();
                        content.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
                      }
                    }}
                    className={cn(link, tone)}
                  >
                    {inner}
                  </button>
                ) : (
                  <a
                    ref={(el) => {
                      triggers.current[i] = el;
                    }}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    {...hoverProps}
                    className={cn(link, tone)}
                  >
                    {inner}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <AnimatePresence>
        {current && isDropdown(current) && desktop ? (
          <motion.div
            key={current.label}
            id={panelId}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.97,
              y: -4,
              transition: { duration: duration.exit, ease: ease.out },
            }}
            transition={reduced ? { duration: 0 } : spring.popover}
            onPointerLeave={leave}
            onPointerEnter={() => timers.clear()}
            onBlur={blur}
            className="absolute top-full z-50 w-max max-w-[calc(100vw-1rem)] pt-1.5"
            style={{ transformOrigin: "top center", left: x }}
          >
            <div
              ref={content}
              className="rounded-2xl border border-black/10 bg-white shadow-[0_12px_40px_-12px_rgba(15,23,42,0.18),0_1px_2px_rgba(15,23,42,0.06)] dark:border-white/10 dark:bg-zinc-900 dark:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)]"
            >
              {current.content}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function MobileDisclosure({ item, reduced }: { item: NavDropdown; reduced: boolean }) {
  const id = React.useId();
  const [expanded, setExpanded] = React.useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? `${id}-body` : undefined}
        onClick={() => setExpanded((e) => !e)}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[18px] font-medium text-zinc-700 outline-none transition-colors duration-150 select-none hover:bg-zinc-100/80 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-zinc-900/15 dark:text-zinc-300 dark:hover:bg-white/5 dark:focus-visible:ring-white/20"
      >
        {item.label}
        <motion.svg
          aria-hidden
          viewBox="0 0 12 12"
          className="size-3.5 shrink-0 text-zinc-400 dark:text-zinc-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={reduced ? { duration: 0 } : { duration: duration.swap, ease: ease.out }}
        >
          <path d="M3 4.5 6 7.5l3-3" />
        </motion.svg>
      </button>
      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            id={`${id}-body`}
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0 } }
                : {
                    height: 0,
                    opacity: 0,
                    transition: { duration: duration.exit, ease: ease.out },
                  }
            }
            transition={reduced ? { duration: 0 } : { duration: 0.28, ease: ease.out }}
            className="overflow-hidden"
          >
            <div className="pb-1 [&_a]:min-h-11 [&_a]:py-2.5 [&_span:first-child]:text-[15px]">{item.content}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

Navbar.displayName = "Navbar";
