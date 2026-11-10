import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Loader2, Rocket } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { isAddress, type Address } from "viem";
import { useAccount, useChainId, useDeployContract, usePublicClient, useSwitchChain } from "wagmi";
import { ConnectWallet, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CHAINS, type ChainId } from "@/lib/types";
import { resolveChain } from "@/lib/web3/contract";
import { RASHITO_TOKEN_ABI, RASHITO_TOKEN_BYTECODE } from "@/lib/web3/token-artifact";

export const Route = createFileRoute("/deploy-token")({
  head: () => ({ meta: [{ title: "Deploy RASH token — Rashito" }] }),
  component: DeployTokenPage,
});

function DeployTokenPage() {
  const { address, isConnected } = useAccount();
  const activeChainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { deployContractAsync } = useDeployContract();

  const [chainKey, setChainKey] = useState<ChainId>("base");
  const [treasury, setTreasury] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ address: string; tx: string; chain: ChainId } | null>(
    null,
  );

  const targetChain = resolveChain(chainKey);
  const publicClient = usePublicClient({ chainId: targetChain.id });
  const chainInfo = CHAINS.find((c) => c.id === chainKey)!;
  const recipient = (treasury.trim() || address || "") as string;

  const deploy = async () => {
    if (!isConnected || !address) {
      toast.error("Connect your wallet first");
      return;
    }
    if (!isAddress(recipient)) {
      toast.error("Treasury must be a valid 0x wallet address");
      return;
    }
    try {
      if (activeChainId !== targetChain.id) {
        setBusy("Switching network…");
        await switchChainAsync({ chainId: targetChain.id });
      }
      setBusy("Confirm the deployment in your wallet…");
      const hash = await deployContractAsync({
        abi: RASHITO_TOKEN_ABI,
        bytecode: RASHITO_TOKEN_BYTECODE,
        chainId: targetChain.id,
        args: [recipient as Address, address],
      });
      setBusy("Waiting for the transaction to confirm…");
      const receipt = await publicClient!.waitForTransactionReceipt({ hash });
      if (!receipt.contractAddress) throw new Error("No contract address returned");
      setResult({ address: receipt.contractAddress, tx: hash, chain: chainKey });
      toast.success("RASH token deployed");
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message.slice(0, 200) : "Deployment failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto max-w-2xl px-4 py-10 sm:py-16">
        <Badge variant="outline" className="mb-4">
          Owner tool
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight">Deploy the RASH token</h1>
        <p className="mt-3 text-muted-foreground">
          Deploys RashitoToken with a fixed supply of 300,000,000 RASH, minted once to the treasury
          wallet below. You sign with your own wallet; no private key is ever shared. You pay only
          network gas.
        </p>

        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-base">Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-1">
              <Label>Network</Label>
              <select
                className="h-9 rounded-md border bg-background px-3"
                value={chainKey}
                onChange={(e) => setChainKey(e.target.value as ChainId)}
                disabled={!!busy}
              >
                {CHAINS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.testnet ? " (testnet)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label>Treasury wallet (receives all 300,000,000 RASH)</Label>
              <Input
                placeholder={address ?? "0x… (defaults to your connected wallet)"}
                value={treasury}
                onChange={(e) => setTreasury(e.target.value)}
                disabled={!!busy}
              />
              <p className="text-xs text-muted-foreground">
                Leave blank to use your connected wallet. Use a wallet you control and back up.
              </p>
            </div>
            <ul className="space-y-1 text-muted-foreground">
              <li>· Name / symbol: Rashito / RASH (18 decimals)</li>
              <li>· Supply: 300,000,000, fixed. No mint function exists.</li>
              <li>· Contract owner: {address ?? "your connected wallet"}</li>
            </ul>
            {isConnected ? (
              <Button className="w-full" onClick={deploy} disabled={!!busy}>
                {busy ? <Loader2 className="animate-spin" /> : <Rocket />}{" "}
                {busy ?? `Deploy on ${chainInfo.name}`}
              </Button>
            ) : (
              <ConnectWallet />
            )}
          </CardContent>
        </Card>

        {result && (
          <Card className="mt-6 border-primary/50">
            <CardHeader>
              <CardTitle className="text-base">Deployed</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>
                Contract address:
                <br />
                <code className="break-all font-mono text-xs">{result.address}</code>
              </p>
              <Button asChild variant="secondary" size="sm">
                <a
                  href={`${CHAINS.find((c) => c.id === result.chain)!.explorer}/address/${result.address}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on explorer <ExternalLink />
                </a>
              </Button>
              <p className="text-muted-foreground">
                Copy the address and send it to me. It then goes into{" "}
                <code className="font-mono text-xs">src/lib/official-token.ts</code> so the
                Tokenomics page shows it.
              </p>
            </CardContent>
          </Card>
        )}
      </section>
      <SiteFooter />
    </div>
  );
}
