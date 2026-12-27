import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AuthTransitionOverlay } from "@/components/auth/auth-transition-overlay";
import { AppIntroOverlay } from "@/components/layout/app-intro-overlay";
import { ServiceWorkerRegister } from "@/components/layout/sw-register";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { ConfirmDialogHost } from "@/components/ui/confirm-dialog";
import { Toaster } from "@/components/ui/toaster";
import { APP_INTRO_BOOTSTRAP_SCRIPT } from "@/lib/ui/app-intro";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0e" },
  ],
};

export const metadata: Metadata = {
  applicationName: "IT OJT Documentation",
  title: "IT OJT Documentation",
  description:
    "Private internship photo documentation and daily rendered-hours workspace.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "IT OJT",
  },
};

interface RootLayoutProps {
  children: ReactNode;
}

function getSupabaseOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) {
    return null;
  }
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export default function RootLayout({ children }: RootLayoutProps) {
  const supabaseOrigin = getSupabaseOrigin();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <head>
        <script
          id="app-intro-bootstrap"
          dangerouslySetInnerHTML={{ __html: APP_INTRO_BOOTSTRAP_SCRIPT }}
        />
        {supabaseOrigin ? (
          <>
            <link
              rel="preconnect"
              href={supabaseOrigin}
              crossOrigin="anonymous"
            />
            <link rel="dns-prefetch" href={supabaseOrigin} />
          </>
        ) : null}
      </head>
      <body className="min-h-dvh bg-background text-foreground antialiased selection:bg-primary/15 selection:text-foreground">
        <ThemeProvider>
          {children}
          <Toaster />
          <ConfirmDialogHost />
          <AuthTransitionOverlay />
          <AppIntroOverlay />
          <ServiceWorkerRegister />
        </ThemeProvider>
      </body>
    </html>
  );
}
