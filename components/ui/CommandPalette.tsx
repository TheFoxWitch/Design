"use client";

import {
  Award,
  Component,
  FolderKanban,
  Home,
  Music,
  Newspaper,
  Search,
  Sun,
} from "lucide-react";

import CommandPaletteUI, {
  useCommandPalette,
  type Command,
} from "@/components/ui/CommandPaletteDialog";

export { useCommandPalette, type Command } from "@/components/ui/CommandPaletteDialog";

import { cn } from "@/lib/utils";

export const DEMO_COMMANDS: Command[] = [
  {
    id: "home",
    title: "Home",
    href: "#",
    icon: <Home className="size-4" strokeWidth={1.75} />,
    group: "Views",
    shortcut: "H",
  },
  {
    id: "projects",
    title: "Projects",
    href: "#",
    icon: <FolderKanban className="size-4" strokeWidth={1.75} />,
    group: "Views",
    shortcut: "P",
  },
  {
    id: "blogs",
    title: "Blogs",
    href: "#",
    icon: <Newspaper className="size-4" strokeWidth={1.75} />,
    group: "Views",
    shortcut: "B",
  },
  {
    id: "components",
    title: "Components",
    href: "#",
    icon: <Component className="size-4" strokeWidth={1.75} />,
    group: "Views",
    shortcut: "C",
  },
  {
    id: "playlists",
    title: "Playlists",
    href: "#",
    icon: <Music className="size-4" strokeWidth={1.75} />,
    group: "Views",
    shortcut: "M",
  },
  {
    id: "certifications",
    title: "Certifications",
    href: "#",
    icon: <Award className="size-4" strokeWidth={1.75} />,
    group: "Views",
    shortcut: "A",
  },
  {
    id: "toggle-theme",
    title: "Toggle Theme",
    icon: <Sun className="size-4" strokeWidth={1.75} />,
    group: "Settings",
    shortcut: "T",
    keepOpen: true,
    action: () => {
      document.documentElement.classList.toggle("dark");
    },
  },
];

export type CommandPaletteProps = {
  /** The commands to render. Defaults to a demo set. */
  commands?: Command[];
  /** Order groups appear in; groups not listed fall to the end. */
  groupOrder?: string[];
  /** Search input placeholder. */
  placeholder?: string;
  /** Called with the query when a search returns no results (surfaces "Ask AI"). */
  onAsk?: (query: string) => void;
  /** Bind the global ⌘K/Ctrl+K shortcut. Disable when another palette owns it. */
  hotkey?: boolean;
  /** Route internal hrefs through your router instead of a full page load. */
  onNavigate?: (href: string) => void;
  /** Label for the "Ask AI" row. */
  askLabel?: string;
  className?: string;
};

export function CommandPalette({
  commands = DEMO_COMMANDS,
  groupOrder = ["Views", "Settings"],
  placeholder = "Type something to search…",
  onAsk,
  hotkey = true,
  onNavigate,
  askLabel,
  className,
}: CommandPaletteProps = {}) {
  const { open, setOpen } = useCommandPalette({ hotkey });

  return (
    <div className={cn("flex flex-col items-center gap-5", className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-900 dark:text-zinc-100 shadow-sm transition-[background-color,transform] hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.97]"
      >
        <Search className="size-4 text-zinc-500 dark:text-zinc-400" />
        <span className="text-zinc-500 dark:text-zinc-400">{placeholder}</span>
        <kbd className="ml-2 inline-flex items-center gap-0.5 rounded border border-zinc-200 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
          ⌘K
        </kbd>
      </button>

      {hotkey && <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
        or press{" "}
        <kbd className="rounded border border-zinc-200 dark:border-zinc-700 px-1 py-0.5 font-mono text-[10px]">
          ⌘K
        </kbd>
      </p>}

      <CommandPaletteUI
        open={open}
        onClose={() => setOpen(false)}
        commands={commands}
        groupOrder={groupOrder}
        placeholder={placeholder}
        onAsk={onAsk}
        onNavigate={onNavigate}
        askLabel={askLabel}
      />
    </div>
  );
}

CommandPalette.displayName = "CommandPalette";
