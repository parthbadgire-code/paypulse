import {
  BaseSignerWalletAdapter,
  type WalletName,
  WalletNotConnectedError,
  WalletReadyState,
} from "@solana/wallet-adapter-base";
import {
  Keypair,
  type PublicKey,
  type Transaction,
  type TransactionVersion,
  type VersionedTransaction,
} from "@solana/web3.js";

const STORAGE_PREFIX = "paypulse.test-wallet.";

/**
 * A wallet whose key lives in this browser's local storage, so the whole pool
 * flow can be tried on a local validator without a wallet extension.
 *
 * It signs without asking and its key is not protected. It is only offered on
 * localnet and must never hold real funds.
 */
export class LocalKeypairWalletAdapter extends BaseSignerWalletAdapter {
  readonly name: WalletName;
  readonly url = "https://github.com/txtx/surfpool";
  readonly icon: string;
  readonly readyState = WalletReadyState.Loadable;
  readonly supportedTransactionVersions: ReadonlySet<TransactionVersion> =
    new Set(["legacy", 0]);

  private keypair: Keypair | null = null;

  constructor(private readonly owner: string) {
    super();
    this.name = `${owner} (test wallet)` as WalletName;
    this.icon = initialIcon(owner);
  }

  get connecting(): boolean {
    return false;
  }

  get publicKey(): PublicKey | null {
    return this.keypair?.publicKey ?? null;
  }

  async connect(): Promise<void> {
    this.keypair = this.loadOrCreateKeypair();
    this.emit("connect", this.keypair.publicKey);
  }

  async disconnect(): Promise<void> {
    this.keypair = null;
    this.emit("disconnect");
  }

  async signTransaction<T extends Transaction | VersionedTransaction>(
    transaction: T,
  ): Promise<T> {
    if (!this.keypair) throw new WalletNotConnectedError();

    if ("version" in transaction) transaction.sign([this.keypair]);
    else transaction.partialSign(this.keypair);
    return transaction;
  }

  private loadOrCreateKeypair(): Keypair {
    const key = STORAGE_PREFIX + this.owner.toLowerCase();
    const stored = localStorage.getItem(key);
    if (stored)
      return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(stored)));

    const keypair = Keypair.generate();
    localStorage.setItem(key, JSON.stringify(Array.from(keypair.secretKey)));
    return keypair;
  }
}

function initialIcon(owner: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<rect width="32" height="32" rx="16" fill="#17132B"/>` +
    `<text x="16" y="21" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">${owner[0]}</text>` +
    `</svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
