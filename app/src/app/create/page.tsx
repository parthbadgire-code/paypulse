import type { Metadata } from "next";
import { PageShell, PageTitle } from "@/components/app/page-shell";
import { CreatePoolView } from "@/components/create/create-pool-view";
import { createPool } from "@/content/create";

export const metadata: Metadata = { title: createPool.title };

export default function CreatePoolPage() {
  return (
    <PageShell className="max-w-5xl">
      <div className="flex flex-col gap-3">
        <PageTitle>{createPool.title}</PageTitle>
        <p className="max-w-[52ch] text-lg">{createPool.lede}</p>
      </div>
      <CreatePoolView />
    </PageShell>
  );
}
