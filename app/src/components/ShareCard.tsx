import { useState } from "react";

export function ShareButton({ name, tagline }: { name: string; tagline: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const text = `${name} — ${tagline}\n\nA haul of tokenized stocks on Base.`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const tweet = () => {
    const href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn btn-ghost !py-1.5 !px-3 text-sm" onClick={copy}>
        {copied ? "Copied" : "Share"}
      </button>
      <button type="button" className="btn btn-ghost !py-1.5 !px-3 text-sm" onClick={tweet}>
        Post on X
      </button>
    </div>
  );
}
