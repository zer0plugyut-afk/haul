import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { faucetAbi } from "../abi";
import { FAUCET_ADDRESS } from "../contracts";
import { friendlyError } from "../lib/errors";
import { ConnectButton } from "./ConnectButton";
import { TxAlert } from "./TxAlert";

export function FaucetButton({ className = "" }: { className?: string }) {
  const { address } = useAccount();
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });
  const [err, setErr] = useState("");

  if (!address) return <ConnectButton />;

  return (
    <div className={className}>
      <button
        type="button"
        className="btn btn-ghost"
        disabled={isPending || wait.isLoading}
        onClick={async () => {
          setErr("");
          try {
            await writeContractAsync({ address: FAUCET_ADDRESS, abi: faucetAbi, functionName: "drip" });
          } catch (e) {
            setErr(friendlyError(e));
          }
        }}
      >
        {isPending || wait.isLoading ? "Dripping…" : wait.isSuccess ? "Test tokens received" : "Get test stocks"}
      </button>
      <div className="mt-2">
        <TxAlert message={err} onDismiss={() => setErr("")} />
      </div>
    </div>
  );
}
