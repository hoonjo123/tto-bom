import { getPointOnPath, type Point } from "@/lib/trail";

type Props = {
  from: Point;
  to: Point;
};

const RIVER_LEFT = -1200;
const RIVER_WAVES = 70;
const WAVE_WIDTH = 40;
const PLANKS = [-32, -16, 0, 16, 32];
const RIPPLES = [-260, -90, 20, 120, 290, 350, 520];

function getWave(y: number): string {
  return `M${RIVER_LEFT} ${y} q${WAVE_WIDTH / 2} -7 ${WAVE_WIDTH} 0 ${`t${WAVE_WIDTH} 0 `.repeat(RIVER_WAVES)}`;
}

export function Bridge({ from, to }: Props) {
  const { x, y, angle } = getPointOnPath(from, to, 0.5);

  return (
    <>
      <path d={getWave(y)} stroke="var(--river)" strokeWidth={44} />
      <g stroke="var(--ripple)" strokeWidth={2.5}>
        {RIPPLES.map((ripple, index) => (
          <path
            key={ripple}
            d={`M${ripple} ${y - 9 + (index % 3) * 9} q8 -4 16 0 t16 0`}
          />
        ))}
      </g>
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        <rect x={-42} y={-21} width={84} height={42} rx={8} fill="#c9a07a" />
        {PLANKS.map((plank) => (
          <rect
            key={plank}
            x={plank - 7}
            y={-17}
            width={14}
            height={34}
            rx={2}
            fill="#ecd3b4"
          />
        ))}
      </g>
    </>
  );
}
