import { getDrill, getReasonText } from "./drills";
import {
  getSenses,
  getShortMeaning,
  splitExample,
  words as allWords,
  type Word,
} from "./words";

export type ChoiceType = "meaning" | "word" | "listen" | "blank" | "form";

export type Option = {
  text: string;
  isAnswer: boolean;
};

export type Sentence = {
  parts: [string, string, string];
  translation: string;
};

export type Question =
  | { kind: "intro"; key: string; word: Word }
  | {
      kind: "choice";
      key: string;
      type: ChoiceType;
      word: Word;
      options: Option[];
      sentence: Sentence | null;
      reason: string | null;
    }
  | { kind: "match"; key: string; words: Word[] };

export type Choice = Extract<Question, { kind: "choice" }>;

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
    sensesOfB.some(
      (y) =>
        x === y ||
        (x.length > 1 && y.length > 1 && (x.includes(y) || y.includes(x))),
    ),
  );
}

function pickOtherWords(word: Word): Word[] {
  const candidates = shuffle(
    allWords.filter(
      (item) => item.id !== word.id && !hasSimilarMeaning(item, word),
    ),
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
  return picked;
}

function createOptions(answer: string, others: string[]): Option[] {
  return shuffle([
    { text: answer, isAnswer: true },
    ...others.map((text) => ({ text, isAnswer: false })),
  ]);
}

function createWordChoice(
  word: Word,
  type: "meaning" | "word" | "listen",
): Choice {
  const getText = type === "word" ? (item: Word) => item.word : getShortMeaning;
  return {
    kind: "choice",
    key: createKey(),
    type,
    word,
    options: createOptions(getText(word), pickOtherWords(word).map(getText)),
    sentence: null,
    reason: null,
  };
}

function createBlank(word: Word): Choice {
  const parts = splitExample(word);
  const drill = getDrill(word.id);
  if (!drill || parts[1] === "") {
    return createWordChoice(word, "word");
  }
  return {
    kind: "choice",
    key: createKey(),
    type: "blank",
    word,
    options: createOptions(parts[1], drill.blank),
    sentence: { parts, translation: word.exampleKo },
    reason: null,
  };
}

function createForm(word: Word): Choice {
  const drill = getDrill(word.id);
  if (!drill) {
    return createWordChoice(word, "word");
  }
  const { sentence, translation, options, reason } = drill;
  const [before, answer, after] = sentence.split("*");
  return {
    kind: "choice",
    key: createKey(),
    type: reason === "vocabulary" ? "blank" : "form",
    word,
    options: createOptions(answer, options),
    sentence: { parts: [before, answer, after], translation },
    reason: getReasonText(reason),
  };
}

function createQuestion(word: Word, type: ChoiceType): Choice {
  switch (type) {
    case "blank":
      return createBlank(word);
    case "form":
      return createForm(word);
    default:
      return createWordChoice(word, type);
  }
}

function getWordId(question: Question): number | null {
  return question.kind === "match" ? null : question.word.id;
}

function separate(
  questions: Question[],
  previous: Question | undefined,
): Question[] {
  const rest = shuffle(questions);
  const result: Question[] = [];
  let lastId = previous ? getWordId(previous) : null;
  while (rest.length > 0) {
    const counts = new Map<number | null, number>();
    rest.forEach((item) =>
      counts.set(getWordId(item), (counts.get(getWordId(item)) ?? 0) + 1),
    );
    const available = rest.filter((item) => getWordId(item) !== lastId);
    const pool = available.length > 0 ? available : rest;
    const most = Math.max(
      ...pool.map((item) => counts.get(getWordId(item)) ?? 0),
    );
    const next =
      pool.find((item) => counts.get(getWordId(item)) === most) ?? pool[0];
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

  const ask = (group: Word[], types: ChoiceType[]) => {
    questions.push(
      ...separate(
        group.flatMap((word) =>
          types.map((type) => createQuestion(word, type)),
        ),
        questions.at(-1),
      ),
    );
  };

  chunk(words, INTRO_SIZE).forEach((group) => {
    questions.push(
      ...group.map(
        (word): Question => ({ kind: "intro", key: createKey(), word }),
      ),
    );
    ask(group, ["meaning"]);
  });

  chunk(words, MATCH_SIZE).forEach((group) =>
    questions.push(...createMatch(group)),
  );

  ask(words, ["blank", canListen ? "listen" : "word"]);
  ask(words, ["form", canListen ? "word" : "meaning"]);
  return questions;
}

export function buildReview(words: Word[], canListen: boolean): Question[] {
  const types: ChoiceType[] = [
    "form",
    "word",
    "blank",
    canListen ? "listen" : "meaning",
  ];
  return shuffle(words).map((word, index) =>
    createQuestion(word, types[index % types.length]),
  );
}

export function buildChat(word: Word): Choice {
  const [create] = shuffle([
    () => createWordChoice(word, "meaning"),
    () => createWordChoice(word, "word"),
    () => createBlank(word),
    () => createForm(word),
  ]);
  return create();
}

export function retry(question: Question): Question {
  return question.kind === "choice"
    ? { ...question, key: createKey(), options: shuffle(question.options) }
    : question;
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
      ? { ...question, key: createKey(), type: "meaning" }
      : question,
  );
}
