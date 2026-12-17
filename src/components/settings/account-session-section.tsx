"use client";

import { KeyRound, Loader2, LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { signOutWithTransition } from "@/lib/auth/auth-transition";
import type { SavedTheme } from "@/lib/preferences/constants";
import { switchThemeWithTransition } from "@/lib/preferences/theme-transition";
import { confirmAction } from "@/lib/ui/confirm";
import { cn } from "@/lib/utils";

interface AccountSessionSectionProps {
  email: string;
}

const emptySubscribe = () => () => {};

export function AccountSessionSection({ email }: AccountSessionSectionProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const activeTheme = isHydrated ? (resolvedTheme ?? "light") : null;

  function handleSelectTheme(nextTheme: SavedTheme) {
    if (resolvedTheme === nextTheme) return;
    switchThemeWithTransition(nextTheme, setTheme, true);
  }

  async function handleSignOut() {
    const confirmed = await confirmAction({
      title: "Sign out?",
      description:
        "You'll need to sign back in to access your workspace.",
      confirmLabel: "Sign out",
      tone: "destructive",
    });
    if (!confirmed) return;
    setIsSigningOut(true);
    const ok = await signOutWithTransition(router);
    if (!ok) {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="divide-y divide-border border-t border-border">
      {/* Appearance */}
      <section className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center sm:gap-8">
        <div>
          <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
            Appearance
          </h3>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-start">
          <div
            role="group"
            aria-label="Color theme"
            className="inline-grid h-9 grid-cols-2 items-center rounded-lg border border-border bg-subtle/60 p-0.5 sm:h-8"
          >
            {(
              [
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = activeTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectTheme(id)}
                  className={cn(
                    "inline-flex h-full items-center justify-center gap-1.5 rounded-md px-3.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "seg-active"
                      : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5",
                      id === "dark" && active && "text-amber-300",
                    )}
                    aria-hidden="true"
                  />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Session & Security */}
      <section className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-start sm:gap-8">
        <div>
          <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
            Account &amp; session
          </h3>
          {email ? (
            <p className="mt-1 truncate font-mono text-[11.5px] text-muted-foreground">
              {email}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 w-full shrink-0 sm:h-8 sm:w-auto"
          >
            <Link href="/reset-password">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Change password
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className="h-9 w-full shrink-0 text-destructive [@media(hover:hover)_and_(pointer:fine)]:hover:border-destructive/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-destructive sm:h-8 sm:w-auto"
          >
            {isSigningOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Sign out
          </Button>
        </div>
      </section>
    </div>
  );
}
