"use client";

import { useForm } from "react-hook-form";
import { AnimatedUsdc } from "@/components/motion/animated-usdc";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { cluster, USDC_FAUCET_URL } from "@/config/cluster";
import { poolActions } from "@/content/pool";
import { useContribute } from "@/hooks/use-pool-actions";
import { useTestFunds } from "@/hooks/use-test-funds";
import { useUsdcBalance } from "@/hooks/use-usdc-balance";
import { validateContribution, validateNote } from "@/lib/pool-form";
import { type Pool, remaining } from "@/lib/program/pool";
import { formatUsdc, parseUsdc } from "@/lib/usdc";
import { ComposerBar } from "./composer-bar";
import type { Joining } from "./pool-composer";

interface ContributionValues {
  note: string;
  amount: string;
}

/** The message box of a pool: say what it is for, type an amount, send it into the vault. */
export function ContributeForm({
  pool,
  joining,
}: {
  pool: Pool;
  joining: Joining | null;
}) {
  const { data: balance = 0n } = useUsdcBalance();
  const contribute = useContribute(pool, joining?.invite ?? null);
  const testFunds = useTestFunds();
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ContributionValues>({ defaultValues: { note: "", amount: "" } });

  const needed = remaining(pool);
  const most = needed < balance ? needed : balance;

  const send = handleSubmit((values) => {
    const amount = parseUsdc(values.amount);
    if (amount === null) return;
    contribute.mutate(
      { amount, note: values.note.trim() },
      { onSuccess: () => reset() },
    );
  });

  return (
    <ComposerBar
      preview={
        joining
          ? poolActions.contribute.joinPreview(joining.group.name)
          : poolActions.contribute.preview
      }
    >
      <form onSubmit={send} noValidate>
        <FieldGroup className="gap-2">
          <Field data-invalid={errors.note ? true : undefined}>
            <FieldLabel htmlFor="note" className="sr-only">
              Note for the group
            </FieldLabel>
            <InputGroup className="bg-muted">
              <InputGroupInput
                id="note"
                autoComplete="off"
                placeholder={poolActions.contribute.notePlaceholder}
                aria-invalid={errors.note ? true : undefined}
                {...register("note", { validate: validateNote })}
              />
            </InputGroup>
            <FieldError errors={[errors.note]} className="px-4" />
          </Field>
          <Field data-invalid={errors.amount ? true : undefined}>
            <FieldLabel htmlFor="amount" className="sr-only">
              Amount in USDC
            </FieldLabel>
            <InputGroup className="bg-muted">
              <InputGroupInput
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder={`Up to ${formatUsdc(needed)}`}
                aria-invalid={errors.amount ? true : undefined}
                {...register("amount", {
                  validate: (text) =>
                    validateContribution(text, { remaining: needed, balance }),
                })}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>USDC</InputGroupText>
                <InputGroupButton
                  disabled={most === 0n}
                  onClick={() =>
                    setValue("amount", formatUsdc(most).replaceAll(",", ""), {
                      shouldValidate: true,
                    })
                  }
                >
                  Max
                </InputGroupButton>
                <InputGroupButton
                  type="submit"
                  variant="default"
                  disabled={contribute.isPending}
                >
                  {contribute.isPending && <Spinner data-icon="inline-start" />}
                  {joining
                    ? poolActions.contribute.joinLabel
                    : poolActions.contribute.label}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldError errors={[errors.amount]} className="px-4" />
          </Field>
        </FieldGroup>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm">
        <span className="amount">
          Your wallet holds <AnimatedUsdc amount={balance} /> USDC
        </span>
        {cluster.isLocal ? (
          <Button
            variant="outline"
            size="sm"
            disabled={testFunds.isPending}
            onClick={() => testFunds.mutate()}
          >
            {testFunds.isPending && <Spinner data-icon="inline-start" />}
            Get 1,000 test USDC
          </Button>
        ) : (
          <Button asChild variant="outline" size="sm">
            <a href={USDC_FAUCET_URL} target="_blank" rel="noreferrer">
              Get devnet USDC
            </a>
          </Button>
        )}
      </div>
    </ComposerBar>
  );
}
