"use client";

import { PlanPicker } from "@/components/plan/PlanPicker";
import { useDay, useStudy } from "@/components/study/StudyProvider";
import { FreeTrail } from "./FreeTrail";
import { PlanTrail } from "./PlanTrail";

export function TrailScreen() {
  const { plan } = useStudy();
  const day = useDay();

  if (!plan || !day) {
    return <PlanPicker />;
  }
  return plan.mode === "free" ? (
    <FreeTrail
      dueCount={day.dueWords.length}
      reviewedCount={day.reviewedToday}
    />
  ) : (
    <PlanTrail plan={plan} day={day} />
  );
}
