import { memo } from "react";
import { Ambush } from "@/components/battle/Ambush";
import { useIsDark } from "@/components/theme/useIsDark";
import {
  getPointOnPath,
  toPath,
  TRAIL_WIDTH,
  type Point,
  type TrailNode,
} from "@/lib/trail";
import { Bridge } from "./Bridge";
import { getTheme, type Theme } from "./scenery/themes";
import { isInRange, type VisibleRange } from "./useVisibleRange";

type Props = {
  nodes: TrailNode[];
  points: Point[];
  mascotIndex: number;
  height: number;
  range: VisibleRange;
};

type Chapter = {
  theme: Theme;
  start: number;
  end: number;
};

const FOOTPRINT_POSITIONS = [0.34, 0.46, 0.58, 0.7];
const GROUND_LEFT = -1200;
const GROUND_WIDTH = 2800;
const EDGE = 60;
const PROP_X = { left: 46, right: TRAIL_WIDTH - 46 };
const OUTER_PROP_X = { left: -88, right: TRAIL_WIDTH + 88 };
const AMBUSH_WIDTH = 92;
const BUBBLE_OFFSET = 42;

function getChapters(nodes: TrailNode[], isDark: boolean): Chapter[] {
  const starts = nodes.flatMap((node, index) =>
    index === 0 || nodes[index - 1].chapter !== node.chapter ? [index] : [],
  );
  return starts.map((start, index) => ({
    theme: getTheme(nodes[start].chapter, isDark),
    start,
    end: starts[index + 1] ?? nodes.length,
  }));
}

type FootprintsProps = {
  points: Point[];
  range: VisibleRange;
};

function Footprints({ points, range }: FootprintsProps) {
  return (
    <g fill="var(--footprint)">
      {points.slice(1).flatMap((point, index) => {
        if (!isInRange(range, point.y)) {
          return [];
        }
        return FOOTPRINT_POSITIONS.map((position) => {
          const { x, y, angle } = getPointOnPath(points[index], point, position);
          return (
            <g
              key={`${index}-${position}`}
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)})`}
            >
              <ellipse cx={-3} cy={-6} rx={6} ry={3.4} />
              <ellipse cx={3} cy={6} rx={6} ry={3.4} />
            </g>
          );
        });
      })}
    </g>
  );
}

type SceneryProps = {
  node: TrailNode;
  point: Point;
  index: number;
  hasMascot: boolean;
  isDark: boolean;
};

function Scenery({ node, point, index, hasMascot, isDark }: SceneryProps) {
  const { patch, props, details, detailPath } = getTheme(node.chapter, isDark);
  const side = point.x < TRAIL_WIDTH / 2 ? "right" : "left";
  const Prop = props[index % props.length];
  const OuterProp = props[(index + 1) % props.length];
  const ambush = node.kind === "sign" ? node.ambush : undefined;
  const isReview = node.kind === "stop" && node.type === "review";
  const propY = hasMascot && !isReview ? BUBBLE_OFFSET : 0;
  const detailColor = details[index % details.length];

  return (
    <g transform={`translate(0 ${point.y})`}>
      <ellipse cx={PROP_X[side]} cy={26 + propY} rx={78} ry={42} fill={patch} />
      <g transform={`translate(${OUTER_PROP_X[side]} 0)`}>
        <ellipse cy={26} rx={78} ry={42} fill={patch} />
        <OuterProp />
      </g>
      {ambush && (
        <g transform={`translate(${PROP_X[side] - AMBUSH_WIDTH / 2} -34)`}>
          <Ambush kind={ambush} width={AMBUSH_WIDTH} />
        </g>
      )}
      {!ambush && !isReview && (
        <g transform={`translate(${PROP_X[side]} ${propY})`}>
          <Prop />
        </g>
      )}
      <g fill={detailColor}>
        <path d={detailPath} transform="translate(26 -84)" />
        <path
          d={detailPath}
          transform={`translate(${TRAIL_WIDTH - 26} -70) rotate(20)`}
        />
        <path d={detailPath} transform="translate(-40 -60) rotate(-20)" />
        <path
          d={detailPath}
          transform={`translate(${TRAIL_WIDTH + 44} -92)`}
        />
      </g>
    </g>
  );
}

export const TrailMap = memo(function TrailMap({
  nodes,
  points,
  mascotIndex,
  height,
  range,
}: Props) {
  const isDark = useIsDark();
  const start = { x: points[0].x, y: height + EDGE };
  const last = points[points.length - 1];
  const route = [start, ...points, { x: last.x, y: -EDGE }];
  const walkedPoints = route.slice(0, mascotIndex + 2);
  const chapters = getChapters(nodes, isDark);
  const borders = chapters
    .slice(1)
    .map((chapter) => ({ from: points[chapter.start - 1], to: points[chapter.start] }));
  const getBorderY = (index: number) => {
    const border = borders[index];
    return border ? (border.from.y + border.to.y) / 2 : -EDGE;
  };

  return (
    <svg
      width={TRAIL_WIDTH}
      height={height}
      viewBox={`0 0 ${TRAIL_WIDTH} ${height}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      overflow="visible"
      aria-hidden="true"
    >
      {chapters.map(({ theme, start: first }, index) => {
        const top = getBorderY(index);
        const bottom = index === 0 ? height + EDGE : getBorderY(index - 1);
        return (
          <rect
            key={first}
            x={GROUND_LEFT}
            y={top}
            width={GROUND_WIDTH}
            height={bottom - top + 1}
            fill={theme.ground}
          />
        );
      })}
      {nodes.map((node, index) =>
        isInRange(range, points[index].y) ? (
          <Scenery
            key={node.key}
            node={node}
            point={points[index]}
            index={index}
            hasMascot={index === mascotIndex}
            isDark={isDark}
          />
        ) : null,
      )}
      {chapters.map(({ theme, start: first, end }) => {
        const bottomY = points[first].y;
        const topY = points[end - 1].y;
        if (topY > range.bottom || bottomY < range.top) {
          return null;
        }
        const path = toPath(route.slice(first === 0 ? 0 : first + 1, end + 2));
        return (
          <g key={first}>
            <path d={path} stroke={theme.edge} strokeWidth={62} />
            <path d={path} stroke={theme.path} strokeWidth={52} />
          </g>
        );
      })}
      <path d={toPath(walkedPoints)} stroke="var(--walked)" strokeWidth={52} />
      {borders.map(({ from, to }) =>
        isInRange(range, to.y) ? (
          <Bridge key={from.y} from={from} to={to} />
        ) : null,
      )}
      <Footprints points={walkedPoints} range={range} />
    </svg>
  );
});
