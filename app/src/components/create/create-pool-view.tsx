"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ConnectWalletDialog } from "@/components/wallet/connect-wallet-dialog";
import { cluster } from "@/config/cluster";
import { routes } from "@/config/site";
import { useClockOffset } from "@/hooks/use-chain-clock";
import { useCreatePool } from "@/hooks/use-pool-actions";
import { deviceSeconds } from "@/lib/chain-clock";
import {
  EMPTY_POOL_FORM,
  type PoolFormValues,
  toPoolTerms,
} from "@/lib/pool-form";
import { PoolFields } from "./pool-fields";
import { PoolPreview } from "./pool-preview";

/** The create screen: the terms on one side, the pool they make on the other. */
export function CreatePoolView() {
  const router = useRouter();
  const { publicKey } = useWallet();
  const clockOffset = useClockOffset();
  const createPool = useCreatePool();
  const form = useForm<PoolFormValues>({
    defaultValues: EMPTY_POOL_FORM,
    mode: "onTouched",
  });

  const openPool = form.handleSubmit((values) => {
    const terms = toPoolTerms(values, {
      mint: cluster.usdcMint,
      deviceNow: deviceSeconds(),
      clockOffset,
    });
    if (!terms) return;

    createPool.mutate(terms, {
      onSuccess: ({ pool }) => router.push(routes.pool(pool.toBase58())),
    });
  });

  return (
    <FormProvider {...form}>
      <div className="grid gap-x-14 gap-y-10 *:min-w-0 lg:grid-cols-[1fr_22rem]">
        <form onSubmit={openPool} noValidate className="flex flex-col gap-8">
          <PoolFields />
          {publicKey ? (
            <Button
              type="submit"
              size="lg"
              disabled={createPool.isPending}
              className="self-start"
            >
              {createPool.isPending && <Spinner data-icon="inline-start" />}
              Open the pool
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <ConnectWalletDialog />
              <p className="text-sm">Connect a wallet to open the pool.</p>
            </div>
          )}
        </form>
        <PoolPreview />
      </div>
    </FormProvider>
  );
}
