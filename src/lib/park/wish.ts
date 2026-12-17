import type { Sprite } from "./family";
import { PLAZA, toGround, type Ground } from "./layout";
import {
  clamp,
  compose,
  createRandom,
  mix,
  rotationX,
  rotationY,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import type { RabbitMotion } from "./rabbit";

const THROW_AT = 0.55;
const LAND_AT = 1.75;
const END_AT = 5.6;
const WATER_TOP = 0.57;
const SPARKLE_COUNT = 26;
const SPLASH_COUNT = 12;

const SEEDS = (() => {
  const random = createRandom(21);
  return Array.from({ length: SPARKLE_COUNT }, () => [
    random(),
    random(),
    random(),
  ]);
})();

export function createWish() {
  const center = toGround(PLAZA.at);
  let seconds = END_AT;
  let hand: Vec3 = [0, 0, 0];
  let target: Vec3 = [center.x, WATER_TOP, center.z];

  return {
    start(from: Ground) {
      const gap = Math.hypot(from.x - center.x, from.z - center.z) || 1;
      const dx = (from.x - center.x) / gap;
      const dz = (from.z - center.z) / gap;
      hand = [from.x - dx * 0.35, 1.35, from.z - dz * 0.35];
      target = [center.x + dx * 2.6, WATER_TOP, center.z + dz * 2.6];
      seconds = 0;
    },
    update(delta: number): "thrown" | "landed" | "ended" | null {
      if (seconds >= END_AT) {
        return null;
      }
      const before = seconds;
      seconds += delta;
      const passes = (at: number) => before < at && seconds >= at;
      if (passes(THROW_AT)) {
        return "thrown";
      }
      if (passes(LAND_AT)) {
        return "landed";
      }
      return seconds >= END_AT ? "ended" : null;
    },
    isActive(): boolean {
      return seconds < END_AT;
    },
    getCoin(): Mat4 | null {
      if (seconds >= LAND_AT) {
        return null;
      }
      const t = clamp((seconds - THROW_AT) / (LAND_AT - THROW_AT), 0, 1);
      return compose(
        translation(
          mix(hand[0], target[0], t),
          mix(hand[1], target[1], t) + Math.sin(t * Math.PI) * 1.9,
          mix(hand[2], target[2], t),
        ),
        rotationY(seconds * 3),
        rotationX(t * 24),
      );
    },
    getPose(): Pick<RabbitMotion, "left" | "right" | "nod"> {
      if (seconds < THROW_AT) {
        return { right: { front: (seconds / THROW_AT) * 0.5 } };
      }
      const fling = clamp(1 - (seconds - THROW_AT) / 0.7, 0, 1);
      const pray = clamp((seconds - LAND_AT + 0.4) / 0.6, 0, 1);
      return {
        right: { up: fling * 0.9, front: pray * 0.85 },
        left: { front: pray * 0.85 },
        nod: pray * 0.2 - fling * 0.15,
      };
    },
    getSplash(): Sprite[] {
      const t = (seconds - LAND_AT) / 0.6;
      if (t < 0 || t >= 1) {
        return [];
      }
      return SEEDS.slice(0, SPLASH_COUNT).map(([a, b, c]): Sprite => {
        const angle = a * Math.PI * 2;
        const reach = t * (0.25 + b * 0.45);
        return [
          target[0] + Math.sin(angle) * reach,
          target[1] + t * (2.2 + c) - t * t * (2.6 + c),
          target[2] + Math.cos(angle) * reach,
          0.08 * (1 - t * 0.6),
        ];
      });
    },
    getSparkles(): Sprite[] {
      const t = (seconds - LAND_AT) / (END_AT - LAND_AT);
      if (t < 0 || t >= 1) {
        return [];
      }
      return SEEDS.map(([a, b, c]): Sprite => {
        const local = clamp(t * 1.5 - b * 0.5, 0, 1);
        const angle = a * Math.PI * 2 + local * 2.4;
        const reach = 0.25 + c * 0.9 + local * 0.5;
        return [
          target[0] + Math.sin(angle) * reach,
          target[1] + local * (1.6 + c * 2.2),
          target[2] + Math.cos(angle) * reach,
          0.32 *
            Math.sin(local * Math.PI) *
            (0.7 + 0.3 * Math.sin(seconds * 9 + a * 20)),
        ];
      });
    },
  };
}
