"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OfflineRetryButton() {
  return (
    <Button
      type="button"
      size="sm"
      onClick={() => window.location.reload()}
      className="h-9 px-4"
    >
      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      Try again
    </Button>
  );
}
