import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { faucetAbi } from "../abi";
import { FAUCET_ADDRESS } from "../contracts";
import { ConnectButton } from "./ConnectButton";

export function FaucetButton({ className = "" }: { className?: string }) {
  const { address } = useAccount();
  const { writeContractAsync, data: hash, isPending, error } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });
  const [msg, setMsg] = useState("");

  if (!address) return <ConnectButton />;

  return (
    <div className={className}>
      <button
        type="button"
        className="btn btn-ghost"
        disabled={isPending || wait.isLoading}
        onClick={async () => {
          setMsg("");
          try {
            await writeContractAsync({ address: FAUCET_ADDRESS, abi: faucetAbi, functionName: "drip" });
          } catch (e) {
            setMsg(e instanceof Error ? e.message : "Faucet failed");
          }
        }}
      >
        {isPending || wait.isLoading ? "Dripping…" : wait.isSuccess ? "Test tokens received" : "Get test stocks"}
      </button>
      {(msg || error) && <p className="fine mt-2 text-loss">{msg || error?.message}</p>}
    </div>
  );
}
