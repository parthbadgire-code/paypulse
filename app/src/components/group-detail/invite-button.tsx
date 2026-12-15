"use client";

import type { Keypair } from "@solana/web3.js";
import { UserPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { groupCopy } from "@/content/group";
import { withInvite } from "@/lib/invite";
import type { Group } from "@/lib/program/group";
import { shareLink } from "@/lib/share";

/** Shares the link that lets a friend into the group. */
export function InviteButton({
  group,
  invite,
}: {
  group: Group;
  invite: Keypair;
}) {
  const share = () =>
    shareLink({
      title: group.name,
      text: groupCopy.invite.text(group.name),
      url: withInvite(
        window.location.origin + routes.group(group.address.toBase58()),
        invite,
      ),
    });

  return (
    <Button variant="secondary" size="sm" onClick={share}>
      <UserPlusIcon data-icon="inline-start" />
      {groupCopy.invite.label}
    </Button>
  );
}
