export const REGION_UNAVAILABLE = "Not available in your region";

export type MintApproval = {
  buyer: `0x${string}`;
  haul: `0x${string}`;
  deadline: bigint;
  signature: `0x${string}`;
};

export async function requestMintApproval(buyer: `0x${string}`, haul: `0x${string}`, chainId = 84532): Promise<MintApproval> {
  const r = await fetch("/api/approval", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ buyer, haul, chainId, declaration: true }),
  });
  const body = (await r.json().catch(() => ({}))) as { error?: string; deadline?: string; signature?: string; buyer?: string; haul?: string };
  if (r.status === 403) throw new Error(body.error || REGION_UNAVAILABLE);
  if (!r.ok || !body.signature || !body.deadline) throw new Error(body.error || "Could not get a mint approval.");
  return {
    buyer: (body.buyer || buyer) as `0x${string}`,
    haul: (body.haul || haul) as `0x${string}`,
    deadline: BigInt(body.deadline),
    signature: body.signature as `0x${string}`,
  };
}
