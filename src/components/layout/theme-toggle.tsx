"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { persistUserUiPreferences } from "@/lib/preferences/client";
import { cn } from "@/lib/utils";

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
  };
};

interface ThemeToggleProps {
  persistToAccount?: boolean;
  className?: string;
}

export function ThemeToggle({
  persistToAccount = true,
  className,
}: ThemeToggleProps = {}) {
  const { resolvedTheme, setTheme } = useTheme();

  function handleToggle() {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    if (persistToAccount) {
      persistUserUiPreferences({ theme: nextTheme });
    }
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const doc = document as ViewTransitionDocument;

    if (typeof doc.startViewTransition !== "function" || prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const transition = doc.startViewTransition(() => {
      const root = document.documentElement;
      root.classList.remove("light", "dark");
      root.classList.add(nextTheme);
      root.style.colorScheme = nextTheme;
      flushSync(() => {
        setTheme(nextTheme);
      });
    });

    transition.ready.catch(() => {
      // Ignore AbortError if the user toggles rapidly mid-transition.
    });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      aria-label="Toggle theme"
      title="Toggle theme"
      className={cn(
        "no-print h-8 w-8 rounded-full text-muted-foreground hover:text-foreground dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.12] dark:hover:text-white md:rounded-md md:dark:bg-transparent md:dark:hover:bg-subtle",
        className,
      )}
    >
      <Sun
        className="hidden h-4 w-4 text-amber-300 dark:block"
        aria-hidden="true"
      />
      <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
    </Button>
  );
}
