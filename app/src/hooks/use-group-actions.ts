import type { Keypair } from "@solana/web3.js";
import { groupCopy } from "@/content/group";
import type { Group } from "@/lib/program/group";
import {
  createGroup,
  joinGroup,
  resetInvite,
} from "@/lib/program/group-instructions";
import { useTransaction } from "./use-transaction";

export function useCreateGroup() {
  return useTransaction({
    send: (program, name: string) => createGroup(program, name),
    success: groupCopy.create.success,
  });
}

export function useJoinGroup(group: Group) {
  return useTransaction({
    send: (program, invite: Keypair) =>
      joinGroup(program, group.address, invite),
    success: groupCopy.join.success,
  });
}

export function useResetInvite(group: Group) {
  return useTransaction({
    send: (program) => resetInvite(program, group.address),
    success: groupCopy.reset.success,
  });
}
