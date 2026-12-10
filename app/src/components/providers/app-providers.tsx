import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryProvider } from "./query-provider";
import { SmoothScroll } from "./smooth-scroll";
import { WalletProvider } from "./wallet-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <WalletProvider>
        <SmoothScroll>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster position="bottom-center" />
        </SmoothScroll>
      </WalletProvider>
    </QueryProvider>
  );
}
