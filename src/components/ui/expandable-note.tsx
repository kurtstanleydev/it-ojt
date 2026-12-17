"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface ExpandableNoteProps {
  text: string;
  maxCharsBeforeClamp?: number;
  className?: string;
}

export function ExpandableNote({
  text,
  maxCharsBeforeClamp = 140,
  className,
}: ExpandableNoteProps) {
  const [expanded, setExpanded] = useState(false);
  const lineCount = text.split("\n").length;
  const shouldClamp = text.length > maxCharsBeforeClamp || lineCount > 3;

  return (
    <div className="space-y-1">
      <p
        className={cn(
          "[overflow-wrap:anywhere] whitespace-pre-line text-xs leading-relaxed text-muted-foreground",
          shouldClamp && !expanded && "line-clamp-3",
          className,
        )}
      >
        {text}
      </p>
      {shouldClamp ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="text-[11px] font-medium text-primary transition-opacity duration-120 hover:underline active:opacity-75"
        >
          {expanded ? "Show less" : "See more"}
        </button>
      ) : null}
    </div>
  );
}
