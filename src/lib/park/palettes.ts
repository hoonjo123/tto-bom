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
  exposure: number;
};

export const PALETTES: Record<TimeOfDay, Palette> = {
  day: {
    sun: [0.42, 0.72, 0.46],
    light: [2.35, 2.05, 1.6],
    ambientSky: [0.86, 0.9, 1.0],
    ambientGround: [0.66, 0.58, 0.5],
    zenith: [0.12, 0.34, 0.86],
    horizon: [0.66, 0.86, 1.08],
    glow: [2.6, 2.3, 1.7],
    fog: [0.62, 0.76, 0.92],
    cloud: [1.3, 1.3, 1.32],
    water: [0.09, 0.24, 0.24],
    deepWater: [0.025, 0.09, 0.11],
    night: 0,
    exposure: 0.66,
  },
  sunset: {
    sun: [-0.78, 0.34, 0.42],
    light: [3.1, 1.42, 0.55],
    ambientSky: [0.68, 0.54, 0.64],
    ambientGround: [0.54, 0.38, 0.34],
    zenith: [0.14, 0.18, 0.42],
    horizon: [1.05, 0.5, 0.28],
    glow: [3, 1.4, 0.5],
    fog: [0.72, 0.42, 0.34],
    cloud: [1.25, 0.66, 0.52],
    water: [0.16, 0.14, 0.16],
    deepWater: [0.05, 0.06, 0.1],
    night: 0.45,
    exposure: 0.78,
  },
  night: {
    sun: [0.4, 0.75, -0.5],
    light: [0.11, 0.15, 0.27],
    ambientSky: [0.1, 0.12, 0.21],
    ambientGround: [0.065, 0.07, 0.12],
    zenith: [0.004, 0.008, 0.026],
    horizon: [0.035, 0.045, 0.11],
    glow: [0.12, 0.14, 0.2],
    fog: [0.024, 0.032, 0.075],
    cloud: [0.04, 0.05, 0.1],
    water: [0.05, 0.08, 0.14],
    deepWater: [0.01, 0.02, 0.05],
    night: 1,
    exposure: 1.7,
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
    exposure: a.exposure + (b.exposure - a.exposure) * t,
  };
}
