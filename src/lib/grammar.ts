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

export type GrammarItem = {
  name: string;
  value: string;
  isEnglish: boolean;
};

const COUNTABILITY_LABELS: Record<Countability, string> = {
  countable: "가산명사",
  uncountable: "불가산명사",
  both: "가산·불가산 둘 다",
  mostlyPlural: "가산명사, 주로 복수형",
  pluralOnly: "항상 복수형",
  sameForm: "단수·복수 같은 형태",
};

const grammarById = grammarData as Partial<Record<string, Grammar>>;

export function getGrammarItems(wordId: number): GrammarItem[] {
  const grammar = grammarById[wordId];
  if (!grammar) {
    return [];
  }
  if (grammar.kind === "verb") {
    return [
      { name: "과거", value: grammar.past, isEnglish: true },
      { name: "과거분사", value: grammar.participle, isEnglish: true },
      { name: "진행형", value: grammar.progressive, isEnglish: true },
    ];
  }
  const kind = {
    name: "종류",
    value: COUNTABILITY_LABELS[grammar.countability],
    isEnglish: false,
  };
  return grammar.plural
    ? [kind, { name: "복수형", value: grammar.plural, isEnglish: true }]
    : [kind];
}
