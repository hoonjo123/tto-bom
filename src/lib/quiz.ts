import { getSenses, splitExample, words as allWords, type Word } from "./words";

export type ChoiceType = "meaning" | "word" | "blank" | "listen";

export type Question =
  | { kind: "intro"; key: string; word: Word }
  | { kind: "choice"; key: string; type: ChoiceType; word: Word; options: Word[] }
  | { kind: "match"; key: string; words: Word[] };

const OPTION_COUNT = 4;
const INTRO_SIZE = 3;
const MATCH_SIZE = 5;

let questionCount = 0;

function createKey(): string {
  questionCount += 1;
  return `q${questionCount}`;
}

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function chunk<T>(items: T[], maxSize: number): T[][] {
  const count = Math.ceil(items.length / maxSize);
  return Array.from({ length: count }, (_, index) =>
    items.slice(
      Math.round((index * items.length) / count),
      Math.round(((index + 1) * items.length) / count),
    ),
  );
}

export function hasSimilarMeaning(a: Word, b: Word): boolean {
  const normalize = (word: Word) =>
    getSenses(word.meaning).map((sense) => sense.replace(/\s/g, ""));
  const sensesOfB = normalize(b);
  return normalize(a).some((x) =>
    sensesOfB.some((y) => x === y || (x.length > 1 && y.length > 1 && (x.includes(y) || y.includes(x)))),
  );
}

export function pickOptions(word: Word): Word[] {
  const candidates = shuffle(
    allWords.filter((item) => item.id !== word.id && !hasSimilarMeaning(item, word)),
  ).sort((a, b) => Number(b.pos === word.pos) - Number(a.pos === word.pos));

  const picked: Word[] = [];
  for (const candidate of candidates) {
    if (picked.length === OPTION_COUNT - 1) {
      break;
    }
    if (picked.every((item) => !hasSimilarMeaning(item, candidate))) {
      picked.push(candidate);
    }
  }
  return shuffle([word, ...picked]);
}

export function createChoice(word: Word, type: ChoiceType): Question {
  const canFillBlank = splitExample(word)[1] !== "";
  return {
    kind: "choice",
    key: createKey(),
    type: type === "blank" && !canFillBlank ? "word" : type,
    word,
    options: pickOptions(word),
  };
}

function getWordId(question: Question): number | null {
  return question.kind === "match" ? null : question.word.id;
}

function separate(questions: Question[], previous: Question | undefined): Question[] {
  const rest = shuffle(questions);
  const result: Question[] = [];
  let lastId = previous ? getWordId(previous) : null;
  while (rest.length > 0) {
    const counts = new Map<number | null, number>();
    rest.forEach((item) => counts.set(getWordId(item), (counts.get(getWordId(item)) ?? 0) + 1));
    const available = rest.filter((item) => getWordId(item) !== lastId);
    const pool = available.length > 0 ? available : rest;
    const most = Math.max(...pool.map((item) => counts.get(getWordId(item)) ?? 0));
    const next = pool.find((item) => counts.get(getWordId(item)) === most) ?? pool[0];
    rest.splice(rest.indexOf(next), 1);
    result.push(next);
    lastId = getWordId(next);
  }
  return result;
}

function createMatch(words: Word[]): Question[] {
  return words.length < 2 ? [] : [{ kind: "match", key: createKey(), words }];
}

export function buildLesson(words: Word[], canListen: boolean): Question[] {
  const questions: Question[] = [];

  chunk(words, INTRO_SIZE).forEach((group) => {
    questions.push(
      ...group.map((word): Question => ({ kind: "intro", key: createKey(), word })),
    );
    questions.push(
      ...separate(
        group.map((word) => createChoice(word, "meaning")),
        questions.at(-1),
      ),
    );
  });

  chunk(words, MATCH_SIZE).forEach((group) => questions.push(...createMatch(group)));

  questions.push(
    ...separate(
      words.flatMap((word) => [
        createChoice(word, "blank"),
        createChoice(word, canListen ? "listen" : "word"),
      ]),
      questions.at(-1),
    ),
  );
  return questions;
}

export function buildReview(words: Word[], canListen: boolean): Question[] {
  const types: ChoiceType[] = canListen
    ? ["blank", "meaning", "listen", "word"]
    : ["blank", "meaning", "word"];
  return shuffle(words).map((word, index) =>
    createChoice(word, types[index % types.length]),
  );
}

export function retry(question: Question): Question {
  return question.kind === "choice" ? createChoice(question.word, question.type) : question;
}

export function removeWord(questions: Question[], wordId: number): Question[] {
  return questions.flatMap((question): Question[] => {
    if (question.kind !== "match") {
      return question.word.id === wordId ? [] : [question];
    }
    const words = question.words.filter((word) => word.id !== wordId);
    return words.length < 2 ? [] : [{ ...question, words }];
  });
}

export function replaceListening(questions: Question[]): Question[] {
  return questions.map((question) =>
    question.kind === "choice" && question.type === "listen"
      ? { ...question, key: createKey(), type: "word" }
      : question,
  );
}
