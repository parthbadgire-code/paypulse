import { BN } from "@coral-xyz/anchor";
import { Keypair, type PublicKey, SystemProgram } from "@solana/web3.js";
import { saveInvite } from "@/lib/invite";
import { type PaypulseProgram, signer } from "./client";
import { findGroup, findMember } from "./pda";

/**
 * Creates a group with the connected wallet as its first member and returns
 * its address. The invite stays in this browser.
 */
export async function createGroup(
  program: PaypulseProgram,
  name: string,
): Promise<{ signature: string; group: PublicKey }> {
  const creator = signer(program);
  // The id only has to be unique per creator.
  const groupId = new BN(Date.now());
  const group = findGroup(creator, groupId);
  const invite = Keypair.generate();

  const signature = await program.methods
    .createGroup(groupId, name, invite.publicKey)
    .accountsStrict({
      creator,
      group,
      membership: findMember(group, creator),
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  saveInvite(group, invite);
  return { signature, group };
}

/** Builds the step that makes the connected wallet a member. `invite` must sign it. */
export function joining(
  program: PaypulseProgram,
  group: PublicKey,
  invite: Keypair,
) {
  const wallet = signer(program);

  return program.methods
    .joinGroup()
    .accountsStrict({
      wallet,
      invite: invite.publicKey,
      group,
      membership: findMember(group, wallet),
      systemProgram: SystemProgram.programId,
    })
    .signers([invite]);
}

export function joinGroup(
  program: PaypulseProgram,
  group: PublicKey,
  invite: Keypair,
): Promise<string> {
  return joining(program, group, invite).rpc();
}

/** Gives the group a new invite, kept in this browser. Only its creator can. */
export async function resetInvite(
  program: PaypulseProgram,
  group: PublicKey,
): Promise<string> {
  const invite = Keypair.generate();

  const signature = await program.methods
    .resetInvite(invite.publicKey)
    .accountsStrict({ creator: signer(program), group })
    .rpc();

  saveInvite(group, invite);
  return signature;
}
