import { ConnectWalletDialog } from "@/components/wallet/connect-wallet-dialog";
import type { NextStep } from "@/lib/program/next-step";
import type { Pool } from "@/lib/program/pool";
import { ContributeForm } from "./contribute-form";
import {
  CloseRecordAction,
  ExpireAction,
  RefundAction,
  RefundAllAction,
  SettleAction,
} from "./pool-actions";

interface PoolComposerProps {
  pool: Pool;
  step: NextStep;
  connected: boolean;
}

/** Shows the one action this wallet can take, or what the pool is waiting for. */
export function PoolComposer({ pool, step, connected }: PoolComposerProps) {
  switch (step.kind) {
    case "contribute":
      return <ContributeForm pool={pool} />;
    case "settle":
      return <SettleAction pool={pool} />;
    case "expire":
      return (
        <ExpireAction
          pool={pool}
          uncollected={step.uncollected}
          contributions={step.contributions}
        />
      );
    case "refund":
      return <RefundAction pool={pool} contribution={step.contribution} />;
    case "refundAll":
      return <RefundAllAction pool={pool} contributions={step.contributions} />;
    case "closeRecord":
      return <CloseRecordAction pool={pool} />;
    case "wait":
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-4xl bg-foreground/8 px-5 py-4">
          <p className="leading-relaxed">{step.message}</p>
          {!connected && <ConnectWalletDialog />}
        </div>
      );
  }
}
