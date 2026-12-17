import {
  METERS_PER_PIXEL,
  toGround,
  WATER_LEVEL,
  type Ground,
  type MapPoint,
} from "./layout";
import {
  clamp,
  compose,
  rotationX,
  rotationY,
  rotationZ,
  translation,
  type Mat4,
} from "./math";

const BOATS: {
  at: MapPoint;
  radius: MapPoint;
  speed: number;
  start: number;
}[] = [
  { at: [440, 395], radius: [62, 92], speed: 0.045, start: 0.5 },
  { at: [784, 396], radius: [28, 52], speed: -0.07, start: 4.4 },
];

const DUCKS: { at: MapPoint; radius: number; speed: number; start: number }[] =
  [
    { at: [1010, 262], radius: 1.8, speed: 0.22, start: 0 },
    { at: [1020, 270], radius: 1.6, speed: 0.22, start: 0.7 },
    { at: [550, 320], radius: 2.4, speed: -0.18, start: 2 },
    { at: [380, 270], radius: 2, speed: 0.2, start: 4 },
    { at: [1004, 536], radius: 1.7, speed: -0.2, start: 1 },
    { at: [1012, 542], radius: 1.5, speed: -0.2, start: 2.6 },
  ];
const DUCK_SCARE = 5;

export type BoatPose = Ground & {
  turn: number;
  speed: number;
};

export function getResidentBoats(time: number): BoatPose[] {
  return BOATS.map(({ at, radius, speed, start }) => {
    const angle = start + time * speed;
    const center = toGround(at);
    const width = radius[0] * METERS_PER_PIXEL;
    const depth = radius[1] * METERS_PER_PIXEL;
    const dx = Math.cos(angle) * width * speed;
    const dz = -Math.sin(angle) * depth * speed;
    return {
      x: center.x + Math.sin(angle) * width,
      z: center.z + Math.cos(angle) * depth,
      turn: Math.atan2(dx, dz),
      speed: Math.hypot(dx, dz),
    };
  });
}

export function getBoatHeight(time: number, index: number): number {
  return WATER_LEVEL - 0.1 + Math.sin(time * 0.9 + index) * 0.03;
}

export function placeBoat(
  { x, z, turn }: BoatPose,
  time: number,
  index: number,
): Mat4 {
  return compose(
    translation(x, getBoatHeight(time, index), z),
    rotationY(turn),
    rotationZ(Math.sin(time * 0.8 + index * 2) * 0.025),
  );
}

export function placeDucks(time: number, boat: Ground): Mat4[] {
  return DUCKS.map(({ at, radius, speed, start }) => {
    const angle = start + time * speed;
    const center = toGround(at);
    const x = center.x + Math.sin(angle) * radius;
    const z = center.z + Math.cos(angle) * radius;
    const gap = Math.hypot(x - boat.x, z - boat.z) || 1;
    const flee = clamp(DUCK_SCARE - gap, 0, 3.2);
    return compose(
      translation(
        x + ((x - boat.x) / gap) * flee,
        WATER_LEVEL - 0.05 + Math.sin(time * 2 + start) * 0.015,
        z + ((z - boat.z) / gap) * flee,
      ),
      rotationY(angle + (Math.PI / 2) * Math.sign(speed)),
      rotationX(Math.sin(time * 1.6 + start) * 0.04),
    );
  });
}
