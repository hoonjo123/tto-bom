import { useStudy } from "@/components/study/StudyProvider";
import { formatDate } from "@/lib/date";
import {
  createPlan,
  estimateMinutes,
  getArrivalDate,
  PLAN_OPTIONS,
  type PlanDays,
} from "@/lib/plan";
import styles from "./PlanPicker.module.css";

type Props = {
  days: PlanDays;
  wordCount: number;
  isRestart: boolean;
  onChange: (days: PlanDays) => void;
};

export function PlanOptions({ days, wordCount, isRestart, onChange }: Props) {
  const { today } = useStudy();
  const options = PLAN_OPTIONS.map((option) => ({
    ...option,
    preview: createPlan(option.days, wordCount, today, new Date(0)),
  }));
  const picked = options.find((option) => option.days === days) ?? options[0];

  return (
    <>
      <p className={styles.description}>
        앞으로 외울 단어는 {wordCount}개예요.
        <br />
        기간을 고르면 하루에 외울 개수를 맞춰 드려요.
      </p>
      <div className={styles.options} role="radiogroup" aria-label="기간">
        {options.map(({ days: value, name, preview }) => (
          <label key={value} className={styles.option}>
            <input
              className={styles.radio}
              type="radio"
              name="plan"
              checked={value === days}
              onChange={() => onChange(value)}
            />
            <span className={styles.days}>{value}일</span>
            <span className={styles.count}>하루 {preview.dailyWords}개</span>
            <span className={styles.name}>{name}</span>
            <span className={styles.detail}>
              약 {estimateMinutes(preview.dailyWords)}분,{" "}
              {formatDate(getArrivalDate(preview))} 도착
            </span>
          </label>
        ))}
      </div>
      <p className={styles.note}>
        마지막 {picked.preview.totalDays - picked.preview.newDays}일은 새 단어
        없이 복습만 해요.
        <br />
        {isRestart
          ? "오늘부터 다시 세고, 외운 기록은 그대로 남아요."
          : "모드와 기간은 나중에 바꿀 수 있어요."}
      </p>
    </>
  );
}
