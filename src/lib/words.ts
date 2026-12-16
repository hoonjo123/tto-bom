import pronunciationData from "@/data/pronunciations.json";
import usageData from "@/data/usages.json";
import data from "@/data/words.json";

export type Word = {
  id: number;
  word: string;
  pos: string;
  meaning: string;
  example: string;
  exampleKo: string;
  topic: string;
};

export type Usage = Pick<
  Word,
  "word" | "pos" | "meaning" | "example" | "exampleKo"
>;

export const words: Word[] = data;

const wordById = new Map(words.map((word) => [word.id, word]));

const usagesById: Partial<Record<string, Usage[]>> = usageData;

const pronunciationById: Partial<Record<string, string>> = pronunciationData;

export function getPronunciation(wordId: number): string | undefined {
  return pronunciationById[wordId];
}

export function getUsages(wordId: number): Usage[] {
  return usagesById[wordId] ?? [];
}

export function getWords(ids: number[]): Word[] {
  return ids.flatMap((id) => wordById.get(id) ?? []);
}

const VARIABLE_ENDING = /[ey]$/;

export function splitExample({
  word,
  example,
}: Pick<Word, "word" | "example">): [string, string, string] {
  const stem = word.replace(VARIABLE_ENDING, "");
  const match = new RegExp(`(?<!\\p{L})${stem}\\p{L}*`, "iu").exec(example);
  if (!match) {
    return [example, "", ""];
  }
  const end = match.index + match[0].length;
  return [example.slice(0, match.index), match[0], example.slice(end)];
}

export function getSenses(meaning: string): string[] {
  return meaning
    .replace(/\([^)]*\)/g, " ")
    .split(/[,;]/)
    .map((sense) => sense.trim())
    .filter(Boolean);
}

export function getShortMeaning({ meaning }: Pick<Word, "meaning">): string {
  return getSenses(meaning)[0] ?? meaning;
}
