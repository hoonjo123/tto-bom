import { getPointOnPath, type Point } from "@/lib/trail";

type Props = {
  from: Point;
  to: Point;
};

const RIVER_LEFT = -1200;
const RIVER_WAVES = 70;
const WAVE_WIDTH = 40;
const PLANKS = [-48, -32, -16, 0, 16, 32, 48];
const RIPPLES = [-260, -90, 20, 120, 290, 350, 520];

function getWave(y: number): string {
  return `M${RIVER_LEFT} ${y} q${WAVE_WIDTH / 2} -9 ${WAVE_WIDTH} 0 ${`t${WAVE_WIDTH} 0 `.repeat(RIVER_WAVES)}`;
}

export function Bridge({ from, to }: Props) {
  const { x, y, angle } = getPointOnPath(from, to, 0.5);

  return (
    <>
      <path d={getWave(y)} stroke="var(--shore)" strokeWidth={66} />
      <path d={getWave(y)} stroke="var(--river)" strokeWidth={52} />
      <g stroke="var(--ripple)" strokeWidth={4}>
        {RIPPLES.map((ripple, index) => (
          <path
            key={ripple}
            d={`M${ripple} ${y - 10 + (index % 3) * 11} q8 -5 16 0 t16 0`}
          />
        ))}
      </g>
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        <rect x={-58} y={-38} width={116} height={76} rx={8} fill="#c0895c" />
        {PLANKS.map((plank) => (
          <rect
            key={plank}
            x={plank - 7}
            y={-34}
            width={13}
            height={68}
            rx={3}
            fill="#eabf92"
          />
        ))}
        <path
          d="M-58 -37 H58 M-58 37 H58"
          stroke="#a87147"
          strokeWidth={8}
        />
        <g fill="#8f5c37">
          <circle cx={-56} cy={-37} r={7} />
          <circle cx={56} cy={-37} r={7} />
          <circle cx={-56} cy={37} r={7} />
          <circle cx={56} cy={37} r={7} />
        </g>
      </g>
    </>
  );
}
