"use client";

import { RefreshCwIcon } from "lucide-react";
import { ConfirmButton } from "@/components/app/confirm-button";
import { groupCopy } from "@/content/group";
import { useResetInvite } from "@/hooks/use-group-actions";
import type { Group } from "@/lib/program/group";

/** Lets the creator replace the invite link, after confirming. */
export function ResetInviteButton({ group }: { group: Group }) {
  const reset = useResetInvite(group);
  return (
    <ConfirmButton
      icon={RefreshCwIcon}
      copy={groupCopy.reset}
      pending={reset.isPending}
      onConfirm={() => reset.mutate()}
    />
  );
}
