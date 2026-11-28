import type { ButtonHTMLAttributes, ReactNode } from "react";

export function ControlButton({
  children,
  label,
  active = false,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex min-h-11 min-w-11 flex-1 items-center justify-center rounded-lg text-zinc-200 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:text-zinc-600 ${
        active ? "bg-emerald-600/25 text-emerald-300 ring-1 ring-emerald-500/40" : "bg-zinc-800/80 hover:bg-zinc-700 active:bg-zinc-600"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
