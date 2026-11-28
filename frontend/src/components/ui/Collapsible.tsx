import { useId, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Collapsible({
  title,
  children,
  defaultOpen = true,
  accent = "text-zinc-200",
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  accent?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className="rounded-xl bg-zinc-900/60 ring-1 ring-zinc-800">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={`flex min-h-11 w-full items-center justify-between px-4 text-left text-sm font-semibold ${accent}`}
      >
        {title}
        <Icon name="chevronDown" className={`h-4 w-4 text-zinc-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={id} className="px-4 pb-4">
          {children}
        </div>
      )}
    </section>
  );
}
