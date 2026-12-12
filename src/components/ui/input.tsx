import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "block h-10 w-full min-w-0 rounded-md border border-input bg-field px-3 py-1.5 text-base text-foreground transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-muted-foreground/70 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.1] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)] dark:focus-visible:border-ring/80 sm:h-9 sm:text-[13px]",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";
