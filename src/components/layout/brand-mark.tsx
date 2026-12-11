import type { SVGProps } from "react";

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
