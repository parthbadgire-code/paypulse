"use client";

import { poolActions } from "@/content/pool";
import {
  useClaimRefund,
  useExpirePool,
  useSettlePool,
} from "@/hooks/use-pool-actions";
import type { Pool } from "@/lib/program/pool";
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

/** Anyone closes a pool that missed its deadline. */
export function ExpireAction({ pool }: { pool: Pool }) {
  const expire = useExpirePool(pool);
  return (
    <ConfirmAction
      {...poolActions.expire(pool)}
      pending={expire.isPending}
      onConfirm={() => expire.mutate()}
    />
  );
}

/** A contributor takes their own deposit back from an expired pool. */
export function RefundAction({ pool, amount }: { pool: Pool; amount: bigint }) {
  const refund = useClaimRefund(pool);
  return (
    <ConfirmAction
      {...poolActions.refund(amount)}
      pending={refund.isPending}
      onConfirm={() => refund.mutate()}
    />
  );
}
