import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-[transform,color,background-color,border-color,opacity,box-shadow] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:opacity-85 [@media(hover:hover)_and_(pointer:fine)]:hover:brightness-105",
        destructive:
          "bg-destructive text-destructive-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.16)] active:opacity-85 [@media(hover:hover)_and_(pointer:fine)]:hover:brightness-105",
        outline:
          "border border-border bg-canvas text-foreground active:bg-subtle dark:border-white/[0.11] dark:bg-surface/90 dark:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.05)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
        secondary:
          "bg-subtle text-foreground active:bg-border/80 dark:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.05)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-border/70",
        ghost:
          "text-muted-foreground active:bg-subtle active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
        link: "text-primary underline-offset-4 active:opacity-75 [@media(hover:hover)_and_(pointer:fine)]:hover:underline",
      },
      size: {
        default: "h-10 px-4 text-[13.5px] md:h-8 md:px-3 md:text-[13px]",
        sm: "h-9 px-3 text-[12.5px] md:h-7.5 md:px-2.5 md:text-xs",
        lg: "h-11 px-5 text-sm md:h-9",
        icon: "h-9 w-9 md:h-8 md:w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
