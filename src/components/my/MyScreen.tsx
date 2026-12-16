"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Credit } from "@/components/layout/Credit";
import { Page } from "@/components/layout/Page";
import { GrowthCard } from "@/components/growth/GrowthCard";
import { SaveNotice } from "@/components/study/SaveNotice";
import { useStudy } from "@/components/study/StudyProvider";
import button from "@/components/ui/button.module.css";
import { formatDate } from "@/lib/date";
import { getArrivalDate, type Plan } from "@/lib/plan";
import { getStats } from "@/lib/progress";
import { words } from "@/lib/words";
import { AccentSetting } from "./AccentSetting";
import { Calendar } from "./Calendar";
import { EffectSetting } from "./EffectSetting";
import { ThemeSetting } from "./ThemeSetting";
import styles from "./MyScreen.module.css";

function getModeText(plan: Plan | null): string {
  if (!plan) {
    return "아직 고른 모드가 없어요";
  }
  return plan.mode === "free"
    ? "일반 모드"
    : `${plan.baseDays}일 플랜, ${formatDate(getArrivalDate(plan))} 도착`;
}

export function MyScreen() {
  const { account, logout } = useAuth();
  const { plan, progress, reviews, today } = useStudy();
  const stats = useMemo(() => getStats(progress, reviews), [progress, reviews]);

  return (
    <Page>
      <SaveNotice />
      <section>
        <h1 className={styles.heroTitle}>지금까지 공부한 단어</h1>
        <p className={styles.total}>
          <strong className={styles.number}>{stats.learned}</strong> /{" "}
          {words.length - stats.known}개
        </p>
      </section>
      <GrowthCard />
      <Calendar
        progress={progress}
        studyDates={stats.studyDates}
        today={today}
      />
      <AccentSetting />
      <EffectSetting />
      <ThemeSetting />
      <div className={styles.row}>
        <span>{getModeText(plan)}</span>
        <Link className={button.secondary} href="/plan">
          {plan ? "모드 바꾸기" : "모드 고르기"}
        </Link>
      </div>
      <div className={styles.row}>
        <span className={styles.email}>{account?.email}</span>
        <button className={button.secondary} onClick={logout}>
          로그아웃
        </button>
      </div>
      <Credit />
    </Page>
  );
}
