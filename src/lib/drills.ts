import drillData from "@/data/drills.json";

type Reason =
  | "plural"
  | "singular"
  | "noun"
  | "uncountable"
  | "toVerb"
  | "modal"
  | "request"
  | "plainVerb"
  | "past"
  | "passive"
  | "perfect"
  | "progressive"
  | "gerund"
  | "thirdPerson"
  | "present"
  | "participle"
  | "beforeNoun"
  | "afterBe"
  | "adverb"
  | "modifier"
  | "state"
  | "goVerb"
  | "vocabulary";

type Drill = {
  blank: string[];
  sentence: string;
  translation: string;
  options: string[];
  reason: Reason;
};

const REASON_TEXTS: Record<Reason, string | null> = {
  plural: "여럿을 말하니까 복수형이에요.",
  singular: "하나를 말하니까 단수형이에요.",
  noun: "이 자리에는 명사가 와야 해요.",
  uncountable: "셀 수 없는 명사라 -s를 붙이지 않아요.",
  toVerb: "이 to 뒤에는 동사원형이 와요.",
  modal: "can, will, must 같은 조동사 뒤에는 동사원형이 와요.",
  request: "부탁하거나 시키는 말은 동사원형으로 써요.",
  plainVerb: "do, let, can이 앞에 있으면 동사원형을 써요.",
  past: "지난 일을 말하니까 과거형이에요.",
  passive: "‘~되다’라는 뜻이라 be동사 뒤에 과거분사를 써요.",
  perfect: "have, has 뒤에는 과거분사가 와요.",
  progressive: "하고 있는 일이라 be동사 뒤에 -ing를 써요.",
  gerund: "전치사 뒤에서는 동사에 -ing를 붙여요.",
  thirdPerson: "주어가 하나이고 평소 일을 말하니까 동사에 -s를 붙여요.",
  present: "주어가 여럿이거나 we, you라서 동사에 -s를 붙이지 않아요.",
  participle: "‘~된’이라는 뜻으로 명사를 꾸미니까 과거분사예요.",
  beforeNoun: "뒤에 있는 명사를 꾸미니까 형용사예요.",
  afterBe: "주어가 어떤 상태인지 설명하니까 형용사 자리예요.",
  adverb: "‘어떻게’를 나타내면서 동사를 꾸미니까 부사예요.",
  modifier: "바로 뒤의 말을 꾸미니까 부사예요.",
  state: "바로 앞의 말이 어떤 상태인지 설명하니까 형용사예요.",
  goVerb: "‘~하러 가다’는 go 뒤에 -ing를 써요.",
  vocabulary: null,
};

const drillById = drillData as Partial<Record<string, Drill>>;

export function getDrill(wordId: number): Drill | undefined {
  return drillById[wordId];
}

export function getReasonText(reason: Reason): string | null {
  return REASON_TEXTS[reason];
}
