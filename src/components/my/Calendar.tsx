"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/date";
import { isLearned, type ProgressMap } from "@/lib/progress";
import styles from "./Calendar.module.css";

type Props = {
  progress: ProgressMap;
  studyDates: ReadonlySet<string>;
  today: string;
};

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function moveMonth(month: string, amount: number): string {
  const [year, order] = month.split("-").map(Number);
  const moved = new Date(year, order - 1 + amount, 1);
  return `${moved.getFullYear()}-${String(moved.getMonth() + 1).padStart(2, "0")}`;
}

function getTone(count: number): string {
  if (count >= 17) {
    return styles.many;
  }
  if (count >= 8) {
    return styles.some;
  }
  return count > 0 ? styles.few : "";
}

export function Calendar({ progress, studyDates, today }: Props) {
  const [month, setMonth] = useState(today.slice(0, 7));

  const learnedCounts = useMemo(() => {
    const counts = new Map<string, number>();
    Object.values(progress)
      .filter(isLearned)
      .forEach(({ startedOn }) =>
        counts.set(startedOn, (counts.get(startedOn) ?? 0) + 1),
      );
    return counts;
  }, [progress]);

  const [year, order] = month.split("-").map(Number);
  const firstWeekday = new Date(year, order - 1, 1).getDay();
  const dates = Array.from(
    { length: new Date(year, order, 0).getDate() },
    (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`,
  );
  const firstMonth = [...studyDates, today].sort()[0].slice(0, 7);

  return (
    <section className={styles.calendar} aria-label="학습 기록">
      <div className={styles.header}>
        <button
          className={styles.arrow}
          onClick={() => setMonth(moveMonth(month, -1))}
          disabled={month <= firstMonth}
          aria-label="이전 달"
        >
          <Icon name="previous" size={20} />
        </button>
        <h2 className={styles.month} aria-live="polite">
          {year}년 {order}월
        </h2>
        <button
          className={styles.arrow}
          onClick={() => setMonth(moveMonth(month, 1))}
          disabled={month >= today.slice(0, 7)}
          aria-label="다음 달"
        >
          <Icon name="next" size={20} />
        </button>
      </div>
      <div className={styles.weekdays} aria-hidden="true">
        {WEEKDAYS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <ol className={styles.days}>
        {dates.map((date, index) => {
          const count = learnedCounts.get(date) ?? 0;
          return (
            <li
              key={date}
              className={`${styles.day} ${getTone(count)}`}
              style={index === 0 ? { gridColumnStart: firstWeekday + 1 } : undefined}
              aria-label={`${formatDate(date)}, 새 단어 ${count}개`}
              aria-current={date === today ? "date" : undefined}
            >
              <span>{index + 1}</span>
              <span className={styles.count}>
                {count || (studyDates.has(date) ? "·" : "")}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
