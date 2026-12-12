"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary:", error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Something went wrong · IT OJT Documentation</title>
        <style>{`
          :root { color-scheme: light dark; }
          body {
            margin: 0;
            min-height: 100dvh;
            display: grid;
            place-items: center;
            padding: 24px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            background: #f5f5f7;
            color: #111114;
          }
          @media (prefers-color-scheme: dark) {
            body { background: #0d0d0e; color: #f2f2f3; }
            .card { background: #151517 !important; border-color: rgba(255, 255, 255, 0.085) !important; }
            .muted { color: #8e8e93 !important; }
          }
          .card {
            width: 100%;
            max-width: 400px;
            background: #ffffff;
            border: 1px solid #e4e4e7;
            border-radius: 14px;
            padding: 28px;
            text-align: center;
          }
          .muted { color: #52525b; font-size: 13px; line-height: 1.5; margin: 8px 0 20px; }
          .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 36px;
            padding: 0 16px;
            border-radius: 8px;
            border: 0;
            background: #1d4ed8;
            color: #ffffff;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
          }
        `}</style>
      </head>
      <body>
        <main className="card">
          <h1 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
            Something went wrong
          </h1>
          <p className="muted">
            The workspace encountered an unexpected error. Try reloading to
            recover.
          </p>
          <button type="button" className="btn" onClick={() => retry()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
