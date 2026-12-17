import type { TimeOfDay } from "@/lib/park/palettes";
import styles from "./TimeSetting.module.css";

const TIMES: { id: TimeOfDay; label: string }[] = [
  { id: "day", label: "낮" },
  { id: "sunset", label: "노을" },
  { id: "night", label: "밤" },
];

type Props = {
  time: TimeOfDay;
  onChange: (time: TimeOfDay) => void;
};

export function TimeSetting({ time, onChange }: Props) {
  return (
    <div className={styles.group} role="group" aria-label="공원 시간대">
      {TIMES.map(({ id, label }) => (
        <button
          key={id}
          className={styles.option}
          aria-pressed={time === id}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
