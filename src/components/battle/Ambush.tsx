import type { MonsterKind } from "@/lib/monster";
import { Monster } from "./Monster";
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
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <svg width={200} height={150}>
        <g className={isPeeking ? styles.peeking : undefined}>
          <Monster
            kind={kind}
            mood={isBeaten ? "beaten" : "angry"}
            width={200}
          />
        </g>
      </svg>
      <path
        d="M8 166 C-2 144 10 126 34 124 C42 110 70 106 88 114 C108 104 142 108 152 122 C182 120 200 144 190 166Z"
        fill="#b4c6d2"
        stroke="#2b5f7d"
        strokeWidth={5}
      />
      <path
        d="M24 138 C34 131 44 131 52 133 M98 125 C110 118 124 118 134 123"
        stroke="#dbe6ed"
        strokeWidth={8}
      />
      <path
        d="M70 138 L82 148 L78 160 M152 140 L144 152"
        stroke="#8ba3b3"
        strokeWidth={5}
      />
    </svg>
  );
}
