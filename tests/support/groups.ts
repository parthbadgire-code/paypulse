import { BN } from "@coral-xyz/anchor";
import { Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { accountExists, program } from "./env";
import { findGroup, findMember } from "./pda";
import { Actor, createActor } from "./tokens";

/** A group that exists on chain, with the key its invite link carries. */
export interface GroupFixture {
  address: PublicKey;
  creator: Actor;
  invite: Keypair;
}

/** Name given to groups whose test does not care what they are called. */
export const DEFAULT_GROUP_NAME = "Lisbon crew";

let nextGroupId = 1;

/** Creates a group, with a fresh creator unless given. */
export async function openGroup(
  creator?: Actor,
  name = DEFAULT_GROUP_NAME,
): Promise<GroupFixture> {
  const owner = creator ?? (await createActor());
  const groupId = new BN(nextGroupId++);
  const address = findGroup(owner.publicKey, groupId);
  const invite = Keypair.generate();

  await program.methods
    .createGroup(groupId, name, invite.publicKey)
    .accountsStrict({
      creator: owner.publicKey,
      group: address,
      membership: findMember(address, owner.publicKey),
      systemProgram: SystemProgram.programId,
    })
    .signers([owner.keypair])
    .rpc();

  return { address, creator: owner, invite };
}

/** Sends `join_group` for `wallet`, signed with `invite` as the invite key. */
export function joinGroup(
  group: GroupFixture,
  wallet: Actor,
  invite: Keypair = group.invite,
): Promise<string> {
  return program.methods
    .joinGroup()
    .accountsStrict({
      wallet: wallet.publicKey,
      invite: invite.publicKey,
      group: group.address,
      membership: findMember(group.address, wallet.publicKey),
      systemProgram: SystemProgram.programId,
    })
    .signers([wallet.keypair, invite])
    .rpc();
}

/** Joins `wallet` to the group unless it is already a member. */
export async function ensureMember(
  group: GroupFixture,
  wallet: Actor,
): Promise<void> {
  if (await accountExists(findMember(group.address, wallet.publicKey))) return;
  await joinGroup(group, wallet);
}

/** Sends `reset_invite` signed by `signer`, who claims to be the creator. */
export function resetInvite(
  group: GroupFixture,
  inviteKey: PublicKey,
  signer: Actor = group.creator,
): Promise<string> {
  return program.methods
    .resetInvite(inviteKey)
    .accountsStrict({ creator: signer.publicKey, group: group.address })
    .signers([signer.keypair])
    .rpc();
}
