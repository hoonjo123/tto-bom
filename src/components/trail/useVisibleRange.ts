import { useEffect, useState, type RefObject } from "react";

export type VisibleRange = {
  top: number;
  bottom: number;
};

const STEP = 800;
const BUFFER = 1600;
const INITIAL_REACH = 2400;

export function isInRange({ top, bottom }: VisibleRange, y: number): boolean {
  return y >= top && y <= bottom;
}

export function useVisibleRange(
  ref: RefObject<HTMLElement | null>,
  centerY: number,
): VisibleRange {
  const [range, setRange] = useState<VisibleRange>(() => ({
    top: centerY - INITIAL_REACH,
    bottom: centerY + INITIAL_REACH,
  }));

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const element = ref.current;
      if (!element) {
        return;
      }
      const offset = -element.getBoundingClientRect().top;
      const top = Math.floor(offset / STEP) * STEP - BUFFER;
      const bottom = top + window.innerHeight + STEP + BUFFER * 2;
      setRange((current) =>
        current.top === top && current.bottom === bottom
          ? current
          : { top, bottom },
      );
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(measure);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref]);

  return range;
}
