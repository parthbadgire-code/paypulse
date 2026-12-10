import { PublicKey } from "@solana/web3.js";

/** A wallet or account address from text, or null when the text is not one. */
export function parseAddress(text: string): PublicKey | null {
  try {
    return new PublicKey(text.trim());
  } catch {
    return null;
  }
}
