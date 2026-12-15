"use client";

import type { PublicKey } from "@solana/web3.js";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { groupCopy } from "@/content/group";
import { useCreateGroup } from "@/hooks/use-group-actions";
import { validateGroupName } from "@/lib/pool-form";
import { MAX_GROUP_NAME_BYTES } from "@/lib/program/group";

const { create: copy } = groupCopy;

/** Asks for a name, creates the group and hands back its address. */
export function CreateGroupDialog({
  variant,
  onCreated,
}: {
  /** Quieter where making a group is not the main thing on screen. */
  variant?: "ghost";
  onCreated: (group: PublicKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const createGroup = useCreateGroup();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { name: "" } });

  const submit = handleSubmit(async ({ name }) => {
    // Awaited, because the refreshed list can replace this dialog before a
    // callback passed to `mutate` would run. A failure has shown its toast.
    const created = await createGroup
      .mutateAsync(name.trim())
      .catch(() => null);
    if (!created) return;

    setOpen(false);
    reset();
    onCreated(created.group);
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant}>
          <PlusIcon data-icon="inline-start" />
          {copy.label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            // The dialog can sit inside the create-pool form.
            event.stopPropagation();
            void submit(event);
          }}
        >
          <DialogHeader>
            <DialogTitle>{copy.title}</DialogTitle>
            <DialogDescription>{copy.description}</DialogDescription>
          </DialogHeader>
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="group-name">{copy.nameLabel}</FieldLabel>
            <Input
              id="group-name"
              autoComplete="off"
              placeholder={copy.namePlaceholder}
              maxLength={MAX_GROUP_NAME_BYTES}
              aria-invalid={errors.name ? true : undefined}
              className="h-12 rounded-full px-5"
              {...register("name", { validate: validateGroupName })}
            />
            <FieldError errors={[errors.name]} />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={createGroup.isPending}>
              {createGroup.isPending && <Spinner data-icon="inline-start" />}
              {copy.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
