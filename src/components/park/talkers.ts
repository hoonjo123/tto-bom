import type { Talker } from "@/lib/park/callers";

export const TALKERS: Record<Talker, { name: string; hello: string }> = {
  dad: {
    name: "아빠 토끼",
    hello: "또미야, 잠깐만! 단어 하나가 생각이 안 나네.",
  },
  mom: { name: "엄마 토끼", hello: "또미 왔구나! 이것 좀 도와줄래?" },
  boy: { name: "노란 셔츠 토끼", hello: "또미야! 나 단어 까먹었어." },
  girl: { name: "꼬마 토끼", hello: "또미야, 이거 알아?" },
  tealBoy: { name: "초록 셔츠 토끼", hello: "안녕, 또미! 나 좀 도와줘." },
  skyGirl: { name: "하늘 원피스 토끼", hello: "또미야, 나랑 단어 놀이 하자!" },
  grayMan: { name: "안경 쓴 토끼", hello: "책에서 봤는데 가물가물하네." },
  lilacLady: { name: "보라 원피스 토끼", hello: "또미야, 마침 잘 왔어." },
  grandpa: {
    name: "할아버지 토끼",
    hello: "허허, 또미구나. 요즘 자꾸 깜빡한단다.",
  },
  grandma: { name: "할머니 토끼", hello: "우리 또미, 할미 좀 도와주렴." },
  hatLady: { name: "모자 쓴 토끼", hello: "또미야, 이 단어 기억나?" },
  barista: {
    name: "카페 사장님",
    hello: "어서 와, 또미! 메뉴판을 쓰다가 막혔어.",
  },
};
