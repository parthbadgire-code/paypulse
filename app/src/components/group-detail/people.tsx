import type { Keypair, PublicKey } from "@solana/web3.js";
import { ChatAvatar } from "@/components/chat/chat-avatar";
import { groupCopy } from "@/content/group";
import { useMembers } from "@/hooks/use-groups";
import { walletLabel } from "@/lib/format";
import type { Group } from "@/lib/program/group";
import { InviteButton } from "./invite-button";
import { ResetInviteButton } from "./reset-invite-button";

const { people: copy } = groupCopy;

/**
 * Who is in the group, and the way to add someone. A member on a device that
 * has never seen the invite link cannot send it, because only its public half
 * is on chain.
 */
export function People({
  group,
  viewer,
  invite,
}: {
  group: Group;
  viewer: PublicKey | null;
  invite: Keypair | null;
}) {
  const { data: members } = useMembers(group.address);
  const isCreator = viewer !== null && viewer.equals(group.creator);
  // Right after joining, the list can still be the one without the viewer.
  const isAlone =
    viewer !== null && members?.length === 1 && members[0].equals(viewer);

  return (
    <section className="flex flex-col gap-4 rounded-4xl bg-card p-5 text-card-foreground">
      <h2 className="text-xl font-bold">{copy.title(members?.length)}</h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-3">
        {members?.map((wallet) => (
          <li key={wallet.toBase58()} className="flex items-center gap-2.5">
            <ChatAvatar name={wallet.toBase58()} />
            <span className="font-semibold">{walletLabel(wallet, viewer)}</span>
          </li>
        ))}
      </ul>
      {invite && isAlone && (
        <p className="text-muted-foreground">{copy.alone}</p>
      )}
      {(invite || isCreator) && (
        <div className="flex flex-wrap gap-2">
          {invite && <InviteButton group={group} invite={invite} />}
          {isCreator && <ResetInviteButton group={group} />}
        </div>
      )}
    </section>
  );
}
