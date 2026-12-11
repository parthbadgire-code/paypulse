"use client";

import { poolActions } from "@/content/pool";
import {
  useExpirePool,
  useSendRefunds,
  useSettlePool,
} from "@/hooks/use-pool-actions";
import type { Contribution, Pool } from "@/lib/program/pool";
import { ConfirmAction } from "./confirm-action";

/** The recipient collects a full pool. */
export function SettleAction({ pool }: { pool: Pool }) {
  const settle = useSettlePool(pool);
  return (
    <ConfirmAction
      {...poolActions.settle(pool)}
      pending={settle.isPending}
      onConfirm={() => settle.mutate()}
    />
  );
}

/** Anyone closes a pool that missed its deadline or was never collected. */
export function ExpireAction({
  pool,
  uncollected,
}: {
  pool: Pool;
  uncollected: boolean;
}) {
  const expire = useExpirePool(pool);
  return (
    <ConfirmAction
      {...poolActions.expire(pool, uncollected)}
      pending={expire.isPending}
      onConfirm={() => expire.mutate()}
    />
  );
}

/** A contributor takes their own deposit back from an expired pool. */
export function RefundAction({
  pool,
  contribution,
}: {
  pool: Pool;
  contribution: Contribution;
}) {
  const refund = useSendRefunds(
    pool,
    "Refunded. Your deposit is back in your wallet.",
  );
  return (
    <ConfirmAction
      {...poolActions.refund(contribution.amount)}
      pending={refund.isPending}
      onConfirm={() => refund.mutate([contribution.contributor])}
    />
  );
}

/** Anyone sends the deposits an expired pool still holds back to their owners. */
export function RefundAllAction({
  pool,
  contributions,
}: {
  pool: Pool;
  contributions: Contribution[];
}) {
  const refund = useSendRefunds(
    pool,
    "Refunds sent. Everyone has their money back.",
  );
  const total = contributions.reduce((sum, entry) => sum + entry.amount, 0n);
  return (
    <ConfirmAction
      {...poolActions.refundAll(total, contributions.length)}
      pending={refund.isPending}
      onConfirm={() =>
        refund.mutate(contributions.map((entry) => entry.contributor))
      }
    />
  );
}
