"use client";

import { NumberInput } from "@once-ui-system/core";

/** A whole-number field; the server checks the range on save. A cleared field reports nothing. */
export function NumberField({
  id,
  label,
  description,
  value,
  onChange,
  min,
  max,
}: {
  id: string;
  label: string;
  description?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <NumberInput
      id={id}
      label={label}
      description={description}
      min={min}
      max={max}
      step={1}
      value={value}
      onValueChange={(next) => onChange(Math.round(Number(next)))}
    />
  );
}
