export type MapPoint = [number, number];
export type Ground = { x: number; z: number };

export const MAP_WIDTH = 1344;
export const MAP_HEIGHT = 756;
export const METERS_PER_PIXEL = 0.12;
export const WATER_LEVEL = -0.45;

export const LAKE: MapPoint[] = [
  [650, 300],
  [615, 300],
  [570, 285],
  [520, 258],
  [470, 235],
  [420, 224],
  [370, 225],
  [325, 240],
  [297, 265],
  [287, 298],
  [303, 332],
  [335, 354],
  [352, 382],
  [348, 412],
  [325, 440],
  [302, 465],
  [290, 495],
  [293, 525],
  [315, 550],
  [350, 565],
  [395, 572],
  [450, 565],
  [510, 545],
  [570, 515],
  [615, 495],
  [650, 484],
  [695, 484],
  [735, 492],
  [780, 510],
  [830, 535],
  [890, 560],
  [950, 570],
  [1010, 565],
  [1060, 545],
  [1090, 520],
  [1096, 492],
  [1075, 466],
  [1045, 440],
  [1031, 402],
  [1031, 365],
  [1046, 330],
  [1064, 300],
  [1060, 270],
  [1030, 245],
  [980, 228],
  [920, 225],
  [860, 238],
  [800, 262],
  [740, 290],
  [695, 300],
];

export const RING: MapPoint[] = [
  [672, 172],
  [740, 170],
  [800, 150],
  [860, 130],
  [930, 120],
  [1000, 125],
  [1070, 145],
  [1130, 180],
  [1180, 235],
  [1210, 300],
  [1222, 370],
  [1215, 440],
  [1190, 505],
  [1145, 560],
  [1085, 600],
  [1010, 625],
  [930, 636],
  [860, 635],
  [800, 622],
  [745, 612],
  [672, 612],
  [600, 612],
  [545, 622],
  [480, 636],
  [400, 635],
  [320, 618],
  [250, 585],
  [190, 535],
  [150, 470],
  [128, 400],
  [125, 330],
  [140, 265],
  [175, 205],
  [225, 160],
  [290, 130],
  [360, 120],
  [430, 125],
  [500, 145],
  [560, 165],
  [612, 172],
];

export const LAMPS: MapPoint[] = [
  [262, 98],
  [240, 166],
  [167, 160],
  [92, 325],
  [88, 425],
  [133, 548],
  [218, 628],
  [463, 595],
  [441, 662],
  [881, 595],
  [902, 662],
  [1097, 648],
  [1212, 548],
  [1257, 425],
  [1253, 325],
  [1194, 180],
  [1138, 130],
  [560, 118],
  [784, 205],
  [985, 190],
  [385, 190],
];

export const CHERRY_TREES: MapPoint[] = [
  [300, 98],
  [363, 84],
  [430, 84],
  [490, 98],
  [552, 112],
  [612, 134],
  [730, 130],
  [790, 110],
  [852, 94],
  [917, 84],
  [983, 84],
  [1047, 90],
  [1112, 112],
  [290, 192],
  [352, 178],
  [417, 180],
  [478, 196],
  [537, 214],
  [598, 236],
  [745, 236],
  [807, 216],
  [868, 198],
  [928, 184],
  [990, 184],
  [1052, 194],
  [1258, 262],
  [747, 76],
];

export const GREEN_TREES: MapPoint[] = [
  [62, 98],
  [130, 74],
  [95, 118],
  [172, 94],
  [210, 74],
  [253, 68],
  [112, 190],
  [57, 225],
  [60, 276],
  [55, 334],
  [235, 232],
  [200, 262],
  [230, 290],
  [262, 312],
  [212, 324],
  [172, 350],
  [302, 346],
  [180, 458],
  [210, 504],
  [257, 496],
  [280, 572],
  [75, 474],
  [88, 516],
  [102, 580],
  [62, 614],
  [60, 690],
  [152, 708],
  [258, 690],
  [495, 684],
  [1172, 78],
  [1265, 200],
  [1288, 150],
  [1293, 234],
  [1290, 336],
  [1288, 448],
  [1268, 494],
  [1250, 546],
  [1270, 590],
  [1285, 636],
  [1285, 690],
  [1135, 690],
  [1072, 690],
  [848, 684],
  [595, 66],
  [360, 700],
  [600, 712],
  [745, 712],
  [960, 706],
];

export const PINE_TREES: MapPoint[] = [
  [95, 74],
  [52, 154],
  [72, 184],
  [95, 250],
  [175, 292],
  [52, 454],
  [52, 560],
  [172, 684],
  [207, 690],
  [778, 66],
];

export type BenchSpot = {
  at: MapPoint;
  facing: MapPoint;
  isTaken?: boolean;
};

export const BENCHES: BenchSpot[] = [
  { at: [200, 140], facing: [290, 260] },
  { at: [236, 122], facing: [330, 260] },
  { at: [130, 214], facing: [300, 330] },
  { at: [456, 102], facing: [456, 300], isTaken: true },
  { at: [885, 98], facing: [885, 300] },
  { at: [1215, 212], facing: [1060, 320] },
  { at: [1190, 588], facing: [1040, 470] },
  { at: [1012, 668], facing: [1000, 400] },
  { at: [932, 668], facing: [920, 400], isTaken: true },
  { at: [410, 668], facing: [410, 400] },
  { at: [330, 662], facing: [350, 400] },
  { at: [156, 596], facing: [320, 480] },
  { at: [596, 544], facing: [672, 612] },
  { at: [748, 544], facing: [672, 612] },
  { at: [592, 682], facing: [672, 612] },
  { at: [752, 682], facing: [672, 612] },
];

export const FREE_TABLES = [0, 3, 4];

export const TABLES: MapPoint[] = [
  [1126, 268],
  [1078, 352],
  [1064, 408],
  [1100, 446],
  [1106, 320],
];

export const PLAZA = { at: [672, 612] as MapPoint, radius: 14.4 };
export const PLAZA_BEDS = {
  turns: [0.16, 0.34, 0.66, 0.84],
  spread: 0.62,
  from: 12.2,
  to: 14.9,
};
export const PICNIC: MapPoint = [838, 206];
export const BALL_GAME: MapPoint = [842, 580];
export const BUBBLE_PLAY: MapPoint = [500, 582];
export const PLAZA_PLAY: MapPoint = [672, 666];
export const DUCK_FEEDING: MapPoint = [1004, 577];
export const BALLOON: MapPoint = [1196, 647];
export const CAFE: MapPoint = [1166, 390];
export const GAZEBO: MapPoint = [272, 408];
export const TOWER: Ground = { x: 80, z: -85.3 };

export const BRIDGE = {
  x: 0,
  width: 5.2,
  from: (300 - MAP_HEIGHT / 2) * METERS_PER_PIXEL,
  to: (484 - MAP_HEIGHT / 2) * METERS_PER_PIXEL,
  rise: 1.1,
};

export const DOCK = {
  x: (958 - MAP_WIDTH / 2) * METERS_PER_PIXEL,
  width: 2.8,
  from: (207 - MAP_HEIGHT / 2) * METERS_PER_PIXEL,
  to: (268 - MAP_HEIGHT / 2) * METERS_PER_PIXEL,
  height: 0.1,
};

export const BOUNDS = {
  minX: (44 - MAP_WIDTH / 2) * METERS_PER_PIXEL,
  maxX: (1302 - MAP_WIDTH / 2) * METERS_PER_PIXEL,
  minZ: (42 - MAP_HEIGHT / 2) * METERS_PER_PIXEL,
  maxZ: (712 - MAP_HEIGHT / 2) * METERS_PER_PIXEL,
};

export function toGround([x, y]: MapPoint): Ground {
  return {
    x: (x - MAP_WIDTH / 2) * METERS_PER_PIXEL,
    z: (y - MAP_HEIGHT / 2) * METERS_PER_PIXEL,
  };
}

export function getBenchTurn({ at, facing }: BenchSpot): number {
  const from = toGround(at);
  const to = toGround(facing);
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export function getBridgeHeight(z: number): number {
  const t = (z - BRIDGE.from) / (BRIDGE.to - BRIDGE.from);
  return t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI) * BRIDGE.rise + 0.06;
}

export function smoothLoop(points: MapPoint[], steps: number): Ground[] {
  const count = points.length;
  return points.flatMap((_, index) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map(
      (offset) => points[(index + offset + count) % count],
    );
    return Array.from({ length: steps }, (_unused, step) => {
      const t = step / steps;
      const at = (axis: 0 | 1) =>
        0.5 *
        (2 * b[axis] +
          (c[axis] - a[axis]) * t +
          (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
          (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t);
      return toGround([at(0), at(1)]);
    });
  });
}

export function resample(points: Ground[], gap: number): Ground[] {
  const result: Ground[] = [];
  let rest = 0;
  points.forEach((from, index) => {
    const to = points[(index + 1) % points.length];
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    let at = rest;
    while (at < length) {
      const t = at / length;
      result.push({
        x: from.x + (to.x - from.x) * t,
        z: from.z + (to.z - from.z) * t,
      });
      at += gap;
    }
    rest = at - length;
  });
  return result;
}
