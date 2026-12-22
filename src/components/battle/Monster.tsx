import Image from "next/image";
import type { MonsterKind } from "@/lib/monster";

export type MonsterMood = "angry" | "hurt" | "beaten";

type Props = {
  kind: MonsterKind;
  mood: MonsterMood;
  width: number;
};

const IMAGE_WIDTH = 480;
const IMAGE_HEIGHT = 470;

export function getMonsterImage(kind: MonsterKind, mood: MonsterMood): string {
  return `/monsters/${kind}-${mood}.webp`;
}

export function Monster({ kind, mood, width }: Props) {
  return (
    <Image
      src={getMonsterImage(kind, mood)}
      width={width}
      height={Math.round((width * IMAGE_HEIGHT) / IMAGE_WIDTH)}
      alt=""
      unoptimized
      loading="eager"
      draggable={false}
    />
  );
}
