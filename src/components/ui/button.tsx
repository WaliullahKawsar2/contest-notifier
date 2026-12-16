import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { type ComponentProps } from "react";
const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-[#bcfa74] text-[#14230a] hover:bg-[#d6fda4]",
        outline: "border border-white/15 bg-white/4 hover:bg-white/10",
        ghost: "hover:bg-white/5 text-zinc-400 hover:text-white",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);
export function Button({
  asChild,
  variant,
  className,
  ...props
}: ComponentProps<"button"> & {
  variant?: "primary" | "outline" | "ghost";
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp className={twMerge(variants({ variant }), className)} {...props} />
  );
}
