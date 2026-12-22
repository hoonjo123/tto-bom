import { addDays, formatDate } from "./date";
import { getReviewMonster, type MonsterKind } from "./monster";
import { getArrivalDate, type Day, type Plan } from "./plan";
import type { FreeLesson } from "./freeLesson";
import { isLearned, type ProgressMap, type Review } from "./progress";

export type Practice = {
  href: string;
  title: string;
  count: number;
};

export type SignNode = {
  kind: "sign";
  key: string;
  chapter: number;
  state: "past" | "today" | "future";
  title: string;
  caption: string;
  ambush?: MonsterKind;
  practice?: Practice;
};

export type StopNode = {
  kind: "stop";
  key: string;
  chapter: number;
  state: "done" | "current" | "open" | "locked";
  type: "lesson" | "review";
  label: string;
  caption: string;
  order: number;
  href?: string;
  monster?: MonsterKind;
  practice?: Practice;
};

export type TrailNode = SignNode | StopNode;

export type Point = { x: number; y: number };

export const TRAIL_WIDTH = 390;

const LESSONS_PER_SECTION = 5;
const DAYS_PER_CHAPTER = 3;
const AMBUSH_GAP = 4;
const CENTER_X = TRAIL_WIDTH / 2;
const SIGN_SWAY = 70;
const STOP_X = [
  [100, 290, 146, 294, 96],
  [92, 112, 296, 268, 104],
  [294, 146, 92, 244, 298],
  [96, 244, 298, 136, 92],
];
const REVIEW_X = { left: 92, right: 298 };
const NODE_GAPS = [136, 164, 142, 172, 150];
const MASCOT_GAP = { stop: 206, sign: 236 };
const BRIDGE_GAP = 64;
const PADDING_BOTTOM = 160;
const PADDING_TOP = 150;

function getDayChapter(day: number): number {
  return Math.floor((day - 1) / DAYS_PER_CHAPTER);
}

function countByDate(dates: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  dates.forEach((date) => counts.set(date, (counts.get(date) ?? 0) + 1));
  return counts;
}

function buildPastSigns(
  plan: Plan,
  day: Day,
  progress: ProgressMap,
  reviews: Review[],
): SignNode[] {
  const learned = countByDate(
    Object.values(progress)
      .filter(isLearned)
      .map((item) => item.startedOn),
  );
  const reviewed = countByDate(reviews.map((item) => item.reviewedOn));

  return Array.from({ length: day.day - 1 }, (_, index) => {
    const date = addDays(plan.startDate, index);
    const learnedCount = learned.get(date);
    const reviewedCount = reviewed.get(date);
    const reviewCaption = reviewedCount
      ? `복습 ${reviewedCount}개`
      : "쉬었어요";
    return {
      kind: "sign",
      key: `day-${index + 1}`,
      chapter: getDayChapter(index + 1),
      state: "past",
      title: `${index + 1}일차`,
      caption: learnedCount ? `${learnedCount}단어` : reviewCaption,
      practice: learnedCount
        ? {
            href: `/practice?date=${date}`,
            title: `${index + 1}일차`,
            count: learnedCount,
          }
        : undefined,
    };
  });
}

function buildFutureSigns(plan: Plan, day: Day): SignNode[] {
  const remainingToday = day.upcomingLessons.reduce(
    (sum, size) => sum + size,
    0,
  );
  const lastNewDay = day.day < plan.newDays ? plan.newDays : plan.totalDays;
  const dailyCount = Math.ceil(
    (day.unseenCount - remainingToday) / Math.max(lastNewDay - day.day, 1),
  );
  let rest = day.unseenCount - remainingToday;

  return Array.from(
    { length: Math.max(plan.totalDays - day.day, 0) },
    (_, index) => {
      const order = day.day + index + 1;
      const count = Math.min(dailyCount, rest);
      rest -= count;
      const isLast = order === plan.totalDays;
      const wordCaption = count > 0 ? `${count}단어` : "복습";
      return {
        kind: "sign",
        key: `day-${order}`,
        chapter: getDayChapter(order),
        state: "future",
        title: isLast ? "도착" : `${order}일차`,
        caption: isLast
          ? formatDate(getArrivalDate(plan))
          : index === 0
            ? "내일 열려요"
            : wordCaption,
        ambush:
          index % AMBUSH_GAP === 1
            ? getReviewMonster(addDays(plan.startDate, order - 1), 0)
            : undefined,
      };
    },
  );
}

function buildTodayStops(day: Day, today: string): StopNode[] {
  const chapter = getDayChapter(day.day);
  const finished = day.finishedLessons.map(
    ({ length }, index): StopNode => ({
      kind: "stop",
      key: `lesson-${index + 1}`,
      chapter,
      state: "done",
      type: "lesson",
      label: `레슨 ${index + 1}`,
      caption: `${length}단어 끝냄`,
      order: index + 1,
      practice: {
        href: `/practice?lesson=${index + 1}`,
        title: `레슨 ${index + 1}`,
        count: length,
      },
    }),
  );
  const upcoming = day.upcomingLessons.map((size, index): StopNode => {
    const order = finished.length + index + 1;
    return {
      kind: "stop",
      key: `lesson-${order}`,
      chapter,
      state: index === 0 ? "current" : "locked",
      type: "lesson",
      label: `레슨 ${order}`,
      caption: `${size}단어`,
      order,
      href: index === 0 ? "/lesson" : undefined,
    };
  });
  const stops = [...finished, ...upcoming];
  if (day.dueWords.length === 0 && day.reviewedToday === 0) {
    return stops;
  }
  const isReviewDone = day.dueWords.length === 0;
  const isReviewOpen = upcoming.length === 0;
  return [
    ...stops,
    {
      kind: "stop",
      key: "review",
      chapter,
      monster: getReviewMonster(
        today,
        isReviewDone ? day.reviewedToday - 1 : day.reviewedToday,
      ),
      state: isReviewDone ? "done" : isReviewOpen ? "current" : "locked",
      type: "review",
      label: "복습",
      caption: isReviewDone
        ? `${day.reviewedToday}개 끝냄`
        : `${day.dueWords.length}개 남음`,
      order: stops.length + 1,
      href: !isReviewDone && isReviewOpen ? "/review" : undefined,
      practice: isReviewDone
        ? {
            href: "/practice?review=today",
            title: "복습",
            count: day.reviewedToday,
          }
        : undefined,
    },
  ];
}

export function buildTrail(
  plan: Plan,
  day: Day,
  progress: ProgressMap,
  reviews: Review[],
) {
  const stops = buildTodayStops(day, addDays(plan.startDate, day.day - 1));
  const todaySign: SignNode = {
    kind: "sign",
    key: `day-${day.day}`,
    chapter: getDayChapter(day.day),
    state: "today",
    title: `${day.day}일차`,
    caption:
      stops.length === 0
        ? "오늘은 쉬어 가는 날"
        : day.target > 0
          ? `오늘 ${day.target}단어`
          : "오늘은 복습하는 날",
  };
  const past = buildPastSigns(plan, day, progress, reviews);
  const nodes: TrailNode[] = [
    ...past,
    todaySign,
    ...stops,
    ...buildFutureSigns(plan, day),
  ];
  const openStop = nodes.findIndex(
    (node) => node.kind === "stop" && node.state === "current",
  );
  return {
    nodes,
    mascotIndex: openStop >= 0 ? openStop : past.length + stops.length,
    isDayDone: openStop < 0,
  };
}

function buildFreeStop(lesson: FreeLesson, isCurrent: boolean): StopNode {
  const { number, words, unseenWords } = lesson;
  const isDone = unseenWords.length === 0;
  const isStarted = unseenWords.length < words.length;
  const label = `레슨 ${number}`;
  return {
    kind: "stop",
    key: `lesson-${number}`,
    chapter: Math.floor((number - 1) / LESSONS_PER_SECTION),
    state: isDone ? "done" : isCurrent ? "current" : "open",
    type: "lesson",
    label,
    caption: isDone
      ? `${words.length}단어 끝냄`
      : `${unseenWords.length}단어${isStarted ? " 남음" : ""}`,
    order: number,
    href: isDone ? undefined : `/lesson?number=${number}`,
    practice: isDone
      ? {
          href: `/practice?free=${number}`,
          title: label,
          count: words.length,
        }
      : undefined,
  };
}

export function buildFreeTrail(lessons: FreeLesson[]) {
  const current = lessons.find((lesson) => lesson.unseenWords.length > 0);
  const nodes = lessons.flatMap((lesson, index): TrailNode[] => {
    const stop = buildFreeStop(lesson, lesson === current);
    if (index % LESSONS_PER_SECTION !== 0) {
      return [stop];
    }
    const section = lessons.slice(index, index + LESSONS_PER_SECTION);
    const isDone = section.every((item) => item.unseenWords.length === 0);
    const sign: SignNode = {
      kind: "sign",
      key: `section-${index}`,
      chapter: stop.chapter,
      state: isDone ? "past" : "future",
      title: `${index / LESSONS_PER_SECTION + 1}구간`,
      caption: `레슨 ${lesson.number}~${section[section.length - 1].number}`,
    };
    return [sign, stop];
  });
  const openStop = nodes.findIndex(
    (node) => node.kind === "stop" && node.state === "current",
  );
  return {
    nodes,
    mascotIndex: openStop >= 0 ? openStop : nodes.length - 1,
    isDayDone: openStop < 0,
  };
}

function getStopX(node: StopNode, order: number): number {
  const pattern = STOP_X[node.chapter % STOP_X.length];
  const x = pattern[order % pattern.length];
  if (node.type === "review") {
    return x < CENTER_X ? REVIEW_X.left : REVIEW_X.right;
  }
  return x;
}

function getGap(
  nodes: TrailNode[],
  index: number,
  mascotIndex: number,
): number {
  const node = nodes[index];
  const previous = nodes[index - 1];
  const gap =
    index - 1 === mascotIndex
      ? MASCOT_GAP[previous.kind]
      : NODE_GAPS[index % NODE_GAPS.length];
  return node.chapter === previous.chapter ? gap : gap + BRIDGE_GAP;
}

export function layoutTrail(nodes: TrailNode[], mascotIndex: number) {
  let offset = PADDING_BOTTOM;
  let stopCount = 0;
  const placed = nodes.map((node, index) => {
    if (index > 0) {
      offset += getGap(nodes, index, mascotIndex);
    }
    if (node.kind === "sign") {
      stopCount = 0;
      const sway =
        node.state === "today"
          ? 0
          : Math.round(Math.sin(index * 1.9) * SIGN_SWAY);
      return { x: CENTER_X + sway, offset };
    }
    const x = getStopX(node, stopCount);
    stopCount += 1;
    return { x, offset };
  });
  const height = offset + PADDING_TOP;
  const points = placed.map(
    (item): Point => ({ x: item.x, y: height - item.offset }),
  );
  return { points, height };
}

function getControls(from: Point, to: Point): [Point, Point] {
  const bend = (from.y - to.y) / 2;
  return [
    { x: from.x, y: from.y - bend },
    { x: to.x, y: to.y + bend },
  ];
}

export function toPath(points: Point[]): string {
  return points
    .map((point, index) => {
      if (index === 0) {
        return `M${point.x} ${point.y}`;
      }
      const [a, b] = getControls(points[index - 1], point);
      return `C${a.x} ${a.y} ${b.x} ${b.y} ${point.x} ${point.y}`;
    })
    .join(" ");
}

export function getPointOnPath(
  from: Point,
  to: Point,
  t: number,
): Point & { angle: number } {
  const [a, b] = getControls(from, to);
  const u = 1 - t;
  const at = (p0: number, p1: number, p2: number, p3: number) =>
    u ** 3 * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t ** 3 * p3;
  const slope = (p0: number, p1: number, p2: number, p3: number) =>
    3 * u * u * (p1 - p0) + 6 * u * t * (p2 - p1) + 3 * t * t * (p3 - p2);
  const dx = slope(from.x, a.x, b.x, to.x);
  const dy = slope(from.y, a.y, b.y, to.y);
  return {
    x: at(from.x, a.x, b.x, to.x),
    y: at(from.y, a.y, b.y, to.y),
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
