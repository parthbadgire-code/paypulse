import { useWallet } from "@solana/wallet-adapter-react";
import type { Keypair, PublicKey } from "@solana/web3.js";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { loadInvite, readInvite, saveInvite } from "@/lib/invite";
import type { Group } from "@/lib/program/group";
import {
  fetchGroup,
  fetchGroupsOf,
  fetchIsMember,
  fetchMembers,
} from "@/lib/program/queries";
import { queryKeys } from "@/lib/query-keys";
import { useProgram } from "./use-program";

export function useGroup(address: PublicKey) {
  const program = useProgram();
  return useQuery({
    queryKey: queryKeys.group(address),
    queryFn: () => fetchGroup(program, address),
  });
}

/** The wallets in a group. */
export function useMembers(group: PublicKey) {
  const program = useProgram();
  return useQuery({
    queryKey: queryKeys.members(group),
    queryFn: () => fetchMembers(program, group),
  });
}

/** The groups the connected wallet belongs to. */
export function useOwnGroups() {
  const program = useProgram();
  const { publicKey } = useWallet();
  return useQuery({
    queryKey: publicKey ? queryKeys.groupsOf(publicKey) : [],
    queryFn: () => fetchGroupsOf(program, publicKey!),
    enabled: publicKey !== null,
  });
}

/** Whether the connected wallet belongs to `group`. */
export function useIsMember(group: PublicKey) {
  const program = useProgram();
  const { publicKey } = useWallet();
  return useQuery({
    queryKey: publicKey ? queryKeys.isMember(group, publicKey) : [],
    queryFn: () => fetchIsMember(program, group, publicKey!),
    enabled: publicKey !== null,
  });
}

/**
 * The group's current invite, if this page was opened with it or this browser
 * has kept it. One that was replaced since does not count.
 */
export function useInvite(group: Group | null | undefined): Keypair | null {
  const [invite, setInvite] = useState<Keypair | null>(null);

  useEffect(() => {
    if (!group) return;

    const update = () => {
      const current =
        [readInvite(window.location.hash), loadInvite(group.address)].find(
          (candidate) => candidate?.publicKey.equals(group.inviteKey),
        ) ?? null;
      if (current) saveInvite(group.address, current);
      setInvite(current);
    };

    update();
    // Pasting the link over this same page changes nothing but the hash.
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, [group]);

  return invite;
}
