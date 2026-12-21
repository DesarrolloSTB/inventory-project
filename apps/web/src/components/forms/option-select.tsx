"use client";

import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@inventory/ui";
import type { fieldA11y } from "./form-field";

export type Option = { value: string; label: string };

type OptionSelectProps<T extends FieldValues> = {
  name: FieldPath<T>;
  control: Control<T>;
  options: readonly Option[];
  placeholder: string;
  a11y: ReturnType<typeof fieldA11y>;
};

/** Base UI Select from @inventory/ui connected to React Hook Form. Empty value is "". */
export function OptionSelect<T extends FieldValues>({
  name,
  control,
  options,
  placeholder,
  a11y,
}: OptionSelectProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Select
          items={options}
          value={field.value || null}
          onValueChange={(value) => field.onChange(value ?? "")}
          inputRef={field.ref}
          name={field.name}
        >
          <SelectTrigger {...a11y} onBlur={field.onBlur}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}
