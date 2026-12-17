"use client";

import { useMemo, useState } from "react";
import { SaveNotice } from "@/components/study/SaveNotice";
import { useStudy, useStudyStore } from "@/components/study/StudyProvider";
import button from "@/components/ui/button.module.css";
import { formatDate } from "@/lib/date";
import { extendPlan, getArrivalDate, type Day, type Plan } from "@/lib/plan";
import { buildTrail } from "@/lib/trail";
import { Trail } from "./Trail";
import { TrailHeader } from "./TrailHeader";
import styles from "./TrailScreen.module.css";

type Props = {
  plan: Plan;
  day: Day;
};

export function PlanTrail({ plan, day }: Props) {
  const { progress, reviews, today } = useStudy();
  const { extendCurrentPlan } = useStudyStore();
  const [isExtensionHidden, setIsExtensionHidden] = useState(false);
  const trail = useMemo(
    () => buildTrail(plan, day, progress, reviews),
    [plan, day, progress, reviews],
  );
  const extended = extendPlan(plan, day.unseenCount, today, new Date(0));

  return (
    <main className={styles.page}>
      <TrailHeader
        title={`${day.day}일째 산책`}
        description={`${plan.baseDays}일 플랜, ${formatDate(getArrivalDate(plan))} 도착`}
      />
      <div className={styles.notices}>
        <SaveNotice />
        {day.isOverloaded && !isExtensionHidden && (
          <section className={styles.notice}>
            <p>
              남은 단어가 많아서 오늘 {day.target}개예요.
              <br />
              도착일을 {formatDate(getArrivalDate(extended))}로 늘리면 하루{" "}
              {plan.dailyWords}개로 줄어요.
            </p>
            <div className={styles.noticeActions}>
              <button className={button.secondary} onClick={extendCurrentPlan}>
                도착일 늘리기
              </button>
              <button
                className={styles.keep}
                onClick={() => setIsExtensionHidden(true)}
              >
                그대로 갈게요
              </button>
            </div>
          </section>
        )}
      </div>
      <Trail
        {...trail}
        finishedMessage="오늘 산책 끝!"
        canStudyMore={day.unseenCount > 0}
      />
    </main>
  );
}
