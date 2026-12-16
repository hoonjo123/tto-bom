import type { MonsterKind } from "@/lib/monster";

export type MonsterMood = "angry" | "hurt" | "beaten";

type Props = {
  kind: MonsterKind;
  mood: MonsterMood;
  width: number;
};

type Look = {
  fur: string;
  light: string;
  dark: string;
};

const LINE = "#2b5f7d";
const INK = "#143a52";

const LOOKS: Record<MonsterKind, Look> = {
  fox: { fur: "#f9b06a", light: "#fff6ea", dark: "#7a5238" },
  wolf: { fur: "#9fb2c4", light: "#eaf0f5", dark: "#5f7488" },
  tiger: { fur: "#ffcb66", light: "#fff8e6", dark: "#6b4f2c" },
};

function Tail({ kind, look }: { kind: MonsterKind; look: Look }) {
  if (kind === "tiger") {
    const path = "M128 164 C166 168 182 142 172 112";
    return (
      <>
        <path d={path} stroke={LINE} strokeWidth={21} />
        <path d={path} stroke={look.fur} strokeWidth={13} />
        <path
          d="M151 157 L155 169 M167 144 L178 150 M168 125 L180 124"
          stroke={look.dark}
          strokeWidth={5}
        />
      </>
    );
  }
  return (
    <>
      <path
        d="M122 168 C172 178 198 142 180 98 C170 118 150 132 126 138Z"
        fill={look.fur}
        stroke={LINE}
        strokeWidth={4}
      />
      <path
        d="M180 98 C190 124 188 142 177 154 C174 138 168 128 162 122 C170 115 176 108 180 98Z"
        fill={look.light}
        stroke={LINE}
        strokeWidth={4}
      />
    </>
  );
}

function Ears({ kind, look }: { kind: MonsterKind; look: Look }) {
  if (kind === "tiger") {
    return (
      <>
        <g fill={look.fur} stroke={LINE} strokeWidth={4}>
          <circle cx={50} cy={36} r={17} />
          <circle cx={134} cy={36} r={17} />
        </g>
        <g fill={look.light}>
          <circle cx={51} cy={37} r={8} />
          <circle cx={133} cy={37} r={8} />
        </g>
      </>
    );
  }
  return (
    <>
      <g fill={look.fur} stroke={LINE} strokeWidth={4}>
        <path d="M44 56 L40 8 L80 36Z" />
        <path d="M140 56 L144 8 L104 36Z" />
      </g>
      <g fill={look.dark}>
        <path d="M51 44 L49 22 L67 36Z" />
        <path d="M133 44 L135 22 L117 36Z" />
      </g>
    </>
  );
}

function Arms({ look }: { look: Look }) {
  const paths = [
    "M60 132 C42 130 30 118 28 104",
    "M124 132 C142 130 154 118 156 104",
  ];
  return (
    <>
      {paths.map((path) => (
        <g key={path}>
          <path d={path} stroke={LINE} strokeWidth={25} />
          <path d={path} stroke={look.fur} strokeWidth={17} />
        </g>
      ))}
      <path
        d="M20 98 L17 87 M28 95 L28 83 M36 98 L39 87 M148 98 L145 87 M156 95 L156 83 M164 98 L167 87"
        stroke={LINE}
        strokeWidth={4}
      />
    </>
  );
}

function Markings({ kind, look }: { kind: MonsterKind; look: Look }) {
  switch (kind) {
    case "fox":
      return (
        <g fill={look.light}>
          <path d="M41 78 C54 84 62 96 66 112 C50 106 38 94 41 78Z" />
          <path d="M143 78 C130 84 122 96 118 112 C134 106 146 94 143 78Z" />
        </g>
      );
    case "wolf":
      return (
        <path
          d="M92 34 L82 46 L88 46 L92 60 L96 46 L102 46Z"
          fill={look.dark}
        />
      );
    case "tiger":
      return (
        <path
          d="M92 35 V52 M78 37 L82 50 M106 37 L102 50 M43 80 L56 82 M46 93 L58 92 M141 80 L128 82 M138 93 L126 92 M56 148 L66 150 M55 161 L65 161 M128 148 L118 150 M129 161 L119 161"
          stroke={look.dark}
          strokeWidth={5}
        />
      );
  }
}

function Face({ mood, look }: { mood: MonsterMood; look: Look }) {
  return (
    <>
      <ellipse cx={92} cy={100} rx={26} ry={17} fill={look.light} />
      <ellipse cx={92} cy={90} rx={7.5} ry={5.5} fill={INK} />
      {mood === "angry" && (
        <>
          <g fill={INK}>
            <ellipse cx={69} cy={78} rx={5.5} ry={6.5} />
            <ellipse cx={115} cy={78} rx={5.5} ry={6.5} />
          </g>
          <g fill="#ffffff">
            <circle cx={71} cy={76} r={2} />
            <circle cx={117} cy={76} r={2} />
          </g>
          <path
            d="M57 63 L79 71 M127 63 L105 71"
            stroke={INK}
            strokeWidth={5}
          />
          <path
            d="M78 102 Q92 112 106 102 L102 111 L98 107 M78 102 L82 111 L86 107"
            fill="#ffffff"
            stroke={LINE}
            strokeWidth={3}
          />
        </>
      )}
      {mood === "hurt" && (
        <>
          <path
            d="M62 71 L75 78 L62 85 M122 71 L109 78 L122 85"
            stroke={INK}
            strokeWidth={4.5}
          />
          <ellipse
            cx={92}
            cy={107}
            rx={8}
            ry={6}
            fill="#f2899a"
            stroke={LINE}
            strokeWidth={3}
          />
        </>
      )}
      {mood === "beaten" && (
        <>
          <path
            d="M63 72 L75 84 M75 72 L63 84 M109 72 L121 84 M121 72 L109 84"
            stroke={INK}
            strokeWidth={4.5}
          />
          <path
            d="M78 106 Q83 101 88 106 T98 106 T108 106"
            stroke={LINE}
            strokeWidth={3.5}
          />
        </>
      )}
    </>
  );
}

export function Monster({ kind, mood, width }: Props) {
  const look = LOOKS[kind];

  return (
    <svg
      width={width}
      height={Math.round((width * 190) / 200)}
      viewBox="0 0 200 190"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <Tail kind={kind} look={look} />
      <path
        d="M60 110 C46 132 44 164 56 176 L128 176 C140 164 138 132 124 110Z"
        fill={look.fur}
        stroke={LINE}
        strokeWidth={4}
      />
      <ellipse cx={92} cy={148} rx={21} ry={24} fill={look.light} />
      <Arms look={look} />
      <g fill={look.fur} stroke={LINE} strokeWidth={4}>
        <ellipse cx={68} cy={177} rx={18} ry={9} />
        <ellipse cx={116} cy={177} rx={18} ry={9} />
      </g>
      <Ears kind={kind} look={look} />
      {kind === "wolf" && (
        <path
          d="M42 74 L26 84 L38 90 L28 104 L54 108 M142 74 L158 84 L146 90 L156 104 L130 108"
          fill={look.fur}
          stroke={LINE}
          strokeWidth={4}
        />
      )}
      <path
        d="M40 70 C42 42 66 30 92 30 C118 30 142 42 144 70 C148 92 138 106 120 114 C106 122 78 122 64 114 C46 106 36 92 40 70Z"
        fill={look.fur}
        stroke={LINE}
        strokeWidth={4}
      />
      <Markings kind={kind} look={look} />
      <Face mood={mood} look={look} />
    </svg>
  );
}
