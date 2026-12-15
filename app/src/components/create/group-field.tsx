"use client";

import { useEffect } from "react";
import { useController, useFormContext } from "react-hook-form";
import { CreateGroupDialog } from "@/components/groups/create-group-dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldTitle,
} from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { createPool } from "@/content/create";
import { useOwnGroups } from "@/hooks/use-groups";
import { type PoolFormValues, validateGroup } from "@/lib/pool-form";

const { group: copy } = createPool.fields;

/** Picks one of the wallet's groups, or makes a new one on the spot. */
export function GroupField() {
  const { data: groups = [] } = useOwnGroups();
  const { control, setValue } = useFormContext<PoolFormValues>();
  const { field, fieldState } = useController({
    control,
    name: "group",
    rules: { validate: validateGroup },
  });

  const only = groups.length === 1 ? groups[0].address.toBase58() : null;
  useEffect(() => {
    if (only && !field.value) setValue("group", only);
  }, [only, field.value, setValue]);

  return (
    <Field data-invalid={fieldState.error ? true : undefined}>
      <FieldTitle id="group-label">{copy.label}</FieldTitle>
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          aria-labelledby="group-label"
          className="flex-wrap"
          value={field.value}
          // Radix clears the value when the active item is pressed again.
          onValueChange={(value) => value && field.onChange(value)}
        >
          {groups.map((group) => (
            <ToggleGroupItem
              key={group.address.toBase58()}
              value={group.address.toBase58()}
            >
              {group.name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <CreateGroupDialog
          variant="ghost"
          onCreated={(group) =>
            setValue("group", group.toBase58(), { shouldValidate: true })
          }
        />
      </div>
      <FieldDescription>{copy.help}</FieldDescription>
      <FieldError errors={[fieldState.error]} />
    </Field>
  );
}
