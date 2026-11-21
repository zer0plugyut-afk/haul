/** Labelled input or textarea with a live character counter. */
export function Field({
  label,
  value,
  onChange,
  max,
  rows,
  placeholder,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max: number;
  rows?: number;
  placeholder?: string;
  className?: string;
}) {
  const over = value.length > max;
  return (
    <label className={`block ${className}`}>
      <span className="flex items-baseline justify-between gap-3">
        <span className="label">{label}</span>
        <span className={`num text-[10px] ${over ? "text-loss" : "text-[var(--muted-foreground)]"}`}>
          {value.length}/{max.toLocaleString("en-US")}
        </span>
      </span>
      {rows ? (
        <textarea
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`field mt-2 resize-y ${over ? "!border-[var(--loss)]" : ""}`}
        />
      ) : (
        <input
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`field mt-2 ${over ? "!border-[var(--loss)]" : ""}`}
        />
      )}
    </label>
  );
}
