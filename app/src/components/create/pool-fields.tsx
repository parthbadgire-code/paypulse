"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { Controller, useFormContext } from "react-hook-form";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { createPool } from "@/content/create";
import {
  CLOSING_CHOICES,
  type ClosingChoice,
  type PoolFormValues,
  validateCustomTime,
  validateRecipient,
  validateTarget,
  validateTitle,
} from "@/lib/pool-form";
import { MAX_TITLE_BYTES } from "@/lib/program/pool";

const { fields } = createPool;

/** A pool's name and its three terms. Reads the form from context. */
export function PoolFields() {
  const { publicKey } = useWallet();
  const {
    control,
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<PoolFormValues>();
  const picksTime = watch("closes") === "custom";

  return (
    <FieldGroup>
      <Field data-invalid={errors.title ? true : undefined}>
        <FieldLabel htmlFor="title">{fields.title.label}</FieldLabel>
        <Input
          id="title"
          autoComplete="off"
          placeholder="Lisbon villa, May"
          maxLength={MAX_TITLE_BYTES}
          aria-invalid={errors.title ? true : undefined}
          className="h-12 rounded-full px-5"
          {...register("title", { validate: validateTitle })}
        />
        <FieldDescription>{fields.title.help}</FieldDescription>
        <FieldError errors={[errors.title]} />
      </Field>

      <Field data-invalid={errors.target ? true : undefined}>
        <FieldLabel htmlFor="target">{fields.target.label}</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id="target"
            inputMode="decimal"
            autoComplete="off"
            placeholder="1200"
            aria-invalid={errors.target ? true : undefined}
            {...register("target", { validate: validateTarget })}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>USDC</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription>{fields.target.help}</FieldDescription>
        <FieldError errors={[errors.target]} />
      </Field>

      <Field data-invalid={errors.recipient ? true : undefined}>
        <FieldLabel htmlFor="recipient">{fields.recipient.label}</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id="recipient"
            autoComplete="off"
            spellCheck={false}
            placeholder="Solana wallet address"
            className="font-mono"
            aria-invalid={errors.recipient ? true : undefined}
            {...register("recipient", { validate: validateRecipient })}
          />
          {publicKey && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                onClick={() =>
                  setValue("recipient", publicKey.toBase58(), {
                    shouldValidate: true,
                  })
                }
              >
                Use mine
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <FieldDescription>{fields.recipient.help}</FieldDescription>
        <FieldError errors={[errors.recipient]} />
      </Field>

      <Field data-invalid={errors.customTime ? true : undefined}>
        <FieldTitle id="closes-label">{fields.closes.label}</FieldTitle>
        <Controller
          control={control}
          name="closes"
          render={({ field }) => (
            <ToggleGroup
              type="single"
              variant="outline"
              aria-labelledby="closes-label"
              className="flex-wrap"
              value={field.value}
              // Radix clears the value when the active item is pressed again.
              onValueChange={(value: ClosingChoice | "") =>
                value && field.onChange(value)
              }
            >
              {CLOSING_CHOICES.map((choice) => (
                <ToggleGroupItem key={choice.value} value={choice.value}>
                  {choice.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
        />
        {picksTime && (
          <Input
            type="datetime-local"
            aria-label="Closing date and time"
            aria-invalid={errors.customTime ? true : undefined}
            className="w-fit"
            {...register("customTime", { validate: validateCustomTime })}
          />
        )}
        <FieldDescription>{fields.closes.help}</FieldDescription>
        <FieldError errors={[errors.customTime]} />
      </Field>
    </FieldGroup>
  );
}
