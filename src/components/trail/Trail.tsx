"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Ambush } from "@/components/battle/Ambush";
import { Tomi } from "@/components/mascot/Tomi";
import button from "@/components/ui/button.module.css";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import {
  getPointOnPath,
  layoutTrail,
  TRAIL_WIDTH,
  type Point,
  type Practice,
  type SignNode,
  type StopNode,
  type TrailNode,
} from "@/lib/trail";
import { consumeWalk } from "@/lib/walk";
import { TrailMap } from "./TrailMap";
import { isInRange, useVisibleRange } from "./useVisibleRange";
import styles from "./Trail.module.css";

type Props = {
  nodes: TrailNode[];
  mascotIndex: number;
  isDayDone: boolean;
  finishedMessage: string;
  canStudyMore: boolean;
};

const MASCOT_WIDTH = 112;
const WALK_STEPS = 16;
const WALK_MS = 1500;
const HOP_HEIGHT = 6;

function getWalkSteps(from: Point, to: Point): Keyframe[] {
  return Array.from({ length: WALK_STEPS + 1 }, (_, index) => {
    const step = getPointOnPath(from, to, index / WALK_STEPS);
    const hop = index % 2 === 0 ? 0 : HOP_HEIGHT;
    return {
      transform: `translate(${step.x - to.x}px, ${step.y - to.y - hop}px)`,
    };
  });
}

type NodeProps<Node extends TrailNode> = {
  node: Node;
  point: Point;
  onPractice: (practice: Practice) => void;
};

function Sign({ node, point, onPractice }: NodeProps<SignNode>) {
  const { practice } = node;

  return (
    <div
      className={`${styles.sign} ${styles[node.state]}`}
      style={{ left: point.x, top: point.y }}
    >
      <h2 className={styles.signTitle}>
        {practice ? (
          <button
            className={styles.signButton}
            onClick={() => onPractice(practice)}
          >
            {node.title}
          </button>
        ) : (
          node.title
        )}
      </h2>
      <p>{node.caption}</p>
    </div>
  );
}

function getSide(point: Point): string {
  return point.x < TRAIL_WIDTH / 2 ? styles.right : styles.left;
}

function Stop({
  node,
  point,
  hasMascot,
  onPractice,
}: NodeProps<StopNode> & { hasMascot: boolean }) {
  const { practice } = node;
  const icon =
    node.type === "review" ? <Icon name="review" size={28} /> : node.order;

  return (
    <div className={styles.place} style={{ left: point.x, top: point.y }}>
      {practice ? (
        <button
          className={`${styles.stone} ${styles.done}`}
          onClick={() => onPractice(practice)}
          aria-label={`${node.label} 다시 하기`}
        >
          <Icon name="check" size={32} />
        </button>
      ) : node.state === "open" && node.href ? (
        <Link
          className={`${styles.stone} ${styles.open}`}
          href={node.href}
          aria-label={`${node.label} 시작`}
        >
          {icon}
        </Link>
      ) : (
        <span className={`${styles.stone} ${styles[node.state]}`}>
          {node.state === "locked" && icon}
        </span>
      )}
      {node.monster && (
        <div className={`${styles.ambush} ${getSide(point)}`}>
          <Ambush
            kind={node.monster}
            isBeaten={node.state === "done"}
            isPeeking={node.state === "current"}
            width={112}
          />
        </div>
      )}
      {!hasMascot && (
        <p className={`${styles.label} ${getSide(point)}`}>
          <strong>{node.label}</strong>
          <span>{node.caption}</span>
        </p>
      )}
    </div>
  );
}

export function Trail({
  nodes,
  mascotIndex,
  isDayDone,
  finishedMessage,
  canStudyMore,
}: Props) {
  const trailRef = useRef<HTMLDivElement>(null);
  const mascotRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [practice, setPractice] = useState<Practice | null>(null);
  const { points, height } = useMemo(
    () => layoutTrail(nodes, mascotIndex),
    [nodes, mascotIndex],
  );
  const mascotNode = nodes[mascotIndex];
  const mascotPoint = points[mascotIndex];
  const previousPoint = points[mascotIndex - 1];
  const range = useVisibleRange(trailRef, mascotPoint.y);

  const { x, y } = mascotPoint;
  const previousX = previousPoint?.x ?? x;
  const previousY = previousPoint?.y ?? y;

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = "auto";
    };
  }, []);

  useEffect(() => {
    const mascot = mascotRef.current;
    if (!mascot) {
      return;
    }
    const frame = requestAnimationFrame(() =>
      mascot.scrollIntoView({ block: "center" }),
    );
    if (
      consumeWalk() &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      mascot.animate(
        getWalkSteps({ x: previousX, y: previousY }, { x, y }),
        { duration: WALK_MS, easing: "ease-in-out" },
      );
    }
    return () => cancelAnimationFrame(frame);
  }, [x, y, previousX, previousY]);

  const openPractice = (next: Practice) => {
    setPractice(next);
    dialogRef.current?.showModal();
  };

  const isOnStop = mascotNode.kind === "stop";
  const pose = isDayDone ? "happy" : "walk";
  const extraLessonHref = isOnStop && canStudyMore ? "/lesson" : undefined;
  const mascotHref = isDayDone
    ? extraLessonHref
    : isOnStop
      ? mascotNode.href
      : undefined;
  const mascotLabel =
    isOnStop && !isDayDone ? `${mascotNode.label} 시작` : "한 레슨 더 하기";

  return (
    <div className={styles.viewport}>
      <div
        ref={trailRef}
        className={styles.trail}
        style={{ width: TRAIL_WIDTH, height }}
      >
        <TrailMap
          nodes={nodes}
          points={points}
          mascotIndex={mascotIndex}
          height={height}
          range={range}
        />
        {nodes.map((node, index) => {
          const point = points[index];
          if (!isInRange(range, point.y)) {
            return null;
          }
          return node.kind === "sign" ? (
            <Sign
              key={node.key}
              node={node}
              point={point}
              onPractice={openPractice}
            />
          ) : (
            <Stop
              key={node.key}
              node={node}
              point={point}
              hasMascot={index === mascotIndex}
              onPractice={openPractice}
            />
          );
        })}
        <div
          ref={mascotRef}
          className={`${styles.mascot} ${isOnStop ? "" : styles.onSign}`}
          style={{ left: mascotPoint.x, top: mascotPoint.y }}
        >
          {mascotHref ? (
            <Link
              className={styles.mascotLink}
              href={mascotHref}
              aria-label={mascotLabel}
            >
              <Tomi pose={pose} width={MASCOT_WIDTH} />
            </Link>
          ) : (
            <Tomi pose={pose} width={MASCOT_WIDTH} />
          )}
          {isOnStop && (
            <p className={`${styles.bubble} ${getSide(mascotPoint)}`}>
              <strong>
                {isDayDone ? finishedMessage : `${mascotNode.label} 시작!`}
              </strong>
              {isDayDone
                ? canStudyMore && <span>더 하려면 나를 눌러요</span>
                : <span>{mascotNode.caption}, 나를 눌러요</span>}
            </p>
          )}
        </div>
      </div>
      <Dialog ref={dialogRef} label="다시 하기">
        {practice && (
          <>
            <div className={styles.dialogHeader}>
              <Tomi pose="read" width={110} />
              <h2 className={styles.dialogTitle}>
                {practice.title}, 다시 해볼까요?
              </h2>
            </div>
            <p className={styles.dialogText}>
              이미 끝낸 단어 {practice.count}개를 한 번 더 풀어요.
              <br />
              외운 기록과 복습 날짜는 바뀌지 않아요.
            </p>
            <Link className={button.primary} href={practice.href}>
              다시 할래요
            </Link>
            <button
              className={button.secondary}
              onClick={() => dialogRef.current?.close()}
            >
              괜찮아요
            </button>
          </>
        )}
      </Dialog>
    </div>
  );
}
