import type { Plan, PlanDays, StudyMode } from "./plan";
import type { Note, Progress, Review } from "./progress";
import { getSupabase } from "./supabase";

export type StudyData = {
  progress: Progress[];
  reviews: Review[];
  notes: Note[];
  plan: Plan | null;
};

export type StudyRemote = {
  fetchAll: () => Promise<StudyData>;
  save: (data: StudyData) => Promise<void>;
};

type ProgressRow = {
  word_id: number;
  stage: number;
  known: boolean;
  started_on: string;
  next_review: string;
  updated_at: string;
};

type ReviewRow = {
  word_id: number;
  reviewed_on: string;
};

type NoteRow = {
  word_id: number;
  is_saved: boolean;
  updated_at: string;
};

type PlanRow = {
  mode: StudyMode;
  base_days: PlanDays;
  total_days: number;
  new_days: number;
  daily_words: number;
  start_date: string;
  updated_at: string;
};

const PAGE_SIZE = 1000;

export function createStudyRemote(userId: string): StudyRemote {
  async function fetchRows<Row>(
    table: string,
    columns: string,
    orderBy: string[],
  ): Promise<Row[]> {
    const rows: Row[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      let query = getSupabase().from(table).select(columns).eq("user_id", userId);
      orderBy.forEach((column) => {
        query = query.order(column);
      });
      const { data, error } = await query
        .range(from, from + PAGE_SIZE - 1)
        .overrideTypes<Row[], { merge: false }>();
      if (error) {
        throw error;
      }
      const page = data as Row[];
      rows.push(...page);
      if (page.length < PAGE_SIZE) {
        return rows;
      }
    }
  }

  return {
    async fetchAll() {
      const [progress, reviews, notes, plans] = await Promise.all([
        fetchRows<ProgressRow>(
          "word_progress",
          "word_id, stage, known, started_on, next_review, updated_at",
          ["word_id"],
        ),
        fetchRows<ReviewRow>("word_reviews", "word_id, reviewed_on", [
          "reviewed_on",
          "word_id",
        ]),
        fetchRows<NoteRow>("word_notes", "word_id, is_saved, updated_at", [
          "word_id",
        ]),
        fetchRows<PlanRow>(
          "plans",
          "mode, base_days, total_days, new_days, daily_words, start_date, updated_at",
          ["user_id"],
        ),
      ]);
      const plan = plans[0];
      return {
        progress: progress.map((row) => ({
          wordId: row.word_id,
          stage: row.stage,
          known: row.known,
          startedOn: row.started_on,
          nextReview: row.next_review,
          updatedAt: new Date(row.updated_at).toISOString(),
        })),
        reviews: reviews.map((row) => ({
          wordId: row.word_id,
          reviewedOn: row.reviewed_on,
        })),
        notes: notes.map((row) => ({
          wordId: row.word_id,
          isSaved: row.is_saved,
          updatedAt: new Date(row.updated_at).toISOString(),
        })),
        plan: plan
          ? {
              mode: plan.mode,
              baseDays: plan.base_days,
              totalDays: plan.total_days,
              newDays: plan.new_days,
              dailyWords: plan.daily_words,
              startDate: plan.start_date,
              updatedAt: new Date(plan.updated_at).toISOString(),
            }
          : null,
      };
    },

    async save({ progress, reviews, notes, plan }) {
      const supabase = getSupabase();
      const requests = [];
      if (plan) {
        requests.push(
          supabase.from("plans").upsert({
            user_id: userId,
            mode: plan.mode,
            base_days: plan.baseDays,
            total_days: plan.totalDays,
            new_days: plan.newDays,
            daily_words: plan.dailyWords,
            start_date: plan.startDate,
            updated_at: plan.updatedAt,
          }),
        );
      }
      if (progress.length > 0) {
        requests.push(
          supabase.from("word_progress").upsert(
            progress.map((item) => ({
              user_id: userId,
              word_id: item.wordId,
              stage: item.stage,
              known: item.known,
              started_on: item.startedOn,
              next_review: item.nextReview,
              updated_at: item.updatedAt,
            })),
          ),
        );
      }
      if (reviews.length > 0) {
        requests.push(
          supabase.from("word_reviews").upsert(
            reviews.map((item) => ({
              user_id: userId,
              word_id: item.wordId,
              reviewed_on: item.reviewedOn,
            })),
            { ignoreDuplicates: true },
          ),
        );
      }
      if (notes.length > 0) {
        requests.push(
          supabase.from("word_notes").upsert(
            notes.map((item) => ({
              user_id: userId,
              word_id: item.wordId,
              is_saved: item.isSaved,
              updated_at: item.updatedAt,
            })),
          ),
        );
      }
      const results = await Promise.all(requests);
      const failed = results.find((result) => result.error);
      if (failed?.error) {
        throw failed.error;
      }
    },
  };
}
