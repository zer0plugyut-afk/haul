import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "kubai-icons-react";

export type SelectOption<T extends string | number> = { value: T; label: string };

/** Rounded custom listbox that matches .field inputs — not a native <select>. */
export function Select<T extends string | number>({
  value,
  onChange,
  options,
  "aria-label": ariaLabel,
  className = "",
}: {
  value: T;
  onChange: (v: T) => void;
  options: SelectOption<T>[];
  "aria-label"?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const label = options.find((o) => o.value === value)?.label ?? String(value);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={`combo ${className}`}>
      <button
        type="button"
        className="combo-btn field"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="truncate">{label}</span>
        <ChevronDown size={16} color="#0052FF" trigger="parent" className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul id={id} role="listbox" className="combo-menu">
          {options.map((o) => (
            <li key={String(o.value)} role="option" aria-selected={o.value === value}>
              <button
                type="button"
                className={`combo-opt ${o.value === value ? "is-on" : ""}`}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
