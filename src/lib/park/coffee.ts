import type { Sprite } from "./family";
import {
  clamp,
  compose,
  mix,
  rotationX,
  rotationY,
  translation,
  type Mat4,
} from "./math";
import type { RabbitMotion } from "./rabbit";
import type { Seat } from "./walker";

export type Drink = "americano" | "latte" | "strawberry";

const SIP_SECONDS = 8.5;
const TABLE_TOP = 0.83;
const STEAM_COUNT = 7;

function getSip(seconds: number): number {
  const t = seconds % SIP_SECONDS;
  const raise = clamp((t - 3) / 0.9, 0, 1);
  const lower = clamp((t - 6) / 0.9, 0, 1);
  const amount = raise - lower;
  return amount * amount * (3 - 2 * amount);
}

export function getCup({ x, z, turn }: Seat, seconds: number): Mat4 {
  const sip = getSip(seconds);
  const ahead = mix(0.62, 0.47, sip);
  const aside = mix(-0.2, -0.02, sip);
  return compose(
    translation(
      x + Math.sin(turn) * ahead + Math.cos(turn) * aside,
      mix(TABLE_TOP, 1.19, sip),
      z + Math.cos(turn) * ahead - Math.sin(turn) * aside,
    ),
    rotationY(turn),
    rotationX(-0.42 * clamp(sip * 2 - 1, 0, 1)),
  );
}

export function getSipPose(
  seconds: number,
): Pick<RabbitMotion, "left" | "right" | "nod" | "headTurn"> {
  const sip = getSip(seconds);
  return {
    right: { front: mix(0.42, 1, sip) },
    left: { front: mix(0.35, 0.95, sip) },
    nod: -0.08 * sip,
    headTurn: Math.sin(seconds * 0.42) * 0.35 * (1 - sip),
  };
}

export function getSteam(cup: Mat4, seconds: number): Sprite[] {
  return Array.from({ length: STEAM_COUNT }, (_, index): Sprite => {
    const t = (seconds * 0.32 + index / STEAM_COUNT) % 1;
    return [
      cup[12] + Math.sin(t * 5 + index * 1.7) * 0.05,
      cup[13] + 0.17 + t * 0.55,
      cup[14] + Math.cos(t * 4 + index) * 0.04,
      (0.05 + t * 0.09) * Math.sin(t * Math.PI),
    ];
  });
}
