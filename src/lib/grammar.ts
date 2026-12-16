import grammarData from "@/data/grammar.json";

type Countability =
  | "countable"
  | "uncountable"
  | "both"
  | "mostlyPlural"
  | "pluralOnly"
  | "sameForm";

type Grammar =
  | {
      kind: "verb";
      past: string;
      participle: string;
      progressive: string;
    }
  | {
      kind: "noun";
      countability: Countability;
      plural?: string;
    };

type WordForm = {
  name: string;
  value: string;
};

export type WordGrammar = {
  tags: string[];
  forms: WordForm[];
};

const COUNTABILITY_TAGS: Record<Countability, string[]> = {
  countable: ["가산"],
  uncountable: ["불가산"],
  both: ["가산", "불가산"],
  mostlyPlural: ["가산", "주로 복수형"],
  pluralOnly: ["항상 복수형"],
  sameForm: ["단수·복수 같은 형태"],
};

const grammarById = grammarData as Partial<Record<string, Grammar>>;

export function getWordGrammar(wordId: number): WordGrammar | null {
  const grammar = grammarById[wordId];
  if (!grammar) {
    return null;
  }
  if (grammar.kind === "verb") {
    return {
      tags: [],
      forms: [
        { name: "과거", value: grammar.past },
        { name: "과거분사", value: grammar.participle },
        { name: "진행형", value: grammar.progressive },
      ],
    };
  }
  return {
    tags: COUNTABILITY_TAGS[grammar.countability],
    forms: grammar.plural ? [{ name: "복수형", value: grammar.plural }] : [],
  };
}
