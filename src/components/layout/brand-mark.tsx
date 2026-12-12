import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path
        fill="currentColor"
        d="M32 76A44 44 0 0 1 76 32H136A16 16 0 0 1 136 64H76A12 12 0 0 0 64 76V136A16 16 0 0 1 32 136Z"
      />
      <path
        fill="currentColor"
        d="M224 180A44 44 0 0 1 180 224H120A16 16 0 0 1 120 192H180A12 12 0 0 0 192 180V120A16 16 0 0 1 224 120Z"
      />
      <circle cx="128" cy="128" r="28" fill="currentColor" />
    </svg>
  );
}

interface BrandIconProps {
  className?: string;
}

export function BrandIcon({ className }: BrandIconProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[7px] bg-[#1D4ED8] text-white shadow-[inset_0_1px_0_0_rgb(255_255_255/0.24),0_1px_2px_rgb(29_78_216/0.28)] dark:bg-white dark:text-[#1D4ED8] dark:shadow-[inset_0_-1px_0_0_rgb(29_78_216/0.14),0_1px_3px_rgb(0_0_0/0.45)] print:bg-[#1D4ED8] print:text-white print:shadow-none",
        className,
      )}
    >
      <BrandMark className="h-[19px] w-[19px]" />
    </span>
  );
}
