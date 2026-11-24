/** Map wallet/viem/contract errors to a short line. Raw details go to the console only. */
export function friendlyError(err: unknown): string {
  const raw = stringify(err);
  console.error("[haul]", err);

  const text = raw.toLowerCase();
  if (
    text.includes("user rejected") ||
    text.includes("user denied") ||
    text.includes("rejected the request") ||
    text.includes("action_rejected") ||
    text.includes("4001")
  ) {
    return "You rejected the request in your wallet.";
  }
  if (text.includes("wrong network") || text.includes("chain mismatch") || text.includes("chainid") && text.includes("84532") || text.includes("unsupported chain")) {
    return "You're on the wrong network. Switch to the Base network selected in the app.";
  }
  if (
    text.includes("insufficient funds") ||
    text.includes("insufficient balance") ||
    text.includes("transfer amount exceeds") ||
    text.includes("exceeds balance") ||
    text.includes("erc20: transfer amount")
  ) {
    return "Not enough tokens to complete this. Try the faucet, or buy with USDC.";
  }
  if (text.includes("insufficient allowance") || text.includes("allowance")) {
    return "Token approval is missing or too low. Try approving again.";
  }
  if (text.includes("mintingispaused") || text.includes("minting is paused") || text.includes("mintingpaused")) {
    return "Minting is paused right now.";
  }
  if (text.includes("belowminmint") || text.includes("below the minimum")) {
    return "That's below the minimum buy for this haul.";
  }
  if (text.includes("cooldownactive") || text.includes("cooldown")) {
    return "The faucet is on a 24-hour cooldown for this wallet.";
  }
  if (text.includes("badapproval") || text.includes("not available in your region")) {
    return "Not available in your region";
  }
  if (text.includes("slippage") || text.includes("maxusdc")) {
    return "The USDC quote moved. Try again.";
  }
  if (text.includes("expired") || text.includes("deadline")) {
    return "That quote expired. Try the buy again.";
  }
  if (
    text.includes("intrinsic gas") ||
    text.includes("out of gas") ||
    text.includes("underpriced") ||
    text.includes("max fee") ||
    text.includes("gas too low") ||
    text.includes("replacement transaction")
  ) {
    return "The network didn't accept the gas settings. Try again, or bump the gas in your wallet.";
  }
  return "Something went wrong. Please try again.";
}

function stringify(err: unknown): string {
  if (err == null) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) {
    const anyErr = err as Error & { shortMessage?: string; details?: string; cause?: unknown };
    return [anyErr.shortMessage, anyErr.message, anyErr.details, stringify(anyErr.cause)].filter(Boolean).join(" ");
  }
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}
