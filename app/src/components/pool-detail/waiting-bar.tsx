import type { ReactNode } from "react";
import { ConnectWalletDialog } from "@/components/wallet/connect-wallet-dialog";

/** Says why there is nothing to sign here, and offers a wallet if none is connected. */
export function WaitingBar({
  connected,
  children,
}: {
  connected: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-4xl bg-foreground/8 px-5 py-4">
      <p className="leading-relaxed">{children}</p>
      {!connected && <ConnectWalletDialog />}
    </div>
  );
}
