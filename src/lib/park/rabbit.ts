import {
  compose,
  mix,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  translation,
  type Mat4,
  type Vec3,
} from "./math";

export const RABBIT_PARTS = [
  "body",
  "head",
  "rightEar",
  "leftEar",
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
] as const;

export type RabbitPart = (typeof RABBIT_PARTS)[number];

export type ArmPose = {
  up?: number;
  front?: number;
};

export type RabbitMotion = {
  position: Vec3;
  turn: number;
  time: number;
  scale?: number;
  stride?: number;
  speed?: number;
  sitting?: number;
  lift?: number;
  lean?: number;
  headTurn?: number;
  nod?: number;
  rush?: number;
  air?: number;
  tilt?: number;
  pedal?: number;
  pedaling?: number;
  left?: ArmPose;
  right?: ArmPose;
};

const BENCH_LIFT = 0.27;

export function poseRabbit({
  position,
  turn,
  time,
  scale = 1,
  stride = 0,
  speed = 0,
  sitting = 0,
  lift = BENCH_LIFT,
  lean = 0,
  headTurn = 0,
  nod = 0,
  rush = 0,
  air = 0,
  tilt = 0,
  pedal = 0,
  pedaling = 0,
  left = {},
  right = {},
}: RabbitMotion): Float32Array {
  const swing = Math.sin(stride) * speed;
  const bounce = Math.abs(Math.cos(stride)) * speed * 0.06 * (1 - air);
  const breath = Math.sin(time * 1.8) * 0.008 * (1 - speed);
  const root = compose(
    translation(position[0], position[1], position[2]),
    rotationY(turn),
    scaling(scale, scale, scale),
    translation(0, bounce + (sitting * lift) / scale, 0),
    rotationZ(Math.sin(stride) * 0.035 * speed + lean),
    translation(0, tilt * 0.3, 0),
    rotationX(0.05 * speed + 0.17 * rush - 0.08 * air + tilt),
    translation(0, -tilt * 0.3, 0),
  );
  const body = compose(root, translation(0, breath, 0));
  const head = compose(
    body,
    translation(0, 0.76, 0),
    rotationY(headTurn),
    rotationX(
      Math.sin(stride * 2) * 0.03 * speed +
        Math.sin(time * 0.9) * 0.025 -
        sitting * 0.06 +
        nod,
    ),
    rotationZ(Math.sin(time * 0.6) * 0.03),
  );
  const flop =
    Math.sin(stride * 2 - 0.9) * 0.14 * speed +
    Math.sin(time * 1.3) * 0.03 -
    rush * 0.35 -
    air * 0.3;
  const arm = (side: number, { up = 0, front = 0 }: ArmPose) =>
    compose(
      body,
      translation(side * 0.25, 0.66, 0.02),
      rotationX(
        mix(-swing * side * 0.75 - sitting * 0.7, 0, Math.max(up, front)) -
          front * 1.35,
      ),
      rotationZ(side * mix(0.62 - sitting * 0.3 + breath, 2.45, up)),
    );
  const leg = (side: number) =>
    compose(
      root,
      translation(side * 0.155, 0.245, sitting * 0.1),
      rotationX(
        swing * side * 0.85 -
          sitting * 1.35 -
          air * 0.55 -
          pedaling * (0.72 + Math.sin(pedal + side * (Math.PI / 2)) * 0.42),
      ),
    );
  const parts: Record<RabbitPart, Mat4> = {
    body,
    head,
    rightEar: compose(
      head,
      translation(-0.19, 0.6, -0.02),
      rotationZ(0.2),
      rotationX(flop * 0.8 - 0.05),
    ),
    leftEar: compose(
      head,
      translation(0.19, 0.6, -0.02),
      rotationZ(-0.24 - flop * 0.3),
      rotationX(flop),
    ),
    leftArm: arm(1, left),
    rightArm: arm(-1, right),
    leftLeg: leg(1),
    rightLeg: leg(-1),
  };
  const bones = new Float32Array(RABBIT_PARTS.length * 16);
  RABBIT_PARTS.forEach((part, index) => bones.set(parts[part], index * 16));
  return bones;
}
