import { toDateKey } from "./date";
import {
  createPlan,
  DEFAULT_PLAN_DAYS,
  extendPlan,
  getUnseenWords,
  type Plan,
  type PlanDays,
} from "./plan";
import {
  isDue,
  learn,
  review,
  setKnown,
  type NoteMap,
  type Progress,
  type ProgressMap,
  type Review,
} from "./progress";
import type { StudyData, StudyRemote } from "./studyRemote";
import { words } from "./words";

export type StudySnapshot = {
  progress: ProgressMap;
  reviews: Review[];
  notes: NoteMap;
  plan: Plan | null;
  today: string;
  isReady: boolean;
  hasError: boolean;
};

type Cache = {
  progress: ProgressMap;
  reviews: Review[];
  notes?: NoteMap;
  plan: Plan | null;
  pendingWords: number[];
  pendingReviews: Review[];
  pendingNotes?: number[];
  isPlanPending: boolean;
};

type CacheStorage = Pick<Storage, "getItem" | "setItem">;

type Versioned = {
  wordId: number;
  updatedAt: string;
};

function mergeNewest<Item extends Versioned>(
  remoteItems: Item[],
  localItems: Record<number, Item>,
  pending: Set<number>,
): Record<number, Item> {
  const merged: Record<number, Item> = Object.fromEntries(
    remoteItems.map((item) => [item.wordId, item]),
  );
  for (const local of Object.values(localItems)) {
    const remote = merged[local.wordId];
    if (remote && remote.updatedAt > local.updatedAt) {
      pending.delete(local.wordId);
    } else {
      merged[local.wordId] = local;
    }
  }
  return merged;
}

function clearPushed<Item extends Versioned>(
  pushed: Item[],
  current: Record<number, Item>,
  pending: Set<number>,
) {
  pushed
    .filter((item) => current[item.wordId] === item)
    .forEach((item) => pending.delete(item.wordId));
}

const getReviewKey = (item: Review) => `${item.reviewedOn}:${item.wordId}`;

const SYNC_INTERVAL_MS = 5 * 60 * 1000;

export class StudyStore {
  private snapshot: StudySnapshot;
  private pendingWords: Set<number>;
  private pendingReviews: Review[];
  private pendingNotes: Set<number>;
  private isPlanPending: boolean;
  private listeners = new Set<() => void>();
  private pushing: Promise<void> | null = null;
  private syncedAt = 0;

  constructor(
    private readonly cacheKey: string,
    private readonly remote: StudyRemote,
    private readonly storage: CacheStorage,
  ) {
    const cache = this.readCache();
    this.pendingWords = new Set(cache?.pendingWords);
    this.pendingReviews = cache?.pendingReviews ?? [];
    this.pendingNotes = new Set(cache?.pendingNotes);
    this.isPlanPending = cache?.isPlanPending ?? false;
    this.snapshot = {
      progress: cache?.progress ?? {},
      reviews: cache?.reviews ?? [],
      notes: cache?.notes ?? {},
      plan: cache?.plan ? { ...cache.plan, mode: cache.plan.mode ?? "plan" } : null,
      today: toDateKey(new Date()),
      isReady: cache !== null,
      hasError: false,
    };
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  startPlan = (days: PlanDays) => {
    const now = new Date();
    const count = getUnseenWords(words, this.snapshot.progress).length;
    this.savePlan(createPlan(days, count, toDateKey(now), now));
  };

  startFreeMode = () => {
    const now = new Date();
    const plan =
      this.snapshot.plan ??
      createPlan(DEFAULT_PLAN_DAYS, words.length, toDateKey(now), now);
    this.savePlan({ ...plan, mode: "free", updatedAt: now.toISOString() });
  };

  extendCurrentPlan = () => {
    const { plan, progress } = this.snapshot;
    if (!plan) {
      return;
    }
    const now = new Date();
    const count = getUnseenWords(words, progress).length;
    this.savePlan(extendPlan(plan, count, toDateKey(now), now));
  };

  completeLesson = (wordIds: number[]) => {
    const now = new Date();
    this.saveProgress(wordIds.map((id) => learn(id, now)), now);
  };

  completeReviews = (wordIds: number[], mistakes: ReadonlySet<number>) => {
    const now = new Date();
    const today = toDateKey(now);
    const items = wordIds
      .map((id) => this.snapshot.progress[id])
      .filter((item) => item && isDue(item, today));
    const records = items.map(({ wordId }) => ({ wordId, reviewedOn: today }));
    this.pendingReviews = [...this.pendingReviews, ...records];
    this.update({ reviews: [...this.snapshot.reviews, ...records] });
    this.saveProgress(
      items.map((item) => review(item, !mistakes.has(item.wordId), now)),
      now,
    );
  };

  markKnown = (wordId: number, known: boolean) => {
    const now = new Date();
    this.saveProgress([setKnown(wordId, known, now)], now);
  };

  setNote = (wordId: number, isSaved: boolean) => {
    if ((this.snapshot.notes[wordId]?.isSaved ?? false) === isSaved) {
      return;
    }
    const note = { wordId, isSaved, updatedAt: new Date().toISOString() };
    this.pendingNotes.add(wordId);
    this.update({ notes: { ...this.snapshot.notes, [wordId]: note } });
    this.writeCache();
    void this.push();
  };

  refresh = () => {
    const isFresh = Date.now() - this.syncedAt < SYNC_INTERVAL_MS;
    if (isFresh && !this.snapshot.hasError) {
      this.update({ today: toDateKey(new Date()) });
    } else {
      void this.sync();
    }
  };

  sync = async () => {
    this.update({ today: toDateKey(new Date()) });
    try {
      this.merge(await this.remote.fetchAll());
      this.syncedAt = Date.now();
      this.writeCache();
    } catch {
      this.update({ hasError: true });
      return;
    }
    await this.push();
  };

  private savePlan(plan: Plan) {
    this.isPlanPending = true;
    this.update({ plan, today: toDateKey(new Date()) });
    this.writeCache();
    void this.push();
  }

  private saveProgress(items: Progress[], now: Date) {
    const progress = { ...this.snapshot.progress };
    items.forEach((item) => {
      progress[item.wordId] = item;
      this.pendingWords.add(item.wordId);
    });
    this.update({ progress, today: toDateKey(now) });
    this.writeCache();
    void this.push();
  }

  private push(): Promise<void> {
    this.pushing ??= this.pushPending().finally(() => {
      this.pushing = null;
    });
    return this.pushing;
  }

  private async pushPending() {
    while (
      this.pendingWords.size > 0 ||
      this.pendingReviews.length > 0 ||
      this.pendingNotes.size > 0 ||
      this.isPlanPending
    ) {
      const progress = [...this.pendingWords].map((id) => this.snapshot.progress[id]);
      const reviews = this.pendingReviews;
      const notes = [...this.pendingNotes].map((id) => this.snapshot.notes[id]);
      const plan = this.isPlanPending ? this.snapshot.plan : null;
      try {
        await this.remote.save({ progress, reviews, notes, plan });
      } catch {
        this.update({ hasError: true });
        return;
      }
      clearPushed(progress, this.snapshot.progress, this.pendingWords);
      clearPushed(notes, this.snapshot.notes, this.pendingNotes);
      this.pendingReviews = this.pendingReviews.filter((item) => !reviews.includes(item));
      if (this.snapshot.plan === plan) {
        this.isPlanPending = false;
      }
      this.writeCache();
    }
    this.update({ hasError: false });
  }

  private merge(data: StudyData) {
    const reviews = new Map(
      [...data.reviews, ...this.snapshot.reviews].map((item) => [getReviewKey(item), item]),
    );

    const local = this.snapshot.plan;
    const isRemotePlanNewer =
      data.plan !== null && (!local || data.plan.updatedAt > local.updatedAt);
    if (isRemotePlanNewer) {
      this.isPlanPending = false;
    }

    this.update({
      progress: mergeNewest(
        data.progress,
        this.snapshot.progress,
        this.pendingWords,
      ),
      notes: mergeNewest(data.notes, this.snapshot.notes, this.pendingNotes),
      reviews: [...reviews.values()],
      plan: isRemotePlanNewer ? data.plan : local,
      isReady: true,
      hasError: false,
    });
  }

  private update(change: Partial<StudySnapshot>) {
    this.snapshot = { ...this.snapshot, ...change };
    this.listeners.forEach((listener) => listener());
  }

  private readCache(): Cache | null {
    try {
      const raw = this.storage.getItem(this.cacheKey);
      return raw ? (JSON.parse(raw) as Cache) : null;
    } catch {
      return null;
    }
  }

  private writeCache() {
    const { progress, reviews, notes, plan } = this.snapshot;
    const cache: Cache = {
      progress,
      reviews,
      notes,
      plan,
      pendingWords: [...this.pendingWords],
      pendingReviews: this.pendingReviews,
      pendingNotes: [...this.pendingNotes],
      isPlanPending: this.isPlanPending,
    };
    try {
      this.storage.setItem(this.cacheKey, JSON.stringify(cache));
    } catch {
      return;
    }
  }
}
