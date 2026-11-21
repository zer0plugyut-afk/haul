import { CircleAlert, CircleX } from "kubai-icons-react";

/** A short, dismissible error. Never render raw viem dumps here. */
export function TxAlert({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  if (!message) return null;
  return (
    <div className="alert" role="alert">
      <CircleAlert size={18} variant="color" trigger="none" className="mt-0.5 shrink-0" />
      <p className="min-w-0 flex-1 text-sm leading-snug">{message}</p>
      {onDismiss && (
        <button type="button" className="alert-x" onClick={onDismiss} aria-label="Dismiss">
          <CircleX size={16} trigger="none" />
        </button>
      )}
    </div>
  );
}
