import { memo } from "react";
import { Ambush } from "@/components/battle/Ambush";
import { useIsDark } from "@/components/theme/useIsDark";
import { toPath, TRAIL_WIDTH, type Point, type TrailNode } from "@/lib/trail";
import { Bridge } from "./Bridge";
import { getTheme, type Theme } from "./scenery/themes";
import { isInRange, type VisibleRange } from "./useVisibleRange";
import styles from "./TrailMap.module.css";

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
};

const GROUND_LEFT = -1200;
const GROUND_WIDTH = 2800;
const EDGE = 60;
const PROP_X = { left: 46, right: TRAIL_WIDTH - 46 };
const OUTER_PROP_X = { left: -88, right: TRAIL_WIDTH + 88 };
const AMBUSH_WIDTH = 92;
const PROP_SIZE = 116;
const PROP_TOP = -64;
const PATH_WIDTH = 30;

function getChapters(nodes: TrailNode[], isDark: boolean): Chapter[] {
  const starts = nodes.flatMap((node, index) =>
    index === 0 || nodes[index - 1].chapter !== node.chapter ? [index] : [],
  );
  return starts.map((start) => ({
    theme: getTheme(nodes[start].chapter, isDark),
    start,
  }));
}

function Prop({ name, x }: { name: string; x: number }) {
  return (
    <image
      className={styles.prop}
      href={`/scenery/${name}.webp`}
      x={x - PROP_SIZE / 2}
      y={PROP_TOP}
      width={PROP_SIZE}
      height={PROP_SIZE}
    />
  );
}

type SceneryProps = {
  node: TrailNode;
  point: Point;
  index: number;
  isDark: boolean;
};

function Scenery({ node, point, index, isDark }: SceneryProps) {
  const { patch, props, details, detailPath } = getTheme(node.chapter, isDark);
  const side = point.x < TRAIL_WIDTH / 2 ? "right" : "left";
  const ambush = node.kind === "sign" ? node.ambush : undefined;
  const isReview = node.kind === "stop" && node.type === "review";
  const detailColor = details[index % details.length];

  return (
    <g transform={`translate(0 ${point.y})`}>
      <ellipse cx={PROP_X[side]} cy={30} rx={84} ry={36} fill={patch} />
      <ellipse cx={OUTER_PROP_X[side]} cy={30} rx={84} ry={36} fill={patch} />
      <Prop name={props[(index + 1) % props.length]} x={OUTER_PROP_X[side]} />
      {ambush && (
        <g transform={`translate(${PROP_X[side] - AMBUSH_WIDTH / 2} -34)`}>
          <Ambush kind={ambush} width={AMBUSH_WIDTH} />
        </g>
      )}
      {!ambush && !isReview && (
        <Prop name={props[index % props.length]} x={PROP_X[side]} />
      )}
      <g fill={detailColor}>
        <path d={detailPath} transform="translate(26 -84)" />
        <path
          d={detailPath}
          transform={`translate(${TRAIL_WIDTH - 26} -70) rotate(20)`}
        />
        <path d={detailPath} transform="translate(-40 -60) rotate(-20)" />
        <path d={detailPath} transform={`translate(${TRAIL_WIDTH + 44} -92)`} />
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
  const borders = chapters.slice(1).map((chapter) => ({
    from: points[chapter.start - 1],
    to: points[chapter.start],
  }));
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
            isDark={isDark}
          />
        ) : null,
      )}
      <path d={toPath(route)} stroke="var(--path)" strokeWidth={PATH_WIDTH} />
      <path
        d={toPath(walkedPoints)}
        stroke="var(--walked)"
        strokeWidth={PATH_WIDTH}
      />
      <path
        d={toPath(route)}
        stroke="var(--dots)"
        strokeWidth={2.5}
        strokeDasharray="0.1 12"
      />
      {borders.map(({ from, to }) =>
        isInRange(range, to.y) ? (
          <Bridge key={from.y} from={from} to={to} />
        ) : null,
      )}
    </svg>
  );
});
