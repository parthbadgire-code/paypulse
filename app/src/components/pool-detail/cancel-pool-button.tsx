"use client";

import { BanIcon } from "lucide-react";
import { ConfirmButton } from "@/components/app/confirm-button";
import { poolActions } from "@/content/pool";
import { useCancelPool } from "@/hooks/use-pool-actions";
import type { Pool } from "@/lib/program/pool";

/** Lets the organizer cancel a pool nobody has paid into, after confirming. */
export function CancelPoolButton({ pool }: { pool: Pool }) {
  const cancel = useCancelPool(pool);
  return (
    <ConfirmButton
      icon={BanIcon}
      copy={poolActions.cancel}
      pending={cancel.isPending}
      onConfirm={() => cancel.mutate()}
    />
  );
}
