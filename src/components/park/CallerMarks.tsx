import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import type { CallerMark, Park } from "@/lib/park/createPark";
import styles from "./CallerMarks.module.css";

const SLOTS = [0, 1, 2];
const FULL_SIZE_DISTANCE = 9;
const SMALLEST = 0.55;

const isInView = ({ x, y, isAhead }: CallerMark) =>
  isAhead && x > 0.05 && x < 0.95 && y > 0.04 && y < 0.96;

export function CallerMarks({ park }: { park: Park }) {
  const bubbles = useRef<(HTMLDivElement | null)[]>([]);
  const guideRef = useRef<HTMLDivElement>(null);
  const distanceRef = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      park.watchMarks((marks) => {
        const shown = marks.filter(isInView);
        SLOTS.forEach((slot) => {
          const bubble = bubbles.current[slot];
          const mark = shown.at(slot);
          if (!bubble) {
            return;
          }
          bubble.hidden = !mark;
          if (mark) {
            const size = Math.max(
              Math.min(FULL_SIZE_DISTANCE / mark.distance, 1),
              SMALLEST,
            );
            bubble.style.left = `${mark.x * 100}%`;
            bubble.style.top = `${mark.y * 100}%`;
            bubble.style.scale = String(size);
          }
        });

        const guide = guideRef.current;
        const nearest = [...marks]
          .sort((a, b) => a.distance - b.distance)
          .at(0);
        if (!guide || !distanceRef.current) {
          return;
        }
        guide.hidden = !nearest || shown.length > 0;
        if (nearest && !guide.hidden) {
          guide.dataset.side = nearest.x < 0.5 ? "left" : "right";
          distanceRef.current.textContent = `${Math.round(nearest.distance)}m`;
        }
      }),
    [park],
  );

  return (
    <div className={styles.layer} aria-hidden="true">
      {SLOTS.map((slot) => (
        <div
          key={slot}
          ref={(element) => {
            bubbles.current[slot] = element;
          }}
          className={styles.spot}
          hidden
        >
          <span className={styles.bubble}>?</span>
        </div>
      ))}
      <div ref={guideRef} className={styles.guide} hidden>
        <Icon name="previous" size={18} />
        <span className={styles.question}>?</span>
        <span ref={distanceRef} />
      </div>
    </div>
  );
}
