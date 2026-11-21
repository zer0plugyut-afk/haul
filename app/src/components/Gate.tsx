import { useEffect, useState } from "react";
import { DISCLAIMER } from "../contracts";
import { isEligible, setEligible } from "../lib/eligibility";

export function Gate() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(!isEligible());
  }, []);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[rgba(12,18,34,0.45)] p-4 backdrop-blur-sm sm:items-center">
      <div className="card card-pad w-full max-w-md space-y-4 shadow-xl">
        <p className="label">Eligibility</p>
        <h2 className="display text-3xl">Not for US persons</h2>
        <p className="text-[15px] leading-relaxed text-[var(--muted-foreground)]">
          Coinbase tokenized stocks are available only to persons in eligible jurisdictions outside the United States.
          Haul does not offer, solicit, or provide access to anyone who is a US person or in a restricted region.
        </p>
        <p className="fine">{DISCLAIMER}</p>
        <button
          type="button"
          className="btn btn-primary w-full"
          onClick={() => {
            setEligible(true);
            setOpen(false);
          }}
        >
          I am not a US person, and I am in an eligible region
        </button>
        <p className="fine">If you are a US person, please leave this site. You will not be able to mint or redeem.</p>
      </div>
    </div>
  );
}
