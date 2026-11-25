"use client";

import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
};

export function PixelButton({ variant = "primary", className = "", ...rest }: Props) {
  const base =
    "font-pixel text-xs uppercase tracking-wider px-5 py-3 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 transition-transform";
  const look =
    variant === "primary"
      ? "pixel-border bg-purple text-white"
      : "bg-cream/90 text-ink rounded-sm";
  return <button className={`${base} ${look} ${className}`} {...rest} />;
}
