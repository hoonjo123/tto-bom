import type { Vec3 } from "./math";

export type TimeOfDay = "day" | "sunset" | "night";

export type Palette = {
  sun: Vec3;
  light: Vec3;
  ambientSky: Vec3;
  ambientGround: Vec3;
  zenith: Vec3;
  horizon: Vec3;
  glow: Vec3;
  fog: Vec3;
  cloud: Vec3;
  water: Vec3;
  deepWater: Vec3;
  night: number;
};

export const PALETTES: Record<TimeOfDay, Palette> = {
  day: {
    sun: [0.42, 0.78, 0.46],
    light: [0.4, 0.35, 0.26],
    ambientSky: [0.78, 0.77, 0.83],
    ambientGround: [0.74, 0.69, 0.69],
    zenith: [0.38, 0.66, 0.92],
    horizon: [0.84, 0.92, 0.97],
    glow: [1, 0.95, 0.82],
    fog: [0.83, 0.89, 0.95],
    cloud: [1, 1, 1],
    water: [0.5, 0.79, 0.88],
    deepWater: [0.28, 0.6, 0.76],
    night: 0,
  },
  sunset: {
    sun: [-0.78, 0.36, 0.42],
    light: [0.52, 0.34, 0.16],
    ambientSky: [0.72, 0.6, 0.67],
    ambientGround: [0.66, 0.54, 0.56],
    zenith: [0.44, 0.45, 0.74],
    horizon: [1, 0.74, 0.58],
    glow: [1, 0.72, 0.42],
    fog: [0.96, 0.74, 0.68],
    cloud: [1, 0.78, 0.74],
    water: [0.84, 0.62, 0.66],
    deepWater: [0.42, 0.42, 0.62],
    night: 0.55,
  },
  night: {
    sun: [0.4, 0.75, -0.5],
    light: [0.13, 0.17, 0.28],
    ambientSky: [0.3, 0.34, 0.53],
    ambientGround: [0.26, 0.27, 0.43],
    zenith: [0.05, 0.08, 0.2],
    horizon: [0.22, 0.26, 0.45],
    glow: [0.5, 0.56, 0.8],
    fog: [0.17, 0.2, 0.36],
    cloud: [0.24, 0.28, 0.46],
    water: [0.2, 0.28, 0.48],
    deepWater: [0.07, 0.12, 0.28],
    night: 1,
  },
};

export function blendPalettes(a: Palette, b: Palette, t: number): Palette {
  const blend = (from: Vec3, to: Vec3): Vec3 => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
  return {
    sun: t < 0.5 ? a.sun : b.sun,
    light: blend(a.light, b.light),
    ambientSky: blend(a.ambientSky, b.ambientSky),
    ambientGround: blend(a.ambientGround, b.ambientGround),
    zenith: blend(a.zenith, b.zenith),
    horizon: blend(a.horizon, b.horizon),
    glow: blend(a.glow, b.glow),
    fog: blend(a.fog, b.fog),
    cloud: blend(a.cloud, b.cloud),
    water: blend(a.water, b.water),
    deepWater: blend(a.deepWater, b.deepWater),
    night: a.night + (b.night - a.night) * t,
  };
}
