"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getExp, getGrowth } from "@/lib/growth";
import { buildDay } from "@/lib/plan";
import { createStudyRemote } from "@/lib/studyRemote";
import { StudyStore } from "@/lib/studyStore";
import { words } from "@/lib/words";

const StudyContext = createContext<StudyStore | null>(null);

type Props = {
  userId: string;
  children: ReactNode;
};

export function StudyProvider({ userId, children }: Props) {
  const [store] = useState(
    () =>
      new StudyStore(
        `ttobom:study:${userId}`,
        createStudyRemote(userId),
        window.localStorage,
      ),
  );

  useEffect(() => {
    const syncWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void store.sync();
      }
    };
    void store.sync();
    document.addEventListener("visibilitychange", syncWhenVisible);
    window.addEventListener("online", store.sync);
    return () => {
      document.removeEventListener("visibilitychange", syncWhenVisible);
      window.removeEventListener("online", store.sync);
    };
  }, [store]);

  return <StudyContext value={store}>{children}</StudyContext>;
}

export function useStudyStore() {
  const store = useContext(StudyContext);
  if (!store) {
    throw new Error("StudyProvider 안에서만 사용할 수 있습니다.");
  }
  return store;
}

export function useStudy() {
  const store = useStudyStore();
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
}

export function useGrowth() {
  const { progress, reviews } = useStudy();
  return useMemo(() => {
    const exp = getExp(progress, reviews);
    return { exp, ...getGrowth(exp) };
  }, [progress, reviews]);
}

export function useDay() {
  const { plan, progress, reviews, today } = useStudy();
  return useMemo(
    () => (plan ? buildDay(plan, words, progress, reviews, today) : null),
    [plan, progress, reviews, today],
  );
}
