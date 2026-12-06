"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search, Sparkles, UserSearch } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

function isInternalHref(href: string) {
  return href.startsWith("/") && !href.startsWith("//");
}

const subscribeNothing = () => () => {};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type Command = {
  id: string;
  title: string;
  group: string;
  keywords?: string;
  icon?: ReactNode;
  shortcut?: string;
  href?: string;
  action?: () => void;
  keepOpen?: boolean;
};

export type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
  commands: Command[];
  groupOrder?: string[];
  placeholder?: string;
  onAsk?: (query: string) => void;
  askLabel?: string;
  onNavigate?: (href: string) => void;
};

function isSubsequence(needle: string, hay: string) {
  let i = 0;
  for (const ch of hay) if (ch === needle[i]) i++;
  return i === needle.length;
}

function scoreCommand(cmd: Command, tokens: string[]) {
  const title = cmd.title.toLowerCase();
  const compact = title.replace(/\s+/g, "");
  const words = title.split(/\s+/);
  const hay = `${title} ${cmd.group} ${cmd.keywords ?? ""}`.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (title.startsWith(t)) score += 100;
    else if (words.some((w) => w.startsWith(t))) score += 70;
    else if (compact.includes(t)) score += 50;
    else if (title.includes(t)) score += 40;
    else if (hay.includes(t)) score += 15;
    else if (t.length >= 3 && isSubsequence(t, compact)) score += 5;
    else return 0;
  }
  return score - title.length / 100;
}

const OVERLAY_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
} as const;

const PANEL_VARIANTS = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.98 },
} as const;

const PANEL_SPRING = {
  type: "spring" as const,
  stiffness: 240,
  damping: 26,
  mass: 0.78,
};

const FADE_SPRING = {
  type: "spring" as const,
  stiffness: 320,
  damping: 34,
  mass: 0.5,
};

export function useCommandPalette({ hotkey = true }: { hotkey?: boolean } = {}) {
  const [open, setOpen] = useState(false);

  const toggle = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    if (!hotkey) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [toggle, hotkey]);

  return { open, setOpen, toggle };
}

export default function CommandPalette({
  open,
  onClose,
  commands,
  groupOrder = [],
  placeholder = "Type something to search…",
  onAsk,
  askLabel = "Ask AI",
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const reduce = !!useReducedMotion();
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;

  const close = useCallback(() => {
    setQuery("");
    setActiveIndex(0);
    onClose();
  }, [onClose]);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setQuery("");
      setActiveIndex(0);
    }
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    return () => previouslyFocusedRef.current?.focus?.();
  }, [open]);

  const searching = query.trim().length > 0;

  const filtered = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return commands;
    return commands
      .map((cmd) => ({ cmd, score: scoreCommand(cmd, tokens) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.cmd);
  }, [commands, query]);

  const orderedGroups = useMemo(() => {
    const seen = new Set<string>();
    const byMatch: string[] = [];
    for (const cmd of filtered) {
      if (!seen.has(cmd.group)) {
        seen.add(cmd.group);
        byMatch.push(cmd.group);
      }
    }
    if (searching) return byMatch;
    const present = groupOrder.filter((g) => seen.has(g));
    return [...present, ...byMatch.filter((g) => !present.includes(g))];
  }, [filtered, groupOrder, searching]);

  const flatItems = useMemo(() => {
    const items: Command[] = [];
    for (const group of orderedGroups) {
      for (const cmd of filtered) {
        if (cmd.group === group) items.push(cmd);
      }
    }
    return items;
  }, [orderedGroups, filtered]);

  const showAsk = onAsk && filtered.length === 0 && query.trim().length > 0;

  const activate = useCallback(
    (item: Command) => {
      if (item.href) {
        if (onNavigate && isInternalHref(item.href)) {
          onNavigate(item.href);
        } else {
          window.location.href = item.href;
        }
        close();
      } else if (item.action) {
        item.action();
        if (!item.keepOpen) close();
      }
    },
    [close, onNavigate],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const len = flatItems.length;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (len === 0 ? 0 : (i + 1) % len));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (len === 0 ? 0 : i === 0 ? len - 1 : i - 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (len > 0) activate(flatItems[Math.min(activeIndex, len - 1)] ?? flatItems[0]);
        else if (showAsk) onAsk?.(query.trim());
      }
    },
    [flatItems, activeIndex, activate, showAsk, onAsk, query],
  );

  const trapFocus = useCallback((e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusables = Array.from(
      panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    const inside = active instanceof Node && panel.contains(active);
    if (e.shiftKey) {
      if (!inside || active === first) {
        e.preventDefault();
        last.focus();
      }
    } else if (!inside || active === last) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  const optionId = useCallback(
    (item: Command) => `${baseId}-option-${item.id}`,
    [baseId],
  );
  const boundedIndex =
    flatItems.length > 0 ? Math.min(activeIndex, flatItems.length - 1) : -1;
  const activeDescendant =
    boundedIndex >= 0 ? optionId(flatItems[boundedIndex]) : undefined;
  const titleId = `${baseId}-title`;

  const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false);

  const hoverIndex = useCallback(
    (i: number) => setActiveIndex((cur) => (cur === i ? cur : i)),
    [],
  );

  const palette = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pointer-events-auto fixed inset-0 z-9999 flex items-start justify-center overflow-y-auto overscroll-contain p-4 pt-[12dvh] sm:items-center sm:pt-4 bg-black/20 dark:bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={OVERLAY_VARIANTS}
          transition={reduce ? { duration: 0 } : FADE_SPRING}
          onClick={close}
          onKeyDown={trapFocus}
        >
          <motion.div
            ref={panelRef}
            onClick={(e) => e.stopPropagation()}
            initial={reduce ? "visible" : "hidden"}
            animate="visible"
            exit="exit"
            variants={PANEL_VARIANTS}
            transition={reduce ? { duration: 0 } : PANEL_SPRING}
            className="relative w-full max-w-lg"
          >
            <h2 id={titleId} className="sr-only">
              Command menu
            </h2>

            <div className="rounded-3xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-2">
              <div className="flex items-center gap-2 px-3 py-1.5">
                <Search
                  className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400"
                  strokeWidth={1.75}
                />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  role="combobox"
                  aria-expanded={flatItems.length > 0}
                  aria-controls={listboxId}
                  aria-activedescendant={activeDescendant}
                  aria-label="Search commands"
                  placeholder={placeholder}
                  className="w-full bg-transparent text-[16px] font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none"
                />
              </div>

              <div className="mt-2 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
                <CommandList
                  groups={orderedGroups}
                  filtered={filtered}
                  flatItems={flatItems}
                  activeIndex={boundedIndex}
                  query={query}
                  showAsk={!!showAsk}
                  askLabel={askLabel}
                  listboxId={listboxId}
                  optionId={optionId}
                  onActivate={activate}
                  onAsk={() => onAsk?.(query.trim())}
                  onHover={hoverIndex}
                />
                <PaletteFooter hasResults={flatItems.length > 0 || !!showAsk} />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return mounted ? createPortal(palette, document.body) : null;
}

function BlurFade({
  children,
  delay = 0,
  animate = true,
}: {
  children: ReactNode;
  delay?: number;
  animate?: boolean;
}) {
  const reduce = useReducedMotion();
  if (!animate) return <div>{children}</div>;
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 6, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        delay: reduce ? 0 : delay,
        duration: reduce ? 0 : 0.26,
        ease: [0.23, 1, 0.32, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

function CommandList({
  groups,
  filtered,
  flatItems,
  activeIndex,
  query,
  showAsk,
  askLabel,
  listboxId,
  optionId,
  onActivate,
  onAsk,
  onHover,
}: {
  groups: string[];
  filtered: Command[];
  flatItems: Command[];
  activeIndex: number;
  query: string;
  showAsk: boolean;
  askLabel: string;
  listboxId: string;
  optionId: (cmd: Command) => string;
  onActivate: (cmd: Command) => void;
  onAsk: () => void;
  onHover: (index: number) => void;
}) {
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const indexById = useMemo(() => new Map(flatItems.map((c, i) => [c.id, i])), [flatItems]);

  const grouped = useMemo(() => {
    const map = new Map<string, Command[]>();
    for (const item of filtered) {
      const arr = map.get(item.group) ?? [];
      arr.push(item);
      map.set(item.group, arr);
    }
    return map;
  }, [filtered]);

  if (filtered.length === 0 && query.trim().length === 0) {
    return (
      <div className="py-12 text-center px-4">
        <UserSearch
          className="size-11 mx-auto text-zinc-400 dark:text-zinc-500 mb-3 opacity-70"
          strokeWidth={1.5}
        />
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Search pages, actions, or anything…
        </p>
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <div
        className="max-h-[45dvh] overflow-y-auto py-2 px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        {showAsk ? (
          <BlurFade>
            <div className="px-2.5 py-1.5 mx-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {askLabel}
            </div>
            <button
              type="button"
              onClick={onAsk}
              className="w-full text-left rounded-xl border border-blue-500/30 bg-blue-500/5 transition-colors hover:bg-blue-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <div className="flex items-center gap-3 px-3 py-3">
                <Sparkles className="size-4 text-blue-500" strokeWidth={1.75} />
                <p className="text-zinc-900 dark:text-zinc-100 text-[13px] font-normal leading-none">
                  {askLabel}:{" "}
                  <span className="text-zinc-500 dark:text-zinc-400">
                    &ldquo;{query.trim()}&rdquo;
                  </span>
                </p>
              </div>
            </button>
          </BlurFade>
        ) : (
          <div className="py-10 text-center">
            <UserSearch className="size-9 mx-auto text-zinc-400/70 dark:text-zinc-500/70 mb-2" />
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No results for &ldquo;{query.trim()}&rdquo;
            </p>
          </div>
        )}
      </div>
    );
  }

  const indexOf = (cmd: Command) => indexById.get(cmd.id) ?? -1;

  return (
    <div
      id={listboxId}
      role="listbox"
      aria-label="Commands"
      className="max-h-[45dvh] overflow-y-auto overscroll-contain py-2 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {groups.map((group, i) => {
        const items = grouped.get(group) ?? [];
        if (items.length === 0) return null;
        return (
          <BlurFade delay={0.04 * i} animate={query.trim().length === 0} key={group}>
            <div className="mb-2 mt-2 first:mt-1">
              <div className="px-3 py-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {group}
              </div>
              <div className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const idx = indexOf(item);
                  const isActive = idx === activeIndex;
                  return (
                    <CommandItem
                      key={item.id}
                      command={item}
                      isActive={isActive}
                      id={optionId(item)}
                      activeRef={isActive ? activeRef : undefined}
                      onActivate={onActivate}
                      onHover={() => onHover(idx)}
                    />
                  );
                })}
              </div>
            </div>
          </BlurFade>
        );
      })}
    </div>
  );
}

function CommandItem({
  command,
  isActive,
  id,
  activeRef,
  onActivate,
  onHover,
}: {
  command: Command;
  isActive: boolean;
  id: string;
  activeRef?: React.RefObject<HTMLDivElement | null>;
  onActivate: (cmd: Command) => void;
  onHover: () => void;
}) {
  const { title, href, icon, shortcut } = command;

  const inner = (
    <div
      ref={activeRef}
      className={cn(
        "group flex items-center justify-between rounded-lg px-2.5 py-2.5 mx-1 transition-colors duration-75",
        isActive
          ? "bg-zinc-100 dark:bg-zinc-800"
          : "hover:bg-zinc-100 dark:hover:bg-zinc-800",
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="shrink-0 text-zinc-700 dark:text-zinc-300">
            {icon}
          </div>
        )}
        <p className="text-zinc-900 dark:text-zinc-100 text-[13px] font-normal leading-4 truncate">
          {title}
        </p>
      </div>
      {shortcut && (
        <span className="shrink-0 ml-2 border border-zinc-200 dark:border-zinc-700 bg-white/70 dark:bg-zinc-950/40 px-1.5 py-0.5 rounded text-zinc-500 dark:text-zinc-400 text-[10px] font-mono">
          {shortcut}
        </span>
      )}
    </div>
  );

  const shared = {
    id,
    role: "option" as const,
    "aria-selected": isActive,
    onPointerMove: onHover,
    className:
      "block w-full text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 dark:focus-visible:ring-white/20",
  };

  if (href) {
    return (
      <a
        href={href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          onActivate(command);
        }}
        {...shared}
      >
        {inner}
      </a>
    );
  }

  return (
    <button type="button" onClick={() => onActivate(command)} {...shared}>
      {inner}
    </button>
  );
}

function PaletteFooter({ hasResults }: { hasResults: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-800/30 backdrop-blur-md">
      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        Actions
      </span>
      <div className="flex items-center gap-4">
        {hasResults && (
          <>
            <FooterHint label="Open" keybind="↵" />
            <FooterHint label="Navigate" keybind="↑↓" />
          </>
        )}
        <FooterHint label="Close" keybind="Esc" />
      </div>
    </div>
  );
}

function FooterHint({ label, keybind }: { label: string; keybind: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
      {label}
      <kbd className="hidden sm:inline-flex items-center border border-zinc-200 dark:border-zinc-700 px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/70 dark:bg-zinc-950/40 shadow-sm dark:shadow-none">
        {keybind}
      </kbd>
    </span>
  );
}
