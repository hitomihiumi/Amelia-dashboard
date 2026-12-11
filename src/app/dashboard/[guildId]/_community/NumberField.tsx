"use client";

import { Input } from "@once-ui-system/core";
import { useEffect, useState } from "react";

/**
 * A whole-number field. It keeps what is typed (so a cleared field is not forced back to 0 while
 * the member is still typing) and reports a number; the server checks the range on save.
 */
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
  const [text, setText] = useState(String(value));

  // Cancelling the changes puts the old value back into the field.
  useEffect(() => {
    setText((current) => (current !== "" && Number(current) === value ? current : String(value)));
  }, [value]);

  return (
    <Input
      id={id}
      type="number"
      label={label}
      description={description}
      min={min}
      max={max}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        const parsed = Number(event.target.value);
        if (event.target.value !== "" && Number.isFinite(parsed)) onChange(Math.round(parsed));
      }}
    />
  );
}
