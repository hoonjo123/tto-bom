import type { CSSProperties } from "react";
import styles from "./OptionGroup.module.css";

type Props<Value extends string> = {
  title: string;
  name: string;
  options: { id: Value; label: string; isDisabled?: boolean }[];
  value: Value;
  note?: string;
  onChange: (value: Value) => void;
};

export function OptionGroup<Value extends string>({
  title,
  name,
  options,
  value,
  note,
  onChange,
}: Props<Value>) {
  return (
    <fieldset className={styles.setting}>
      <legend className={styles.title}>{title}</legend>
      <div
        className={styles.options}
        style={{ "--columns": options.length } as CSSProperties}
      >
        {options.map(({ id, label, isDisabled }) => (
          <label key={id} className={styles.option}>
            <input
              className={styles.radio}
              type="radio"
              name={name}
              checked={value === id}
              disabled={isDisabled}
              onChange={() => onChange(id)}
            />
            {label}
          </label>
        ))}
      </div>
      {note && <p className={styles.note}>{note}</p>}
    </fieldset>
  );
}
