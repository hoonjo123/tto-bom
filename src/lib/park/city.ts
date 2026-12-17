import { MAP_HEIGHT, MAP_WIDTH, METERS_PER_PIXEL, TOWER } from "./layout";
import {
  compose,
  createRandom,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import { hex, MeshBuilder, shade, type Color, type MeshData } from "./mesh";

export const SURFACE = {
  plain: 0,
  road: 0.2,
  windows: 0.4,
  glass: 0.6,
  light: 0.7,
  tower: 0.8,
  water: 1,
};

const ROAD_LEVEL = -0.25;
const ROAD_WIDTH = 9;
const BLOCK_X = 40;
const BLOCK_Z = 128 / 3;
const FIRST_X = 100;
const FIRST_Z = 64;
const CITY_REACH = { x: 12, back: 9, front: 11 };
const FAR = 1100;

export const RIVER = {
  from: FIRST_Z + BLOCK_Z * 3 + ROAD_WIDTH / 2,
  to: FIRST_Z + BLOCK_Z * 5.4,
};
const BRIDGE_LINES = [-180, 100, 300];
const WHEEL: Vec3 = [-52, 0, RIVER.from - 24];
const WHEEL_RADIUS = 21;
const HILL: Vec3 = [-300, 0, -190];

const CAR_COUNT = 54;
const BIRD_COUNT = 7;
const CAR_LANE = 2.1;
const CAR_REACH = 250;

const WALLS = [
  "#f7e4d6",
  "#f3ead9",
  "#e3ebf0",
  "#efe1ea",
  "#e4eddf",
  "#f6dcd0",
  "#ece6f2",
].map(hex);
const ROOFS = ["#8fc9a4", "#f0a58f", "#8fbfe0", "#f3cc7e", "#c9a9d8"].map(hex);
const GLASS = ["#a9d3ea", "#b9dde0", "#b4c6ea", "#c7dcec"].map(hex);
const LEAVES = ["#8fc07a", "#7bb06c", "#a3cc84", "#f5b9cc"].map(hex);

type Block = { x: number; z: number; width: number; depth: number };
type Random = () => number;

function isRiver(z: number): boolean {
  return z > RIVER.from - 4 && z < RIVER.to + 4;
}

function pick<T>(items: T[], random: Random): T {
  return items[Math.floor(random() * items.length)];
}

function addSheet(
  mesh: MeshBuilder,
  y: number,
  [left, right, back, front]: [number, number, number, number],
) {
  mesh.quad(
    [left, y, front],
    [right, y, front],
    [right, y, back],
    [left, y, back],
  );
}

function addGround(mesh: MeshBuilder) {
  const x = (MAP_WIDTH * METERS_PER_PIXEL) / 2;
  const z = (MAP_HEIGHT * METERS_PER_PIXEL) / 2;
  const edgeX = FIRST_X - ROAD_WIDTH / 2;
  const edgeZ = FIRST_Z - ROAD_WIDTH / 2;
  mesh.paint("#cfd6c0", SURFACE.plain);
  addSheet(mesh, -0.04, [-edgeX, edgeX, -edgeZ, -z]);
  addSheet(mesh, -0.04, [-edgeX, edgeX, z, edgeZ]);
  addSheet(mesh, -0.04, [-edgeX, -x, -z, z]);
  addSheet(mesh, -0.04, [x, edgeX, -z, z]);

  mesh.paint("#9a98a3", SURFACE.road);
  addSheet(mesh, ROAD_LEVEL, [-FAR, FAR, -FAR, -edgeZ]);
  addSheet(mesh, ROAD_LEVEL, [-FAR, -edgeX, -edgeZ, edgeZ]);
  addSheet(mesh, ROAD_LEVEL, [edgeX, FAR, -edgeZ, edgeZ]);
  addSheet(mesh, ROAD_LEVEL, [-FAR, FAR, edgeZ, RIVER.from]);
  addSheet(mesh, ROAD_LEVEL, [-FAR, FAR, RIVER.to, FAR]);

  mesh.paint("#7fb9d6", SURFACE.water);
  addSheet(mesh, -2, [-FAR, FAR, RIVER.from, RIVER.to]);
  mesh.paint("#cbbfb0", SURFACE.plain);
  mesh.quad(
    [-FAR, -2, RIVER.from],
    [FAR, -2, RIVER.from],
    [FAR, ROAD_LEVEL, RIVER.from],
    [-FAR, ROAD_LEVEL, RIVER.from],
  );
  mesh.quad(
    [-FAR, -2, RIVER.to],
    [FAR, -2, RIVER.to],
    [FAR, ROAD_LEVEL, RIVER.to],
    [-FAR, ROAD_LEVEL, RIVER.to],
  );
}

function addTreeBlob(
  mesh: MeshBuilder,
  x: number,
  z: number,
  size: number,
  color: Color,
) {
  mesh
    .paint(color, SURFACE.plain)
    .at([x, size * 0.8, z], () =>
      mesh.blob([size, size * 0.9, size], { segments: 6, rings: 4 }),
    );
}

function addApartments(
  mesh: MeshBuilder,
  plants: MeshBuilder,
  { x, z, width, depth }: Block,
  random: Random,
) {
  const color = pick(WALLS, random);
  const accent = pick(ROOFS, random);
  const height = 26 + Math.floor(random() * 8) * 3.4;
  [-1, 0, 1].forEach((row) => {
    const tall = height + Math.floor(random() * 3 - 1) * 3.4;
    const at: Vec3 = [x + (random() - 0.5) * 3, 0.1, z + (row * depth) / 3.1];
    mesh.at(at, () => {
      mesh.paint(color, SURFACE.windows).box(width * 0.78, tall, 6.4);
      mesh
        .paint(accent, SURFACE.plain)
        .at([-width * 0.39 - 0.1, 0, 0], () => mesh.box(0.5, tall + 1.2, 6.8));
      mesh
        .paint(shade(color, 0.9), SURFACE.plain)
        .at([width * 0.12, tall, 0], () => mesh.box(5, 2.2, 4));
    });
  });
  for (let index = 0; index < 5; index += 1) {
    addTreeBlob(
      plants,
      x + (index / 4 - 0.5) * width * 0.8,
      z + depth / 6.2,
      1.7 + random() * 0.6,
      pick(LEAVES, random),
    );
  }
}

function addOffices(
  mesh: MeshBuilder,
  { x, z, width, depth }: Block,
  random: Random,
  boost: number,
) {
  [-1, 1].forEach((side) => {
    [-1, 1].forEach((row) => {
      if (random() < 0.18) {
        return;
      }
      const isGlass = random() < 0.5;
      const color = isGlass ? pick(GLASS, random) : pick(WALLS, random);
      const height = (14 + random() * 26) * boost;
      const wide = width * (0.34 + random() * 0.09);
      const deep = depth * (0.34 + random() * 0.09);
      mesh.at([x + side * width * 0.25, 0.1, z + row * depth * 0.25], () => {
        const surface = isGlass ? SURFACE.glass : SURFACE.windows;
        mesh.paint(color, surface).box(wide, height, deep);
        mesh
          .paint(shade(color, 0.88), SURFACE.plain)
          .at([0, height, 0], () => mesh.box(wide + 0.5, 0.7, deep + 0.5));
        mesh.paint(isGlass ? shade(color, 1.1) : pick(ROOFS, random));
        mesh.at([0, height + 0.7, 0], () =>
          mesh.box(wide * 0.62, 0.3, deep * 0.62),
        );
        if (random() < 0.4) {
          mesh
            .paint(shade(color, 0.96), surface)
            .at([0, height + 0.7, 0], () =>
              mesh.box(wide * 0.6, 4 + random() * 8, deep * 0.6),
            );
        }
      });
    });
  });
}

function addHouses(
  mesh: MeshBuilder,
  plants: MeshBuilder,
  { x, z, width, depth }: Block,
  random: Random,
) {
  for (let column = 0; column < 3; column += 1) {
    for (let row = 0; row < 3; row += 1) {
      const at: Vec3 = [
        x + ((column - 1) * width) / 3,
        0.1,
        z + ((row - 1) * depth) / 3,
      ];
      if (random() < 0.16) {
        addTreeBlob(plants, at[0], at[2], 2.6, pick(LEAVES, random));
        continue;
      }
      const height = 5.5 + random() * 6;
      mesh.at(at, () => {
        mesh.paint(pick(WALLS, random), SURFACE.windows);
        mesh.box(width * 0.25, height, depth * 0.24);
        mesh.paint(pick(ROOFS, random), SURFACE.plain);
        mesh.at([0, height, 0], () =>
          mesh.box(width * 0.27, 0.6, depth * 0.26),
        );
      });
    }
  }
}

function addGarden(
  mesh: MeshBuilder,
  plants: MeshBuilder,
  { x, z, width, depth }: Block,
  random: Random,
) {
  mesh
    .paint("#a8cf8c", SURFACE.plain)
    .at([x, 0.08, z], () => mesh.box(width * 0.96, 0.1, depth * 0.96));
  if (random() < 0.4) {
    mesh.paint("#e39a7d").at([x, 0.2, z], () => {
      mesh.box(width * 0.8, 0.12, depth * 0.56);
      mesh
        .paint("#8cc773")
        .at([0, 0.12, 0], () => mesh.box(width * 0.62, 0.1, depth * 0.4));
      mesh
        .paint("#ffffff")
        .at([0, 0.22, 0], () => mesh.box(0.4, 0.06, depth * 0.4));
    });
    return;
  }
  for (let index = 0; index < 13; index += 1) {
    addTreeBlob(
      plants,
      x + (random() - 0.5) * width * 0.82,
      z + (random() - 0.5) * depth * 0.82,
      2 + random() * 1.6,
      pick(LEAVES, random),
    );
  }
}

function addBlock(
  mesh: MeshBuilder,
  plants: MeshBuilder,
  block: Block,
  random: Random,
) {
  const { x, z, width, depth } = block;
  mesh
    .paint("#e2dbd0", SURFACE.plain)
    .at([x, ROAD_LEVEL, z], () => mesh.box(width, 0.35, depth));
  const away = Math.hypot(x, z);
  const isCenter = Math.hypot(x - 250, z + 130) < 130;
  const kind = random();
  if (isCenter) {
    addOffices(mesh, block, random, 1.7);
  } else if (away < 175) {
    if (kind < 0.5) {
      addHouses(mesh, plants, block, random);
    } else if (kind < 0.85) {
      addOffices(mesh, block, random, 0.7);
    } else {
      addGarden(mesh, plants, block, random);
    }
  } else if (kind < 0.4) {
    addApartments(mesh, plants, block, random);
  } else if (kind < 0.66) {
    addOffices(mesh, block, random, 1);
  } else if (kind < 0.86) {
    addHouses(mesh, plants, block, random);
  } else {
    addGarden(mesh, plants, block, random);
  }
}

function addBlocks(mesh: MeshBuilder, plants: MeshBuilder) {
  const random = createRandom(77);
  const width = BLOCK_X - ROAD_WIDTH;
  const depth = BLOCK_Z - ROAD_WIDTH;
  for (let column = -CITY_REACH.x; column < CITY_REACH.x; column += 1) {
    for (let row = -CITY_REACH.back; row < CITY_REACH.front; row += 1) {
      const x =
        FIRST_X - BLOCK_X * 2.5 + (column + 0.5) * BLOCK_X + BLOCK_X / 2;
      const z = (row + 0.5) * BLOCK_Z;
      const isPark = Math.abs(x) < FIRST_X && Math.abs(z) < FIRST_Z;
      const isHill = Math.hypot(x - HILL[0], z - HILL[2]) < 98;
      const isWheel = Math.hypot(x - WHEEL[0], z - WHEEL[2]) < 34;
      const isTower = Math.hypot(x - TOWER.x, z - TOWER.z) < 20;
      if (isPark || isHill || isWheel || isTower || isRiver(z)) {
        continue;
      }
      addBlock(mesh, plants, { x, z, width, depth }, random);
    }
  }
}

function addRiverside(mesh: MeshBuilder, plants: MeshBuilder) {
  const random = createRandom(31);
  [RIVER.from - 1.2, RIVER.to + 3].forEach((z) => {
    mesh
      .paint("#b5d59a", SURFACE.plain)
      .at([0, ROAD_LEVEL, z], () => mesh.box(760, 0.42, 5));
    for (let x = -370; x < 370; x += 9) {
      const isBridge = BRIDGE_LINES.some((line) => Math.abs(line - x) < 9);
      if (!isBridge) {
        addTreeBlob(
          plants,
          x,
          z,
          2.2 + random() * 0.7,
          LEAVES[random() < 0.6 ? 3 : 0],
        );
      }
    }
  });
  BRIDGE_LINES.forEach((x, index) => {
    const length = RIVER.to - RIVER.from;
    const middle = (RIVER.from + RIVER.to) / 2;
    mesh
      .paint("#9a98a3", SURFACE.road)
      .at([x, ROAD_LEVEL - 0.7, middle], () =>
        mesh.box(ROAD_WIDTH, 0.7, length),
      );
    const color = ["#f3b3a6", "#f7f2ea", "#9fc6e4"][index];
    mesh.paint(color, SURFACE.plain);
    const spans = 4;
    [-1, 1].forEach((side) => {
      for (let span = 0; span < spans; span += 1) {
        const from = RIVER.from + (length * span) / spans;
        const arch = Array.from(
          { length: 11 },
          (_, step): Vec3 => [
            x + side * (ROAD_WIDTH / 2 + 0.3),
            Math.sin((step / 10) * Math.PI) * 6.5,
            from + (length / spans) * (step / 10),
          ],
        );
        mesh.tube(arch, 0.42, 5);
        mesh.at([x + side * 3.4, -3, from], () => mesh.box(1.2, 2.6, 1.6));
      }
    });
  });
  for (let index = 0; index < 5; index += 1) {
    mesh.at(
      [-150 + index * 92, -1.9, RIVER.from + 28 + (index % 3) * 22],
      () => {
        mesh.paint("#ffffff", SURFACE.plain);
        mesh.blob([1.6, 0.8, 4.4], { segments: 10, rings: 6 });
        mesh
          .paint(ROOFS[index])
          .quad([0, 1, 2.6], [0, 1, -2.8], [0, 9, -0.6], [0, 9, 0]);
      },
    );
  }
}

function addHill(mesh: MeshBuilder, plants: MeshBuilder) {
  const random = createRandom(9);
  const [x, , z] = HILL;
  const heightAt = (reach: number) =>
    46 * Math.cos((reach * Math.PI) / 2) ** 1.6;
  mesh.paint("#8dbb78", SURFACE.plain).at([x, ROAD_LEVEL, z], () =>
    mesh.lathe(
      Array.from({ length: 9 }, (_, step): [number, number] => [
        92 * (1 - step / 8),
        heightAt(1 - step / 8),
      ]),
      26,
    ),
  );
  for (let index = 0; index < 190; index += 1) {
    const reach = Math.sqrt(random()) * 0.96;
    const angle = random() * Math.PI * 2;
    const size = 3 + random() * 2.4;
    plants.paint(random() < 0.8 ? LEAVES[index % 3] : LEAVES[3]);
    plants.at(
      [
        x + Math.sin(angle) * reach * 92,
        heightAt(reach) + size * 0.45,
        z + Math.cos(angle) * reach * 92,
      ],
      () => plants.blob([size, size * 0.85, size], { segments: 6, rings: 4 }),
    );
  }
  mesh.at([x, 45, z], () => {
    mesh.paint("#b86a52", SURFACE.plain);
    for (let post = 0; post < 6; post += 1) {
      const angle = (post / 6) * Math.PI * 2;
      mesh.at([Math.sin(angle) * 4.6, 0, Math.cos(angle) * 4.6], () =>
        mesh.cylinder(0.45, 0.45, 8, 6),
      );
    }
    mesh.paint("#6d7f86").at([0, 8, 0], () =>
      mesh.lathe(
        [
          [7.6, 0],
          [4.4, 1.8],
          [0.2, 5.4],
        ],
        6,
      ),
    );
  });
}

function addMountains(mesh: MeshBuilder) {
  const random = createRandom(58);
  [
    { radius: 940, height: 150, color: "#9fbcae" },
    { radius: 1050, height: 235, color: "#a9bdcc" },
  ].forEach(({ radius, height, color }, layer) => {
    const steps = 72;
    const shift = random() * 9;
    const point = (step: number, top: boolean): Vec3 => {
      const angle = (step / steps) * Math.PI * 2;
      const wave =
        Math.sin(angle * 5 + shift) * 0.3 +
        Math.sin(angle * 11 + shift * 2 + layer) * 0.2 +
        Math.sin(angle * 23 + shift * 3) * 0.1;
      return [
        Math.sin(angle) * radius,
        top ? height * (0.55 + wave * 0.6) : -8,
        Math.cos(angle) * radius,
      ];
    };
    mesh.paint(color, SURFACE.plain);
    for (let step = 0; step < steps; step += 1) {
      mesh.quad(
        point(step + 1, false),
        point(step, false),
        point(step, true),
        point(step + 1, true),
      );
    }
  });
}

export function createCity(): { town: MeshData; plants: MeshData } {
  const mesh = new MeshBuilder();
  const plants = new MeshBuilder();
  addGround(mesh);
  addBlocks(mesh, plants);
  addRiverside(mesh, plants);
  addHill(mesh, plants);
  addMountains(mesh);
  mesh
    .paint("#a8cf8c", SURFACE.plain)
    .at([WHEEL[0], ROAD_LEVEL, WHEEL[2]], () => mesh.box(44, 0.4, 32));
  mesh.paint("#f7f2ea");
  [-1, 1].forEach((side) =>
    [-1, 1].forEach((foot) =>
      mesh.tube(
        [
          [WHEEL[0] + foot * 10, 0, WHEEL[2] + side * 3.4],
          [WHEEL[0], WHEEL_RADIUS + 3.4, WHEEL[2] + side * 2],
        ],
        0.55,
        6,
      ),
    ),
  );
  return { town: mesh.data, plants: plants.data };
}

export function createWheel(): MeshData {
  const mesh = new MeshBuilder();
  const cabins = 16;
  [-1.2, 1.2].forEach((z) => {
    const rim = Array.from({ length: 33 }, (_, step): Vec3 => {
      const angle = (step / 32) * Math.PI * 2;
      return [
        Math.sin(angle) * WHEEL_RADIUS,
        Math.cos(angle) * WHEEL_RADIUS,
        z,
      ];
    });
    mesh.paint("#fffaf2", 0.35).tube(rim, 0.32, 5);
    for (let spoke = 0; spoke < cabins / 2; spoke += 1) {
      const angle = (spoke / (cabins / 2)) * Math.PI;
      const tip: Vec3 = [
        Math.sin(angle) * WHEEL_RADIUS,
        Math.cos(angle) * WHEEL_RADIUS,
        z,
      ];
      mesh.tube([tip, [-tip[0], -tip[1], z]], 0.14, 4);
    }
  });
  for (let cabin = 0; cabin < cabins; cabin += 1) {
    const angle = (cabin / cabins) * Math.PI * 2;
    mesh.paint(ROOFS[cabin % ROOFS.length], 0.75);
    mesh.at(
      [
        Math.sin(angle) * (WHEEL_RADIUS + 0.4),
        Math.cos(angle) * (WHEEL_RADIUS + 0.4),
        0,
      ],
      () => mesh.blob([1.5, 1.5, 1.6], { segments: 10, rings: 7 }),
    );
  }
  return mesh.data;
}

export function createCar(): MeshData {
  const mesh = new MeshBuilder();
  mesh.paint("#fff6ea").at([0, 0.3, 0], () => mesh.box(1.9, 0.85, 4.2));
  mesh.paint("#9cc3d8").at([0, 1.15, -0.2], () => mesh.box(1.6, 0.65, 2.3));
  mesh.paint("#f2998c").at([0, 1.8, -0.2], () => mesh.box(1.62, 0.12, 2.1));
  return mesh.data;
}

export function createBird(): MeshData {
  const mesh = new MeshBuilder();
  mesh.paint("#ffffff").blob([0.14, 0.13, 0.48], { segments: 8, rings: 5 });
  mesh
    .paint("#f3a24c")
    .at([0, 0.02, 0.5], () =>
      mesh.blob([0.05, 0.04, 0.12], { segments: 6, rings: 4 }),
    );
  [-1, 1].forEach((side) => {
    mesh.paint("#fbfbfd");
    mesh.quad(
      [side * 0.08, 0.04, 0.22],
      [side * 0.08, 0.04, -0.2],
      [side * 0.7, 0.36, -0.14],
      [side * 0.7, 0.36, 0.16],
    );
    mesh.paint("#b9c3cf");
    mesh.quad(
      [side * 0.7, 0.36, 0.16],
      [side * 0.7, 0.36, -0.14],
      [side * 1.35, 0.22, -0.28],
      [side * 1.35, 0.22, -0.16],
    );
  });
  return mesh.data;
}

export function placeWheel(time: number): Mat4 {
  return compose(
    translation(WHEEL[0], WHEEL_RADIUS + 3.4, WHEEL[2]),
    rotationZ(time * 0.06),
  );
}

type Car = {
  isCrossing: boolean;
  line: number;
  way: number;
  speed: number;
  start: number;
};

const CARS: Car[] = (() => {
  const random = createRandom(63);
  const rows = [-3, -2, -1, 0, 1, 2].map((row) =>
    row < 0 ? -FIRST_Z + (row + 1) * BLOCK_Z : FIRST_Z + row * BLOCK_Z,
  );
  const columns = [...BRIDGE_LINES, ...BRIDGE_LINES, -100, 140, -140, 180];
  return Array.from({ length: CAR_COUNT }, (_, index) => {
    const isCrossing = index % 2 === 0;
    return {
      isCrossing,
      line: isCrossing ? pick(columns, random) : pick(rows, random),
      way: random() < 0.5 ? 1 : -1,
      speed: 8 + random() * 6,
      start: random() * CAR_REACH * 2,
    };
  });
})();

export function placeCars(time: number): Mat4[] {
  return CARS.flatMap(({ isCrossing, line, way, speed, start }) => {
    const travel = (start + time * speed) % (CAR_REACH * 2);
    const along = (travel - CAR_REACH) * way;
    if (!isCrossing) {
      return [
        compose(
          translation(along, ROAD_LEVEL, line + way * CAR_LANE),
          rotationY((way * Math.PI) / 2),
        ),
      ];
    }
    const z = along + 60;
    if (isRiver(z) && !BRIDGE_LINES.includes(line)) {
      return [];
    }
    return [
      compose(
        translation(line - way * CAR_LANE, ROAD_LEVEL, z),
        rotationY(way > 0 ? 0 : Math.PI),
      ),
    ];
  });
}

export function placeBirds(time: number): Mat4[] {
  const lead = time * 0.11;
  return Array.from({ length: BIRD_COUNT }, (_, index) => {
    const wing = Math.ceil(index / 2) * (index % 2 === 0 ? 1 : -1);
    const radius = 52 + wing * 2.3;
    const angle = lead - Math.abs(wing) * 0.05;
    const flap = Math.sin(time * 5.5 + index * 0.8) * 0.75 + 0.35;
    return compose(
      translation(
        20 + Math.sin(angle) * radius,
        56 + Math.sin(time * 0.35 + index) * 1.4,
        8 + Math.cos(angle) * radius,
      ),
      rotationY(angle + Math.PI / 2),
      rotationX(-0.06),
      rotationZ(0.16),
      scaling(1.25, 1.25 * flap, 1.25),
    );
  });
}
