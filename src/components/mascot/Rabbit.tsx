import type { GrowthStage } from "@/lib/growth";

export type RabbitPose =
  | "hello"
  | "walk"
  | "read"
  | "happy"
  | "comfort"
  | "faint";

type Props = {
  pose: RabbitPose;
  width: number;
  stage?: GrowthStage;
  className?: string;
};

const LINE = "#2b5f7d";
const INK = "#143a52";
const BLUE = "#6ccbf2";
const BLUE_DEEP = "#3d9fcb";
const PINK = "#f2899a";

type Body = {
  scale: number;
  earScale: number;
  bottom: number;
  top: number;
};

const VIEW_WIDTH = 170;
const VIEW_HEIGHT = 196;
const CENTER_X = 82;
const FLOOR_Y = 192;
const BODY_BOTTOM = 180;

const BODIES: Record<GrowthStage, Body> = {
  baby: { scale: 0.8, earScale: 0.62, bottom: 158, top: 68 },
  kid: { scale: 0.9, earScale: 0.82, bottom: 168, top: 34 },
  teen: { scale: 1, earScale: 1, bottom: 180, top: 0 },
  adult: { scale: 0.93, earScale: 1, bottom: 196, top: 0 },
  master: { scale: 0.93, earScale: 1, bottom: 196, top: 0 },
};

const ARM_DOWN_LEFT = "M54 144 C47 150 46 158 50 163";
const ARM_DOWN_RIGHT = "M110 144 C117 150 118 158 114 163";
const ARM_UP_LEFT = "M53 146 C38 142 28 130 27 118";
const ARM_UP_RIGHT = "M111 146 C126 142 136 130 137 118";

const ARMS: Record<RabbitPose, string[]> = {
  hello: [ARM_DOWN_LEFT, ARM_UP_RIGHT],
  walk: [
    "M56 146 C50 154 54 162 62 162",
    "M109 146 C119 148 126 154 127 160",
  ],
  read: [],
  happy: [ARM_UP_LEFT, ARM_UP_RIGHT],
  comfort: [ARM_DOWN_LEFT, "M111 146 C122 146 128 138 128 128"],
  faint: [ARM_DOWN_LEFT, ARM_DOWN_RIGHT],
};

function Limb({ d }: { d: string }) {
  return (
    <>
      <path d={d} stroke={LINE} strokeWidth={17} />
      <path d={d} stroke="#ffffff" strokeWidth={9} />
    </>
  );
}

function Feet({ pose }: { pose: RabbitPose }) {
  if (pose === "walk") {
    return (
      <>
        <Limb d="M68 172 L58 184 L50 184" />
        <Limb d="M98 172 L106 182 L115 180" />
      </>
    );
  }
  return (
    <g fill="#ffffff" stroke={LINE} strokeWidth={4}>
      <ellipse cx={64} cy={184} rx={15} ry={8} />
      <ellipse cx={100} cy={184} rx={15} ry={8} />
    </g>
  );
}

function Face({ pose }: { pose: RabbitPose }) {
  if (pose === "happy") {
    return (
      <>
        <path
          d="M55 94 Q62 84 69 94 M95 94 Q102 84 109 94"
          stroke={INK}
          strokeWidth={4}
        />
        <path
          d="M73 104 Q82 106 91 104 Q90 117 82 117 Q74 117 73 104Z"
          fill={PINK}
          stroke={LINE}
          strokeWidth={3}
        />
      </>
    );
  }
  if (pose === "faint") {
    return (
      <>
        <path
          d="M56 86 L68 98 M68 86 L56 98 M96 86 L108 98 M108 86 L96 98"
          stroke={INK}
          strokeWidth={4}
        />
        <path
          d="M72 110 Q77 105 82 110 T92 110"
          stroke={LINE}
          strokeWidth={3.5}
        />
      </>
    );
  }
  return (
    <>
      <g fill={INK}>
        <ellipse cx={62} cy={92} rx={5} ry={6.5} />
        <ellipse cx={102} cy={92} rx={5} ry={6.5} />
      </g>
      <g fill="#ffffff">
        <circle cx={64} cy={89.5} r={1.9} />
        <circle cx={104} cy={89.5} r={1.9} />
      </g>
      {pose === "comfort" && (
        <path
          d="M54 80 L64 76 M110 80 L100 76"
          stroke={LINE}
          strokeWidth={3.2}
        />
      )}
      <path
        d="M74 105 Q78 110 82 105 Q86 110 90 105"
        stroke={LINE}
        strokeWidth={3}
      />
    </>
  );
}

function Backpack() {
  return (
    <path
      d="M40 138 C32 140 30 168 42 172 L58 172 L58 136Z"
      fill="#ffd98a"
      stroke={LINE}
      strokeWidth={4}
    />
  );
}

function Book() {
  return (
    <>
      <path
        d="M82 152 C70 142 56 142 46 146 L46 174 C56 170 70 170 82 178 C94 170 108 170 118 174 L118 146 C108 142 94 142 82 152Z"
        fill={BLUE}
        stroke={LINE}
        strokeWidth={4}
      />
      <path d="M82 152V178" stroke={LINE} strokeWidth={3} />
      <g fill="#ffffff" stroke={LINE} strokeWidth={4}>
        <circle cx={47} cy={160} r={8} />
        <circle cx={117} cy={160} r={8} />
      </g>
    </>
  );
}

function getBodyPath(bottom: number): string {
  const at = (ratio: number) => Math.round(124 + (bottom - 124) * ratio);
  return `M55 124 C45 ${at(0.36)} 44 ${at(0.89)} 58 ${bottom} C72 ${bottom + 5} 92 ${bottom + 5} 106 ${bottom} C120 ${at(0.89)} 119 ${at(0.36)} 109 124Z`;
}

function Ears({ scale }: { scale: number }) {
  return (
    <g transform={`translate(0 64) scale(1 ${scale}) translate(0 -64)`}>
      <path
        d="M56 64 C40 34 40 5 56 5 C73 5 78 34 76 62Z"
        fill="#ffffff"
        stroke={LINE}
        strokeWidth={4}
      />
      <path d="M60 54 C51 34 51 17 57 17 C64 17 68 36 67 54Z" fill="#ffc9d3" />
      <path
        d="M91 62 C88 36 94 12 110 12 C132 12 148 36 143 55 C140 66 127 61 123 49 C120 42 114 44 113 62Z"
        fill="#ffffff"
        stroke={LINE}
        strokeWidth={4}
      />
      <path
        d="M110 24 C119 25 124 35 123 49"
        stroke="#b9dcea"
        strokeWidth={3.5}
      />
    </g>
  );
}

function Scarf() {
  return (
    <g stroke={LINE} strokeWidth={4}>
      <path d="M97 134 L114 156 L99 161 L88 138Z" fill={BLUE_DEEP} />
      <path
        d="M49 121 C64 131 100 131 115 121 L117 132 C100 144 64 144 47 132Z"
        fill={BLUE}
      />
    </g>
  );
}

function Bib() {
  return (
    <>
      <path
        d="M54 122 C56 156 108 156 110 122 C96 131 68 131 54 122Z"
        fill={BLUE}
        stroke={LINE}
        strokeWidth={4}
      />
      <path
        d="M82 146 C73 139 76 133 82 137 C88 133 91 139 82 146Z"
        fill="#ffffff"
      />
    </>
  );
}

function Vest({ bottom }: { bottom: number }) {
  return (
    <g fill="#3f86b0" stroke={LINE} strokeWidth={4}>
      <path
        d={`M56 130 L74 140 L72 ${bottom - 5} C62 ${bottom - 4} 54 ${bottom - 8} 51 ${bottom - 18} C47 164 50 144 56 130Z`}
      />
      <path
        d={`M108 130 L90 140 L92 ${bottom - 5} C102 ${bottom - 4} 110 ${bottom - 8} 113 ${bottom - 18} C117 164 114 144 108 130Z`}
      />
    </g>
  );
}

function Tuft() {
  return (
    <path
      d="M76 54 C74 43 84 38 88 44 C90 48 85 51 83 47"
      stroke={LINE}
      strokeWidth={3.5}
    />
  );
}

function GraduationCap() {
  return (
    <g stroke={LINE} strokeWidth={4}>
      <path d="M56 50 L56 64 C68 74 96 74 108 64 L108 50Z" fill="#24556f" />
      <path d="M82 28 L132 45 L82 62 L32 45Z" fill="#2f6f92" />
      <path d="M82 45 L122 50 L122 70" stroke="#ffd98a" />
      <circle cx={122} cy={74} r={4} fill="#ffd98a" stroke="none" />
    </g>
  );
}

export function Rabbit({ pose, width, stage = "teen", className }: Props) {
  const { scale, earScale, bottom, top } = BODIES[stage];
  const viewHeight = VIEW_HEIGHT - top;
  const shift = bottom - BODY_BOTTOM;
  const isBaby = stage === "baby";
  const isGrownUp = stage === "adult" || stage === "master";

  return (
    <svg
      className={className}
      width={width}
      height={Math.round((width * viewHeight) / VIEW_WIDTH)}
      viewBox={`-3 ${top} ${VIEW_WIDTH} ${viewHeight}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g
        transform={`translate(${CENTER_X} ${FLOOR_Y}) scale(${scale}) translate(${-CENTER_X} ${-FLOOR_Y - shift})`}
      >
        {pose === "walk" && (
          <g transform={`translate(0 ${shift / 2})`}>
            <Backpack />
          </g>
        )}
        <Ears scale={earScale} />
        <g transform={`translate(0 ${shift})`}>
          <Feet pose={pose} />
        </g>
        <path
          d={getBodyPath(bottom)}
          fill="#ffffff"
          stroke={LINE}
          strokeWidth={4}
        />
        {isGrownUp && <Vest bottom={bottom} />}
        <g transform={`translate(0 ${shift / 2})`}>
          {ARMS[pose].map((d) => (
            <Limb key={d} d={d} />
          ))}
        </g>
        <path
          d="M30 92 C30 64 54 52 82 52 C110 52 134 64 134 92 C134 116 112 128 82 128 C52 128 30 116 30 92Z"
          fill="#ffffff"
          stroke={LINE}
          strokeWidth={4}
        />
        {isBaby && <Tuft />}
        {stage === "master" && <GraduationCap />}
        <g fill="#ffd5dc">
          <ellipse cx={48} cy={105} rx={9} ry={5.5} />
          <ellipse cx={116} cy={105} rx={9} ry={5.5} />
        </g>
        <Face pose={pose} />
        <ellipse cx={82} cy={100} rx={4.6} ry={3.4} fill={PINK} />
        {isBaby ? <Bib /> : <Scarf />}
        {pose === "read" && (
          <g transform={`translate(0 ${shift / 2})`}>
            <Book />
          </g>
        )}
      </g>
    </svg>
  );
}
