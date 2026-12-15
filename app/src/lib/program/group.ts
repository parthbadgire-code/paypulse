import type { IdlAccounts } from "@coral-xyz/anchor";
import type { PublicKey } from "@solana/web3.js";
import type { Paypulse } from "./idl/paypulse";

type GroupAccount = IdlAccounts<Paypulse>["group"];

/** Longest group name the program stores, in UTF-8 bytes (`MAX_GROUP_NAME_LEN`). */
export const MAX_GROUP_NAME_BYTES = 64;

/** People who open pools together. Only its members can pay into them. */
export interface Group {
  address: PublicKey;
  name: string;
  /** The one wallet that can replace the invite link. */
  creator: PublicKey;
  /** Public half of the key the current invite link carries. */
  inviteKey: PublicKey;
}

export function toGroup(address: PublicKey, account: GroupAccount): Group {
  return {
    address,
    name: account.name,
    creator: account.creator,
    inviteKey: account.inviteKey,
  };
}
