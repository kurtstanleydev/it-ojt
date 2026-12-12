"use client";

import { useEffect, type ReactNode } from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

const THEME_BAR_COLOR = {
  light: "#ffffff",
  dark: "#0a0a0c",
} as const;

function ThemeColorSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const color =
      resolvedTheme === "dark" ? THEME_BAR_COLOR.dark : THEME_BAR_COLOR.light;
    const existing = document.querySelectorAll<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );

    if (existing.length > 0) {
      existing.forEach((meta) => {
        meta.removeAttribute("media");
        meta.setAttribute("content", color);
      });
      return;
    }

    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = color;
    document.head.appendChild(meta);
  }, [resolvedTheme]);

  return null;
}

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      <ThemeColorSync />
      {children}
    </NextThemesProvider>
  );
}
