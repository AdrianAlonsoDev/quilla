"use client";
import { useEffect, useId, useState } from "react";
import { parseMoneyInput } from "@quilla/domain";
function parse(value: string) {
  try {
    return parseMoneyInput(value);
  } catch {
    return -1;
  }
}
/** Keep incomplete typing visible; only integer cents enter the product definition. */
export function MoneyField({
  label,
  amountMinor,
  onChange,
}: {
  label: string;
  amountMinor: number;
  onChange: (minor: number) => void;
}) {
  const id = useId();
  const [text, setText] = useState(
    amountMinor < 0 ? "" : (amountMinor / 100).toFixed(2).replace(".", ","),
  );
  useEffect(() => {
    if (amountMinor >= 0 && parse(text) !== amountMinor)
      setText((amountMinor / 100).toFixed(2).replace(".", ","));
  }, [amountMinor]);
  const invalid = parse(text) < 0;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-describedby={invalid ? `${id}-error` : undefined}
        type="text"
        inputMode="decimal"
        maxLength={12}
        value={text}
        aria-invalid={invalid}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parse(event.target.value));
        }}
      />
      {invalid && (
        <small id={`${id}-error`}>
          Escribe un importe con hasta dos decimales, por ejemplo 139,50.
        </small>
      )}
    </div>
  );
}
