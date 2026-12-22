import { clamp, mix, type Vec3 } from "./math";
import { hex, MeshBuilder, shade, type Color, type MeshData } from "./mesh";
import { RABBIT_PARTS, type RabbitPart } from "./rabbit";

export type RabbitLook = {
  fur: string;
  ears: "up" | "folded" | "mixed";
  scarf?: string;
  dress?: string;
  shirt?: string;
  ribbon?: string;
  hat?: string;
  hasBag?: boolean;
  hasGlasses?: boolean;
  isSmiling?: boolean;
};

export type SkinData = MeshData & { bones: number[] };

export const TOMI_LOOK: RabbitLook = {
  fur: "#fbf8f4",
  ears: "mixed",
  scarf: "#5ba3dc",
  hasBag: true,
};

const PINK = hex("#f7b4bd");
const DARK = hex("#24303f");

function blend(a: Color, b: Color, amount: number): Color {
  return a.map((channel, index) =>
    Math.round(channel + (b[index] - channel) * amount),
  ) as Color;
}

function addScarf(mesh: MeshBuilder, color: Color) {
  mesh.paint(color).at([0, 0.73, 0], () => {
    const loop = Array.from({ length: 25 }, (_, step): Vec3 => {
      const angle = (step / 24 + 0.5) * Math.PI * 2;
      return [
        Math.sin(angle) * 0.25,
        Math.sin(angle * 2) * 0.012,
        Math.cos(angle) * 0.24,
      ];
    });
    mesh.tube(loop, 0.085, 10);
  });
  mesh
    .paint(shade(color, 0.9))
    .at(
      [0.14, 0.55, 0.3],
      () => mesh.blob([0.075, 0.17, 0.03], { square: 0.4 }),
      { x: -0.12, z: 0.06 },
    );
  mesh
    .paint(color)
    .at([0.12, 0.7, 0.29], () => mesh.blob([0.085, 0.075, 0.05]));
}

function addBag(mesh: MeshBuilder) {
  mesh.paint("#efbd58").at([0, 0.5, -0.35], () =>
    mesh.blob([0.215, 0.215, 0.125], {
      square: 0.55,
      segments: 20,
      rings: 14,
    }),
  );
  mesh
    .paint("#f6ca6c")
    .at([0, 0.6, -0.38], () =>
      mesh.blob([0.22, 0.125, 0.125], { square: 0.6, segments: 20, rings: 12 }),
    );
  mesh
    .paint("#e2ab45")
    .at([0, 0.4, -0.47], () => mesh.blob([0.14, 0.085, 0.05], { square: 0.5 }));
  mesh
    .paint("#f6ca6c")
    .at([0, 0.45, -0.485], () =>
      mesh.blob([0.145, 0.03, 0.05], { square: 0.5 }),
    );
  mesh.paint("#d99f3a").tube(
    [
      [-0.06, 0.7, -0.34],
      [-0.05, 0.78, -0.34],
      [0.05, 0.78, -0.34],
      [0.06, 0.7, -0.34],
    ],
    0.022,
    6,
  );
  mesh.paint("#e2ab45");
  [-1, 1].forEach((side) =>
    mesh.tube(
      [
        [side * 0.17, 0.66, -0.26],
        [side * 0.23, 0.71, -0.02],
        [side * 0.235, 0.62, 0.18],
        [side * 0.265, 0.46, 0.15],
        [side * 0.3, 0.34, 0],
        [side * 0.2, 0.34, -0.28],
      ],
      0.03,
      6,
    ),
  );
}

function addDress(mesh: MeshBuilder, color: Color) {
  mesh.paint(color).lathe(
    [
      [0.44, 0.2],
      [0.41, 0.3],
      [0.35, 0.46],
      [0.3, 0.6],
      [0.2, 0.74],
    ],
    20,
  );
  mesh.paint(shade(color, 1.16)).lathe(
    [
      [0.455, 0.17],
      [0.462, 0.21],
      [0.43, 0.25],
    ],
    20,
  );
  mesh.paint("#fffaf2");
  [-1, 1].forEach((side) =>
    mesh.at([side * 0.09, 0.7, 0.22], () => mesh.blob([0.1, 0.045, 0.05]), {
      z: side * -0.3,
    }),
  );
}

function addShirt(mesh: MeshBuilder, color: Color) {
  mesh.paint(color).lathe(
    [
      [0.325, 0.36],
      [0.335, 0.43],
      [0.325, 0.53],
      [0.28, 0.64],
      [0.2, 0.73],
    ],
    20,
  );
  mesh.paint("#fffaf2");
  [0.6, 0.5, 0.41].forEach((y, index) =>
    mesh.at([0, y, 0.3 + index * 0.022], () =>
      mesh.blob([0.022, 0.022, 0.012], { segments: 8, rings: 5 }),
    ),
  );
}

function createBody(look: RabbitLook, detail: number): MeshData {
  const mesh = new MeshBuilder(detail);
  const fur = hex(look.fur);
  mesh.paint(fur).at([0, 0.43, 0], () =>
    mesh.blob([0.31, 0.32, 0.28], {
      segments: 24,
      rings: 16,
      furAt: (_x, y) => 0.5 * clamp((0.75 - y) * 4, 0, 1),
    }),
  );
  mesh
    .paint(fur)
    .furry(1)
    .at([0, 0.22, -0.28], () => mesh.blob([0.09, 0.09, 0.09]));
  if (look.dress) {
    addDress(mesh, hex(look.dress));
  }
  if (look.shirt) {
    addShirt(mesh, hex(look.shirt));
  }
  if (look.scarf) {
    addScarf(mesh, hex(look.scarf));
  }
  if (look.hasBag) {
    addBag(mesh);
  }
  return mesh.data;
}

function addEye(mesh: MeshBuilder, side: number) {
  mesh
    .paint(DARK)
    .at([side * 0.2, 0.3, 0.342], () => mesh.blob([0.054, 0.07, 0.034]), {
      y: side * 0.46,
    });
  mesh
    .paint("#ffffff", 0.35)
    .at([side * 0.195 + 0.014, 0.332, 0.376], () =>
      mesh.blob([0.016, 0.02, 0.01]),
    );
}

function addSmilingEye(mesh: MeshBuilder, side: number) {
  const arc = Array.from({ length: 9 }, (_, step): Vec3 => {
    const angle = (step / 8) * Math.PI;
    const x = side * 0.2 - Math.cos(angle) * 0.062;
    return [
      x,
      0.285 + Math.sin(angle) * 0.048,
      0.392 - Math.abs(x) ** 2 * 0.62,
    ];
  });
  mesh.paint(DARK).tube(arc, 0.0155, 6);
}

function addGlasses(mesh: MeshBuilder) {
  mesh.paint("#6d5548");
  [-1, 1].forEach((side) => {
    const rim = Array.from({ length: 17 }, (_, step): Vec3 => {
      const angle = (step / 16) * Math.PI * 2;
      const x = side * 0.185 + Math.cos(angle) * 0.098;
      return [x, 0.295 + Math.sin(angle) * 0.098, 0.43 - x ** 2 * 0.6];
    });
    mesh.tube(rim, 0.012, 6);
  });
  mesh.tube(
    [
      [-0.088, 0.305, 0.425],
      [0, 0.325, 0.435],
      [0.088, 0.305, 0.425],
    ],
    0.011,
    6,
  );
}

function addRibbon(mesh: MeshBuilder, color: Color) {
  mesh.at(
    [0.2, 0.62, 0.13],
    () => {
      mesh.paint(color);
      [-1, 1].forEach((side) =>
        mesh.at(
          [side * 0.105, 0.015, 0],
          () => mesh.blob([0.1, 0.075, 0.045]),
          {
            z: side * 0.35,
          },
        ),
      );
      mesh
        .paint(shade(color, 0.88))
        .at([0, 0, 0.015], () => mesh.blob([0.042, 0.048, 0.05]));
    },
    { x: -0.35, z: -0.35 },
  );
}

function addHat(mesh: MeshBuilder, color: Color) {
  mesh.at(
    [0, 0.58, 0.02],
    () => {
      mesh.paint("#f1d9a0").lathe(
        [
          [0.47, -0.015],
          [0.48, 0.005],
          [0.28, 0.05],
          [0.27, 0.14],
          [0.2, 0.21],
          [0.02, 0.235],
        ],
        22,
      );
      mesh.paint("#e3c78a").lathe(
        [
          [0.02, 0.02],
          [0.47, -0.015],
        ],
        22,
      );
      mesh.paint(color).lathe(
        [
          [0.287, 0.05],
          [0.283, 0.105],
        ],
        22,
      );
    },
    { x: -0.1 },
  );
}

function getFaceFur(x: number, y: number, z: number): number {
  if (z < 0) {
    return 1;
  }
  const toEye = Math.hypot((Math.abs(x) - 0.46) * 1.1, y + 0.02);
  const toMouth = Math.hypot(x * 0.9, y + 0.3);
  const bare = Math.min(toEye - 0.17, toMouth - 0.3);
  return mix(1, clamp(bare * 2.6, 0.06, 0.8), clamp(z * 2.5, 0, 1));
}

function createHead(look: RabbitLook, detail: number): MeshData {
  const mesh = new MeshBuilder(detail);
  const fur = hex(look.fur);
  const cheekAt = (x: number, y: number, z: number): Color => {
    const distance = Math.hypot(Math.abs(x) - 0.62, y + 0.28, z - 0.73);
    return blend(
      fur,
      hex("#f9a9b2"),
      Math.min(Math.max(1.25 - distance * 4.6, 0), 1) * 0.85,
    );
  };
  mesh.paint(fur).at([0, 0.31, 0], () =>
    mesh.blob([0.435, 0.345, 0.385], {
      segments: 44,
      rings: 30,
      square: 0.93,
      colorAt: cheekAt,
      furAt: getFaceFur,
    }),
  );
  mesh
    .furry(0.12)
    .at([0, 0.215, 0.335], () =>
      mesh.blob([0.11, 0.07, 0.065], { segments: 18, rings: 12 }),
    );
  [-1, 1].forEach((side) => {
    if (look.isSmiling) {
      addSmilingEye(mesh, side);
    } else {
      addEye(mesh, side);
    }
    const smile = Array.from({ length: 9 }, (_, step): Vec3 => {
      const angle = (step / 8) * Math.PI;
      return [
        side * (0.036 - Math.cos(angle) * 0.036),
        0.186 - Math.sin(angle) * 0.026,
        0.4 - (step / 8) * 0.014,
      ];
    });
    mesh.paint("#7a5358").tube(smile, 0.0085, 6);
  });
  mesh
    .paint("#f58f9d")
    .at([0, 0.232, 0.4], () => mesh.blob([0.038, 0.026, 0.022]));
  mesh.paint("#7a5358").tube(
    [
      [0, 0.212, 0.405],
      [0, 0.186, 0.402],
    ],
    0.0075,
    6,
  );
  if (look.hasGlasses) {
    addGlasses(mesh);
  }
  if (look.ribbon) {
    addRibbon(mesh, hex(look.ribbon));
  }
  if (look.hat) {
    addHat(mesh, hex(look.hat));
  }
  return mesh.data;
}

type EarShape = "up" | "folded";

const EARS: Record<
  EarShape,
  {
    length: number;
    width: number;
    twist: number;
    bendAt: (t: number) => number;
  }
> = {
  up: {
    length: 0.62,
    width: 0.132,
    twist: 0.2,
    bendAt: (t) => 0.1 - t * 0.34,
  },
  folded: {
    length: 0.66,
    width: 0.142,
    twist: 0.72,
    bendAt: (t) => {
      const fold = clamp((t - 0.36) / 0.3, 0, 1);
      return 0.02 + fold * fold * (3 - 2 * fold) * 2.62;
    },
  },
};

function getEarWidth(t: number): number {
  return t < 0.55
    ? mix(0.6, 1, Math.sin((t / 0.55) * (Math.PI / 2)))
    : Math.sqrt(Math.max(1 - ((t - 0.55) / 0.45) ** 2.3, 0.0016));
}

function createEar(shape: EarShape, fur: Color, detail: number): MeshData {
  const mesh = new MeshBuilder();
  const rowCount = Math.round(mix(12, 30, detail));
  const columnCount = Math.round(mix(12, 28, detail));
  const { length, width, twist, bendAt } = EARS[shape];
  const point = { front: 0, up: -0.05 };
  const getAngle = (column: number) =>
    -Math.PI / 2 - (column / columnCount) * Math.PI * 2;
  const rows = Array.from({ length: rowCount + 1 }, (_, row) => {
    const t = row / rowCount;
    const bend = bendAt(t);
    point.front += (Math.sin(bend) * length) / rowCount;
    point.up += (Math.cos(bend) * length) / rowCount;
    const half = width * getEarWidth(t);
    const depth = 0.052 * Math.sqrt(getEarWidth(t));
    return Array.from({ length: columnCount + 1 }, (_unused, column): Vec3 => {
      const side = Math.cos(getAngle(column));
      const front = Math.sin(getAngle(column));
      const thickness =
        front > 0
          ? depth * front * (1.5 * Math.abs(side) - 0.2)
          : depth * front;
      return [
        side * half,
        point.up - Math.sin(bend) * thickness,
        point.front + Math.cos(bend) * thickness,
      ];
    });
  });
  const isInside = (row: number, column: number) => {
    const t = row / rowCount;
    const front = Math.sin(getAngle(column));
    const side = Math.abs(Math.cos(getAngle(column)));
    return (
      clamp(front * 6, 0, 1) *
      clamp((0.74 - side) * 5, 0, 1) *
      clamp((t - 0.03) * 9, 0, 1) *
      clamp((0.93 - t) * 9, 0, 1)
    );
  };
  mesh.paint(fur).at(
    [0, 0, 0],
    () =>
      mesh.surface(
        rows,
        (row, column) => blend(fur, PINK, isInside(row, column)),
        (row, column) => 0.5 * (1 - isInside(row, column) * 0.85),
      ),
    { y: twist },
  );
  return mesh.data;
}

function createArm(sleeve: Color, fur: Color, detail: number): MeshData {
  const mesh = new MeshBuilder(detail);
  mesh.paint(fur).at([0, -0.15, 0], () =>
    mesh.blob([0.088, 0.2, 0.092], {
      segments: 16,
      rings: 12,
      colorAt: (_x, y) => (y > -0.35 ? sleeve : fur),
      furAt: (_x, y) => (y > -0.35 && sleeve !== fur ? 0 : 0.5),
    }),
  );
  return mesh.data;
}

function createLeg(fur: Color, detail: number): MeshData {
  const mesh = new MeshBuilder(detail);
  mesh
    .paint(fur)
    .furry(0.45)
    .at([0, -0.07, 0], () =>
      mesh.blob([0.115, 0.17, 0.12], { segments: 16, rings: 10 }),
    );
  mesh.at([0, -0.175, 0.055], () =>
    mesh.blob([0.115, 0.07, 0.165], { segments: 16, rings: 10 }),
  );
  return mesh.data;
}

function flip(data: MeshData): MeshData {
  const negate = (value: number, index: number) =>
    index % 3 === 0 ? -value : value;
  return {
    ...data,
    positions: data.positions.map(negate),
    normals: data.normals.map(negate),
  };
}

export function createRabbitSkin(look: RabbitLook, detail = 1): SkinData {
  const fur = hex(look.fur);
  const sleeve = look.shirt ?? look.dress;
  const arm = createArm(sleeve ? hex(sleeve) : fur, fur, detail);
  const leg = createLeg(fur, detail);
  const foldedEar = createEar("folded", fur, detail);
  const upEar = createEar("up", fur, detail);
  const parts: Record<RabbitPart, MeshData> = {
    body: createBody(look, detail),
    head: createHead(look, detail),
    rightEar: flip(look.ears === "folded" ? foldedEar : upEar),
    leftEar: look.ears === "up" ? upEar : foldedEar,
    leftArm: arm,
    rightArm: arm,
    leftLeg: leg,
    rightLeg: leg,
  };
  const skin: SkinData = {
    positions: [],
    normals: [],
    colors: [],
    furs: [],
    indices: [],
    bones: [],
  };
  RABBIT_PARTS.forEach((part, bone) => {
    const { positions, normals, colors, furs, indices } = parts[part];
    const first = skin.bones.length;
    positions.forEach((value) => skin.positions.push(value));
    normals.forEach((value) => skin.normals.push(value));
    colors.forEach((value) => skin.colors.push(value));
    furs.forEach((value) => skin.furs.push(value));
    indices.forEach((index) => skin.indices.push(index + first));
    for (let index = 0; index < positions.length / 3; index += 1) {
      skin.bones.push(bone);
    }
  });
  return skin;
}
