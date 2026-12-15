import { utils } from "@coral-xyz/anchor";
import { Keypair, type PublicKey } from "@solana/web3.js";

const { bs58 } = utils.bytes;

const HASH_PREFIX = "#invite=";
const STORAGE_PREFIX = "paypulse.invite.";
const SEED_BYTES = 32;

/*
 * An invite is a key pair. The group stores the public half, the link carries
 * the secret half, and joining takes a signature from it. The key can do
 * nothing else and holds no money. It sits in the part of the URL after `#`,
 * which browsers never send to a server.
 */

/** `url` with the invite attached. */
export function withInvite(url: string, invite: Keypair): string {
  return url + HASH_PREFIX + encode(invite);
}

/** The invite in a page's `location.hash`, or null when there is none. */
export function readInvite(hash: string): Keypair | null {
  return hash.startsWith(HASH_PREFIX)
    ? decode(hash.slice(HASH_PREFIX.length))
    : null;
}

/** Keeps a group's invite in this browser, so its link can be shared later. */
export function saveInvite(group: PublicKey, invite: Keypair): void {
  localStorage.setItem(STORAGE_PREFIX + group.toBase58(), encode(invite));
}

export function loadInvite(group: PublicKey): Keypair | null {
  const stored = localStorage.getItem(STORAGE_PREFIX + group.toBase58());
  return stored ? decode(stored) : null;
}

function encode(invite: Keypair): string {
  return bs58.encode(invite.secretKey.slice(0, SEED_BYTES));
}

function decode(text: string): Keypair | null {
  try {
    return Keypair.fromSeed(Uint8Array.from(bs58.decode(text)));
  } catch {
    return null;
  }
}
