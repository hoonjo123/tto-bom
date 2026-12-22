import {
  clamp,
  compose,
  mix,
  rotationX,
  rotationY,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import type { RabbitMotion } from "./rabbit";

const THROW_AT = 0.35;
const CATCH_AT = 1.25;
const END_AT = 3.4;
const HOLD_HEIGHT = 1.95;

export function createGift() {
  let seconds = END_AT;
  let from: Vec3 = [0, 0, 0];
  let to: Vec3 = [0, 0, 0];

  return {
    start(giver: Vec3, taker: Vec3) {
      from = [giver[0], giver[1] + 1, giver[2]];
      to = [taker[0], taker[1] + HOLD_HEIGHT, taker[2]];
      seconds = 0;
    },
    stop() {
      seconds = END_AT;
    },
    update(delta: number): "caught" | null {
      const before = seconds;
      seconds = Math.min(seconds + delta, END_AT);
      return before < CATCH_AT && seconds >= CATCH_AT ? "caught" : null;
    },
    isActive(): boolean {
      return seconds < END_AT;
    },
    getGiver(): Vec3 {
      return from;
    },
    getCarrot(): Mat4 | null {
      if (seconds < THROW_AT || seconds >= END_AT) {
        return null;
      }
      const t = clamp((seconds - THROW_AT) / (CATCH_AT - THROW_AT), 0, 1);
      return compose(
        translation(
          mix(from[0], to[0], t),
          mix(from[1], to[1], t) + Math.sin(t * Math.PI) * 1.1,
          mix(from[2], to[2], t),
        ),
        rotationY(seconds * 2.4),
        rotationX((1 - t) * 9),
      );
    },
    getPose(): Pick<RabbitMotion, "left" | "right" | "nod"> {
      const reach = clamp((seconds - THROW_AT) / 0.6, 0, 1);
      const lower = clamp((END_AT - seconds) / 0.4, 0, 1);
      const up = reach * lower * 0.95;
      return { left: { up }, right: { up }, nod: -0.16 * reach * lower };
    },
  };
}
