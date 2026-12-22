import type { MonsterKind } from "@/lib/monster";
import { getMonsterImage } from "./Monster";
import styles from "./Ambush.module.css";

type Props = {
  kind: MonsterKind;
  width: number;
  isBeaten?: boolean;
  isPeeking?: boolean;
};

export function Ambush({
  kind,
  width,
  isBeaten = false,
  isPeeking = false,
}: Props) {
  return (
    <svg
      width={width}
      height={width * 0.85}
      viewBox="0 0 200 170"
      aria-hidden="true"
    >
      <svg width={200} height={140}>
        <image
          className={isPeeking ? styles.peeking : undefined}
          href={getMonsterImage(kind, isBeaten ? "beaten" : "angry")}
          x={14}
          width={172}
          height={168}
        />
      </svg>
      <image href="/scenery/rock.webp" y={56} width={200} height={119} />
    </svg>
  );
}
