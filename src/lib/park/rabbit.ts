import {
  compose,
  rotationX,
  rotationY,
  rotationZ,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import { hex, MeshBuilder, type Color, type MeshData } from "./mesh";

export type RabbitPart =
  | "body"
  | "head"
  | "upEar"
  | "foldedEar"
  | "leftArm"
  | "rightArm"
  | "leftLeg"
  | "rightLeg";

export type RabbitMotion = {
  position: Vec3;
  turn: number;
  stride: number;
  speed: number;
  sitting: number;
  time: number;
};

const FUR = hex("#fbf8f4");
const PINK = hex("#f7b4bd");
const SCARF = hex("#5ba3dc");
const BAG = hex("#efbd58");
const DARK = hex("#24303f");

function blend(a: Color, b: Color, amount: number): Color {
  return a.map((channel, index) =>
    Math.round(channel + (b[index] - channel) * amount),
  ) as Color;
}

function createBody(): MeshData {
  const mesh = new MeshBuilder();
  mesh
    .paint(FUR)
    .at([0, 0.43, 0], () =>
      mesh.blob([0.31, 0.32, 0.28], { segments: 24, rings: 16 }),
    );
  mesh.at([0, 0.22, -0.28], () => mesh.blob([0.09, 0.09, 0.09]));
  mesh.paint(SCARF).at([0, 0.73, 0], () => {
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
    .paint("#4f95cf")
    .at(
      [0.14, 0.55, 0.3],
      () => mesh.blob([0.075, 0.17, 0.03], { square: 0.4 }),
      { x: -0.12, z: 0.06 },
    );
  mesh
    .paint(SCARF)
    .at([0.12, 0.7, 0.29], () => mesh.blob([0.085, 0.075, 0.05]));
  mesh.paint(BAG).at([0, 0.5, -0.35], () =>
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
  return mesh.data;
}

function createHead(): MeshData {
  const mesh = new MeshBuilder();
  const cheekAt = (x: number, y: number, z: number): Color => {
    const distance = Math.hypot(Math.abs(x) - 0.62, y + 0.28, z - 0.73);
    return blend(
      FUR,
      hex("#f9a9b2"),
      Math.min(Math.max(1.25 - distance * 4.6, 0), 1) * 0.85,
    );
  };
  mesh.paint(FUR).at([0, 0.31, 0], () =>
    mesh.blob([0.435, 0.345, 0.385], {
      segments: 44,
      rings: 30,
      square: 0.93,
      colorAt: cheekAt,
    }),
  );
  mesh.at([0, 0.215, 0.335], () =>
    mesh.blob([0.11, 0.07, 0.065], { segments: 18, rings: 12 }),
  );
  [-1, 1].forEach((side) => {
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
  return mesh.data;
}

function createUpEar(): MeshData {
  const mesh = new MeshBuilder();
  mesh
    .paint(FUR)
    .at([0, 0.25, 0], () =>
      mesh.blob([0.135, 0.31, 0.075], { segments: 18, rings: 14 }),
    );
  mesh
    .paint(PINK)
    .at([0, 0.25, 0.045], () =>
      mesh.blob([0.078, 0.225, 0.042], { segments: 14, rings: 12 }),
    );
  return mesh.data;
}

function createFoldedEar(): MeshData {
  const mesh = new MeshBuilder();
  mesh
    .paint(FUR)
    .at([0, 0.15, 0], () =>
      mesh.blob([0.125, 0.21, 0.075], { segments: 18, rings: 12 }),
    );
  mesh
    .paint(PINK)
    .at([0, 0.13, 0.045], () =>
      mesh.blob([0.072, 0.15, 0.042], { segments: 14, rings: 10 }),
    );
  mesh
    .paint(FUR)
    .at(
      [0.13, 0.29, 0.03],
      () => mesh.blob([0.2, 0.105, 0.1], { segments: 18, rings: 12 }),
      { z: -0.5 },
    );
  return mesh.data;
}

function createArm(): MeshData {
  const mesh = new MeshBuilder();
  mesh
    .paint(FUR)
    .at([0, -0.15, 0], () =>
      mesh.blob([0.088, 0.2, 0.092], { segments: 16, rings: 12 }),
    );
  return mesh.data;
}

function createLeg(): MeshData {
  const mesh = new MeshBuilder();
  mesh
    .paint(FUR)
    .at([0, -0.07, 0], () =>
      mesh.blob([0.115, 0.17, 0.12], { segments: 16, rings: 10 }),
    );
  mesh.at([0, -0.175, 0.055], () =>
    mesh.blob([0.115, 0.07, 0.165], { segments: 16, rings: 10 }),
  );
  return mesh.data;
}

export function createRabbit(): Record<RabbitPart, MeshData> {
  const arm = createArm();
  const leg = createLeg();
  return {
    body: createBody(),
    head: createHead(),
    upEar: createUpEar(),
    foldedEar: createFoldedEar(),
    leftArm: arm,
    rightArm: arm,
    leftLeg: leg,
    rightLeg: leg,
  };
}

export function poseRabbit({
  position,
  turn,
  stride,
  speed,
  sitting,
  time,
}: RabbitMotion): Record<RabbitPart, Mat4> {
  const swing = Math.sin(stride) * speed;
  const bounce = Math.abs(Math.cos(stride)) * speed * 0.06;
  const breath = Math.sin(time * 1.8) * 0.008 * (1 - speed);
  const root = compose(
    translation(
      position[0],
      position[1] + bounce + sitting * 0.27,
      position[2],
    ),
    rotationY(turn),
    rotationZ(Math.sin(stride) * 0.035 * speed),
    rotationX(0.05 * speed),
  );
  const body = compose(root, translation(0, breath, 0));
  const nod =
    Math.sin(stride * 2) * 0.03 * speed + Math.sin(time * 0.9) * 0.025;
  const head = compose(
    body,
    translation(0, 0.76, 0),
    rotationX(nod - sitting * 0.06),
    rotationZ(Math.sin(time * 0.6) * 0.03),
  );
  const flop =
    Math.sin(stride * 2 - 0.9) * 0.14 * speed + Math.sin(time * 1.3) * 0.03;
  const arm = (side: number) =>
    compose(
      body,
      translation(side * 0.25, 0.66, 0.02),
      rotationX(-swing * side * 0.75 - sitting * 0.7),
      rotationZ(side * (0.62 - sitting * 0.3 + breath)),
    );
  const leg = (side: number) =>
    compose(
      root,
      translation(side * 0.155, 0.245, sitting * 0.1),
      rotationX(swing * side * 0.85 - sitting * 1.35),
    );
  return {
    body,
    head,
    upEar: compose(
      head,
      translation(-0.19, 0.6, -0.02),
      rotationZ(0.2),
      rotationX(flop * 0.8 - 0.05),
    ),
    foldedEar: compose(
      head,
      translation(0.19, 0.6, -0.02),
      rotationZ(-0.24 - flop * 0.3),
      rotationX(flop),
    ),
    leftArm: arm(1),
    rightArm: arm(-1),
    leftLeg: leg(1),
    rightLeg: leg(-1),
  };
}
