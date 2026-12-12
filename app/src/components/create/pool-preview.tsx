"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import { PoolCard } from "@/components/pool/pool-card";
import { createPool } from "@/content/create";
import { parseAddress } from "@/lib/address";
import { deviceSeconds } from "@/lib/chain-clock";
import { formatDateTime, shortAddress } from "@/lib/format";
import { closingTime, type PoolFormValues } from "@/lib/pool-form";
import { parseUsdc } from "@/lib/usdc";

const { beforeYouSign } = createPool;

/** The pool as contributors will see it, updated as the form is filled in. */
export function PoolPreview() {
  const values = useWatch<PoolFormValues>() as PoolFormValues;
  const [deviceNow, setDeviceNow] = useState<number | null>(null);

  useEffect(() => {
    setDeviceNow(deviceSeconds());
    const timer = setInterval(() => setDeviceNow(deviceSeconds()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const recipient = parseAddress(values.recipient);
  const closes = deviceNow === null ? null : closingTime(values, deviceNow);

  return (
    <aside className="flex flex-col gap-5 lg:sticky lg:top-36 lg:self-start">
      <PoolCard
        title={values.title.trim() || "Untitled pool"}
        phase="open"
        target={parseUsdc(values.target) ?? 0n}
        shares={[]}
        recipient={recipient ? shortAddress(recipient) : "Not set yet"}
        deadline={closes === null ? "Not set yet" : formatDateTime(closes)}
        note="Preview"
        className="w-full"
      />
      <div className="flex flex-col gap-3 px-1">
        <h2 className="text-xl font-bold">{beforeYouSign.title}</h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed">
          {beforeYouSign.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
