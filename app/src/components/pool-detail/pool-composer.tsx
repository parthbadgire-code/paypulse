import type { Keypair } from "@solana/web3.js";
import type { Group } from "@/lib/program/group";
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
import { WaitingBar } from "./waiting-bar";

/** What a wallet outside the group needs to join it while paying in. */
export interface Joining {
  group: Group;
  invite: Keypair;
}

interface PoolComposerProps {
  pool: Pool;
  step: NextStep;
  connected: boolean;
  /** Set when paying in also has to make this wallet a member. */
  joining: Joining | null;
}

/** Shows the one action this wallet can take, or what the pool is waiting for. */
export function PoolComposer({
  pool,
  step,
  connected,
  joining,
}: PoolComposerProps) {
  switch (step.kind) {
    case "contribute":
      return <ContributeForm pool={pool} joining={joining} />;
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
      return <WaitingBar connected={connected}>{step.message}</WaitingBar>;
  }
}
