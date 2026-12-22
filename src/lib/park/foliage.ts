import { splitIntoChunks, type Chunk } from "./chunks";
import {
  BOUNDS,
  BRIDGE,
  CHERRY_TREES,
  GREEN_TREES,
  MAP_HEIGHT,
  MAP_WIDTH,
  METERS_PER_PIXEL,
  PICNIC,
  PINE_TREES,
  PLAZA,
  PLAZA_BEDS,
  toGround,
  type Ground,
} from "./layout";
import { createRandom, cross, normalize, type Vec3 } from "./math";
import { MeshBuilder, hex, shade, type MeshData } from "./mesh";

const VERTEX_FLOATS = 8;
const CARD_INDICES = 6;
const TREE_CHUNK = 9;
const MEADOW_CHUNK = 8;
const CELL = {
  cherry: 0,
  cherryShade: 1,
  leaf: 2,
  darkLeaf: 3,
  tulip: 4,
  daisy: 5,
  grass: 6,
};

export type GroundProbe = (
  x: number,
  z: number,
) => {
  path: number;
  lake: number;
  deck: number;
};

export type FoliageData = {
  vertices: number[];
  tints: number[];
  indices: number[];
};

type Tint = [number, number, number];

class FoliageBuilder {
  readonly data: FoliageData = { vertices: [], tints: [], indices: [] };

  card(
    center: Vec3,
    side: Vec3,
    up: Vec3,
    normal: Vec3,
    cell: number,
    tint: Tint,
    sway: [number, number],
  ) {
    const { vertices, tints, indices } = this.data;
    const first = vertices.length / VERTEX_FLOATS;
    const u = (cell % 4) / 4;
    const v = Math.floor(cell / 4) / 2;
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].forEach(([s, t]) => {
      vertices.push(
        center[0] + side[0] * s + up[0] * t,
        center[1] + side[1] * s + up[1] * t,
        center[2] + side[2] * s + up[2] * t,
        ...normal,
        u + (s * 0.5 + 0.5) * 0.25 * 0.98 + 0.0025,
        v + (0.5 - t * 0.5) * 0.5 * 0.98 + 0.005,
      );
      tints.push(
        Math.min(tint[0] * 200, 255),
        Math.min(tint[1] * 200, 255),
        Math.min(tint[2] * 200, 255),
        (t > 0 ? sway[1] : sway[0]) * 255,
      );
    });
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  crown(
    center: Vec3,
    radius: Vec3,
    count: number,
    size: number,
    cells: number[],
    middle: Vec3,
    random: () => number,
  ) {
    for (let index = 0; index < count; index += 1) {
      const height = 1 - ((index + 0.5) / count) * 1.72;
      const angle = index * 2.39996 + random() * 0.7;
      const flat = Math.sqrt(Math.max(1 - height * height, 0));
      const out: Vec3 = [
        Math.sin(angle) * flat,
        height,
        Math.cos(angle) * flat,
      ];
      const at: Vec3 = [
        center[0] + out[0] * radius[0],
        center[1] + out[1] * radius[1],
        center[2] + out[2] * radius[2],
      ];
      const face = normalize([
        out[0] + (random() - 0.5) * 0.8,
        out[1] * 0.8 + (random() - 0.5) * 0.8,
        out[2] + (random() - 0.5) * 0.8,
      ]);
      const guide: Vec3 = Math.abs(face[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const side = normalize(cross(guide, face));
      const up = cross(face, side);
      const spin = random() * Math.PI * 2;
      const s = Math.sin(spin) * size * (0.85 + random() * 0.35);
      const c = Math.cos(spin) * size * (0.85 + random() * 0.35);
      const normal = normalize([
        at[0] - middle[0],
        (at[1] - middle[1]) * 1.25,
        at[2] - middle[2],
      ]);
      const light =
        0.76 + Math.min(Math.max(normal[1] * 0.5 + 0.5, 0), 1) * 0.26;
      this.card(
        at,
        [
          side[0] * c + up[0] * s,
          side[1] * c + up[1] * s,
          side[2] * c + up[2] * s,
        ],
        [
          up[0] * c - side[0] * s,
          up[1] * c - side[1] * s,
          up[2] * c - side[2] * s,
        ],
        normal,
        cells[Math.floor(random() * cells.length)],
        [light, light * (0.96 + light * 0.04), light + (1 - light) * 0.35],
        [0.35, 0.35],
      );
    }
  }

  tuft(
    x: number,
    z: number,
    size: number,
    cell: number,
    tint: Tint,
    random: () => number,
    y = 0,
  ) {
    const turn = random() * Math.PI;
    [0, Math.PI / 2].forEach((offset) => {
      const angle = turn + offset;
      this.card(
        [x, y + size * 0.94, z],
        [Math.cos(angle) * size, 0, Math.sin(angle) * size],
        [0, size, 0],
        [0, 1, 0],
        cell,
        tint,
        [0, 0.5],
      );
    });
  }
}

function addTrunk(
  mesh: MeshBuilder,
  { x, z }: Ground,
  scale: number,
  color: string,
  random: () => number,
): Vec3[] {
  const lean = (random() - 0.5) * 0.7;
  const top: Vec3 = [
    x + lean * scale,
    2.5 * scale,
    z + (random() - 0.5) * 0.6 * scale,
  ];
  mesh.paint(color).tube(
    [
      [x, -0.1, z],
      [x, 0.25 * scale, z],
      [x + lean * 0.3 * scale, 1.2 * scale, z],
      top,
    ],
    [0.62, 0.42, 0.31, 0.3].map((radius) => radius * scale),
    9,
  );
  const turn = random() * Math.PI * 2;
  return Array.from({ length: 5 }, (_, index) => {
    const angle = turn + (index / 5) * Math.PI * 2;
    const reach = (1.7 + random() * 0.5) * scale;
    const end: Vec3 = [
      top[0] + Math.sin(angle) * reach,
      top[1] + (1.5 + random() * 0.7) * scale,
      top[2] + Math.cos(angle) * reach,
    ];
    mesh.paint(shade(hex(color), 1.06)).tube(
      [
        [top[0], top[1] - 0.25 * scale, top[2]],
        [
          top[0] + Math.sin(angle) * reach * 0.45,
          top[1] + 0.5 * scale,
          top[2] + Math.cos(angle) * reach * 0.45,
        ],
        end,
      ],
      [0.22, 0.15, 0.07].map((radius) => radius * scale),
      6,
    );
    return end;
  });
}

function addTree(
  foliage: FoliageBuilder,
  trunks: MeshBuilder,
  point: Ground,
  scale: number,
  cells: number[],
  trunkColor: string,
  random: () => number,
) {
  const ends = addTrunk(trunks, point, scale, trunkColor, random);
  const middle: Vec3 = [point.x, 4.3 * scale, point.z];
  foliage.crown(
    [point.x, 5.5 * scale, point.z],
    [2.3 * scale, 1.9 * scale, 2.3 * scale],
    34,
    1.32 * scale,
    cells,
    middle,
    random,
  );
  ends.forEach((end) =>
    foliage.crown(
      [end[0], end[1] + 0.25 * scale, end[2]],
      [1.6 * scale, 1.25 * scale, 1.6 * scale],
      19,
      1.12 * scale,
      cells,
      middle,
      random,
    ),
  );
}

function addPine(
  foliage: FoliageBuilder,
  trunks: MeshBuilder,
  { x, z }: Ground,
  scale: number,
  random: () => number,
) {
  trunks
    .paint("#7d5a42")
    .at([x, -0.1, z], () =>
      trunks.cylinder(0.3 * scale, 0.1 * scale, 7 * scale, 8),
    );
  for (let layer = 0; layer < 5; layer += 1) {
    const radius = (2.2 - layer * 0.42) * scale;
    const y = (1.7 + layer * 1.35) * scale;
    foliage.crown(
      [x, y, z],
      [radius, 0.6 * scale, radius],
      13 - layer * 2,
      (1.05 - layer * 0.12) * scale,
      [CELL.darkLeaf],
      [x, y - 1.2, z],
      random,
    );
  }
}

function isCrossed({ x, z }: Ground): boolean {
  return (
    Math.abs(x - BRIDGE.x) < 4.5 ||
    Math.abs(z - (382 - MAP_HEIGHT / 2) * METERS_PER_PIXEL) < 4
  );
}

function addHedges(foliage: FoliageBuilder, random: () => number) {
  const bush = (x: number, z: number, scale: number) => {
    if (!isCrossed({ x, z })) {
      foliage.crown(
        [x, 0.7 * scale, z],
        [1.05 * scale, 0.7 * scale, 1.05 * scale],
        9,
        0.85 * scale,
        [CELL.leaf, CELL.darkLeaf],
        [x, 0, z],
        random,
      );
    }
  };
  for (let x = BOUNDS.minX - 1; x < BOUNDS.maxX + 1; x += 1.9) {
    bush(x, BOUNDS.minZ - 1.4, 1.15);
    bush(x, BOUNDS.maxZ + 1.4, 1.15);
  }
  for (let z = BOUNDS.minZ - 1; z < BOUNDS.maxZ + 1; z += 1.9) {
    bush(BOUNDS.minX - 1.4, z, 1.15);
    bush(BOUNDS.maxX + 1.4, z, 1.15);
  }
}

function addPlazaBeds(
  foliage: FoliageBuilder,
  mesh: MeshBuilder,
  random: () => number,
) {
  const center = toGround(PLAZA.at);
  PLAZA_BEDS.turns.forEach((turn) => {
    const middle = turn * Math.PI * 2;
    const steps = 9;
    const at = (index: number, radius: number): Vec3 => {
      const angle = middle + (index / steps - 0.5) * PLAZA_BEDS.spread;
      return [
        center.x + Math.sin(angle) * radius,
        0.34,
        center.z + Math.cos(angle) * radius,
      ];
    };
    const edge = [
      ...Array.from({ length: steps + 1 }, (_, i) => at(i, PLAZA_BEDS.from)),
      ...Array.from({ length: steps + 1 }, (_, i) =>
        at(steps - i, PLAZA_BEDS.to),
      ),
    ];
    mesh.paint("#d9cfc2").tube(
      [...edge, edge[0]].map(([x, , z]) => [x, 0.2, z] as Vec3),
      0.2,
      6,
    );
    for (let index = 0; index < steps; index += 1) {
      mesh
        .paint("#7f5f47")
        .quad(
          at(index, PLAZA_BEDS.from),
          at(index + 1, PLAZA_BEDS.from),
          at(index + 1, PLAZA_BEDS.to),
          at(index, PLAZA_BEDS.to),
        );
    }
    for (let index = 0; index < 64; index += 1) {
      const [x, , z] = at(random() * steps, 12.5 + random() * 2.1);
      foliage.tuft(
        x,
        z,
        0.42 + random() * 0.2,
        random() < 0.6 ? CELL.tulip : CELL.daisy,
        [0.88, 0.88, 0.88],
        random,
        0.3,
      );
    }
  });
}

function addMeadow(
  foliage: FoliageBuilder,
  probe: GroundProbe,
  random: () => number,
) {
  const picnic = toGround(PICNIC);
  const pick = () => ({
    x: (random() - 0.5) * MAP_WIDTH * METERS_PER_PIXEL * 0.94,
    z: (random() - 0.5) * MAP_HEIGHT * METERS_PER_PIXEL * 0.9,
  });
  for (let index = 0; index < 5200; index += 1) {
    const { x, z } = pick();
    const { path, lake, deck } = probe(x, z);
    if (Math.hypot(x - picnic.x, z - picnic.z) < 2.4) {
      continue;
    }
    if (path < 0.75 || lake < 0.9 || deck < 0.3) {
      continue;
    }
    const edge = Math.min(path, lake);
    const isFlowerStrip =
      path < 1.9 && Math.sin(x * 0.42) + Math.cos(z * 0.5) > 0.35;
    if (isFlowerStrip) {
      const cell = Math.sin(x * 0.9 + z) > 0 ? CELL.tulip : CELL.daisy;
      for (let bloom = 0; bloom < 4; bloom += 1) {
        foliage.tuft(
          x + (random() - 0.5) * 0.9,
          z + (random() - 0.5) * 0.9,
          0.34 + random() * 0.18,
          cell,
          [0.88, 0.88, 0.88],
          random,
        );
      }
    } else if (edge < 4 || random() < 0.4) {
      const tone = 0.76 + random() * 0.16;
      foliage.tuft(
        x,
        z,
        0.16 + random() * 0.2,
        random() < 0.1 ? CELL.daisy : CELL.grass,
        [tone, tone, tone * 0.95],
        random,
      );
    }
  }
  const strip = [
    [1166, 262],
    [1172, 276],
    [1178, 290],
    [1184, 304],
    [1152, 500],
    [1146, 516],
    [1138, 530],
    [1128, 546],
  ];
  strip.forEach(([px, py]) => {
    const { x, z } = toGround([px, py]);
    for (let index = 0; index < 16; index += 1) {
      foliage.tuft(
        x + (random() - 0.5) * 1.7,
        z + (random() - 0.5) * 1.9,
        0.4 + random() * 0.16,
        random() < 0.5 ? CELL.tulip : CELL.daisy,
        [0.88, 0.88, 0.88],
        random,
        0.05,
      );
    }
  });
}

export function createFoliage(probe: GroundProbe): {
  foliage: FoliageData;
  trunks: MeshData;
  trees: Chunk[];
  meadow: Chunk[];
} {
  const random = createRandom(27);
  const foliage = new FoliageBuilder();
  const trunks = new MeshBuilder();

  CHERRY_TREES.forEach((tree) =>
    addTree(
      foliage,
      trunks,
      toGround(tree),
      1.12 + random() * 0.24,
      [CELL.cherry, CELL.cherry, CELL.cherryShade],
      "#91684f",
      random,
    ),
  );
  GREEN_TREES.forEach((tree) =>
    addTree(
      foliage,
      trunks,
      toGround(tree),
      0.92 + random() * 0.3,
      random() < 0.7 ? [CELL.leaf] : [CELL.leaf, CELL.darkLeaf],
      "#957153",
      random,
    ),
  );
  PINE_TREES.forEach((tree) =>
    addPine(foliage, trunks, toGround(tree), 0.95 + random() * 0.25, random),
  );
  addHedges(foliage, random);
  addPlazaBeds(foliage, trunks, random);
  const treeCount = foliage.data.indices.length;
  addMeadow(foliage, probe, random);

  const { vertices, tints, indices } = foliage.data;
  const split = (part: number[], size: number) =>
    splitIntoChunks(
      { values: vertices, stride: VERTEX_FLOATS },
      part,
      size,
      CARD_INDICES,
    );
  const trees = split(indices.slice(0, treeCount), TREE_CHUNK);
  const meadow = split(indices.slice(treeCount), MEADOW_CHUNK);
  return {
    foliage: {
      vertices,
      tints,
      indices: [...trees.indices, ...meadow.indices],
    },
    trunks: trunks.data,
    trees: trees.chunks,
    meadow: meadow.chunks.map((chunk) => ({
      ...chunk,
      first: chunk.first + treeCount,
    })),
  };
}
