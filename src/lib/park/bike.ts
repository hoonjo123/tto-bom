import type { Ground } from "./layout";
import {
  clamp,
  compose,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import { hex, shade, type MeshBuilder } from "./mesh";
import type { RabbitMotion } from "./rabbit";
import type { PropName } from "./scenery";

const WHEEL = { radius: 0.29, front: 0.5, back: -0.46 };
const CRANK = { y: 0.31, z: 0.02, length: 0.1 };
const FRONT_AXIS: Vec3 = [0, 0.62, 0.4];
const SEAT_HEIGHT = 0.36;
const GEAR = 0.45;
const APPEAR_SECONDS = 0.45;

const PAINT = {
  frame: "#e2725b",
  metal: "#c9ced6",
  tire: "#3a3a40",
  leather: "#8a5a3c",
  basket: "#c79a62",
};

function drawRing(
  mesh: MeshBuilder,
  radius: number,
  thickness: number,
  parts = 26,
) {
  const points = Array.from({ length: parts + 1 }, (_, step): Vec3 => {
    const angle = (step / parts) * Math.PI * 2;
    return [0, Math.sin(angle) * radius, Math.cos(angle) * radius];
  });
  mesh.tube(points, thickness, 7);
}

export function drawBikeWheel(mesh: MeshBuilder) {
  mesh.paint(PAINT.tire);
  drawRing(mesh, WHEEL.radius - 0.024, 0.026);
  mesh.paint(PAINT.metal);
  drawRing(mesh, WHEEL.radius - 0.055, 0.011);
  for (let spoke = 0; spoke < 12; spoke += 1) {
    const angle = (spoke / 12) * Math.PI * 2;
    const reach = WHEEL.radius - 0.05;
    mesh.tube(
      [
        [spoke % 2 === 0 ? 0.02 : -0.02, 0, 0],
        [0, Math.sin(angle) * reach, Math.cos(angle) * reach],
      ],
      0.004,
      4,
    );
  }
  mesh.tube(
    [
      [-0.05, 0, 0],
      [0.05, 0, 0],
    ],
    0.022,
    8,
  );
}

export function drawBikeFrame(mesh: MeshBuilder) {
  const seat: Vec3 = [0, 0.52, -0.16];
  const crank: Vec3 = [0, CRANK.y, CRANK.z];
  const back: Vec3 = [0, WHEEL.radius, WHEEL.back];
  mesh.paint(PAINT.frame);
  mesh.tube([crank, seat], 0.024, 9);
  mesh.tube([crank, [0, 0.4, 0.2], [0, 0.58, 0.385]], 0.027, 9);
  mesh.tube([seat, [0, 0.5, 0.1], [0, 0.63, 0.38]], 0.021, 9);
  [-0.055, 0.055].forEach((x) => {
    mesh.tube([crank, [x, WHEEL.radius, WHEEL.back]], 0.013, 6);
    mesh.tube([seat, [x, WHEEL.radius, WHEEL.back]], 0.012, 6);
  });
  const guard = Array.from({ length: 10 }, (_, step): Vec3 => {
    const angle = 0.5 + (step / 9) * 2.5;
    const reach = WHEEL.radius + 0.035;
    return [
      0,
      back[1] + Math.sin(angle) * reach,
      back[2] + Math.cos(angle) * reach,
    ];
  });
  mesh.paint(shade(hex(PAINT.frame), 0.86)).tube(guard, 0.018, 6);
  mesh.paint(PAINT.metal).tube([seat, [0, 0.6, -0.175]], 0.014, 7);
  mesh
    .paint(PAINT.leather)
    .at([0, 0.61, -0.18], () => mesh.blob([0.1, 0.035, 0.15]));
}

export function drawBikeFront(mesh: MeshBuilder) {
  const wheelY = WHEEL.radius - FRONT_AXIS[1];
  const wheelZ = WHEEL.front - FRONT_AXIS[2];
  mesh.paint(PAINT.frame);
  mesh.tube(
    [
      [0, -0.06, 0.015],
      [0, 0.16, -0.045],
    ],
    0.026,
    9,
  );
  [-0.05, 0.05].forEach((x) =>
    mesh.tube(
      [
        [0, -0.05, 0.012],
        [x, -0.08, 0.025],
        [x, wheelY, wheelZ],
      ],
      0.013,
      6,
    ),
  );
  mesh.paint(PAINT.metal).tube(
    [
      [-0.3, 0.27, -0.16],
      [-0.23, 0.28, -0.07],
      [-0.08, 0.2, -0.045],
      [0.08, 0.2, -0.045],
      [0.23, 0.28, -0.07],
      [0.3, 0.27, -0.16],
    ],
    0.013,
    8,
  );
  mesh.paint(PAINT.leather);
  [-1, 1].forEach((side) =>
    mesh.tube(
      [
        [side * 0.255, 0.278, -0.1],
        [side * 0.31, 0.268, -0.18],
      ],
      0.022,
      8,
    ),
  );
  mesh
    .paint("#f2c14e")
    .at([0.13, 0.25, -0.045], () => mesh.blob([0.035, 0.028, 0.035]));
  mesh.paint(PAINT.basket);
  [0.05, 0.11, 0.17, 0.23].forEach((y, row) => {
    const width = 0.13 + row * 0.012;
    const depth = 0.09 + row * 0.01;
    mesh.tube(
      [
        [-width, y, 0.13 - depth],
        [width, y, 0.13 - depth],
        [width, y, 0.13 + depth],
        [-width, y, 0.13 + depth],
        [-width, y, 0.13 - depth],
      ],
      0.011,
      5,
    );
  });
  for (let bar = 0; bar < 14; bar += 1) {
    const angle = (bar / 14) * Math.PI * 2;
    const x = clamp(Math.sin(angle) * 1.5, -1, 1);
    const z = clamp(Math.cos(angle) * 1.5, -1, 1);
    mesh.tube(
      [
        [x * 0.13, 0.05, 0.13 + z * 0.09],
        [x * 0.166, 0.235, 0.13 + z * 0.12],
      ],
      0.007,
      4,
    );
  }
  mesh.at([0, 0.045, 0.13], () => mesh.box(0.25, 0.012, 0.17));
  [
    { at: [-0.06, 0.24, 0.12], color: "#f4a3b8" },
    { at: [0.05, 0.26, 0.16], color: "#fff3e0" },
    { at: [0.01, 0.25, 0.08], color: "#f7cf6a" },
  ].forEach(({ at, color }) => {
    mesh.paint(color).at(at as Vec3, () => mesh.blob([0.05, 0.042, 0.05]));
  });
}

export function drawBikeCrank(mesh: MeshBuilder) {
  mesh.paint(PAINT.metal);
  drawRing(mesh, 0.06, 0.009, 16);
  [-1, 1].forEach((side) => {
    mesh.tube(
      [
        [side * 0.03, 0, 0],
        [side * 0.07, side * CRANK.length, 0],
      ],
      0.011,
      6,
    );
    mesh
      .paint(PAINT.tire)
      .at([side * 0.12, side * CRANK.length - 0.01, 0], () =>
        mesh.box(0.1, 0.02, 0.07),
      );
    mesh.paint(PAINT.metal);
  });
}

export type Ride = Ground & {
  turn: number;
  height: number;
  lean: number;
  steer: number;
  distance: number;
};

export function createBike() {
  let shown = 0;

  return {
    update(isRiding: boolean, delta: number) {
      shown = clamp(shown + (isRiding ? delta : -delta) / APPEAR_SECONDS, 0, 1);
    },
    getShown: () => shown,
    getProps(ride: Ride): { name: PropName; model: Mat4 }[] {
      if (shown === 0) {
        return [];
      }
      const pop = shown * (1 + Math.sin(shown * Math.PI) * 0.28);
      const root = compose(
        translation(ride.x, ride.height, ride.z),
        rotationY(ride.turn),
        rotationZ(ride.lean),
        scaling(pop, pop, pop),
      );
      const spin = rotationX(ride.distance / WHEEL.radius);
      const front = compose(
        root,
        translation(...FRONT_AXIS),
        rotationY(ride.steer),
      );
      return [
        { name: "bikeFrame", model: root },
        { name: "bikeFront", model: front },
        {
          name: "bikeWheel",
          model: compose(
            front,
            translation(
              0,
              WHEEL.radius - FRONT_AXIS[1],
              WHEEL.front - FRONT_AXIS[2],
            ),
            spin,
          ),
        },
        {
          name: "bikeWheel",
          model: compose(root, translation(0, WHEEL.radius, WHEEL.back), spin),
        },
        {
          name: "bikeCrank",
          model: compose(
            root,
            translation(0, CRANK.y, CRANK.z),
            rotationX((ride.distance / WHEEL.radius) * GEAR),
          ),
        },
      ];
    },
    getMotion(ride: Ride): Partial<RabbitMotion> {
      const seat = SEAT_HEIGHT * shown;
      const side = -Math.sin(ride.lean) * seat;
      return {
        position: [
          ride.x + Math.cos(ride.turn) * side - Math.sin(ride.turn) * 0.13,
          ride.height + Math.cos(ride.lean) * seat,
          ride.z - Math.sin(ride.turn) * side - Math.cos(ride.turn) * 0.13,
        ],
        lean: ride.lean,
        speed: 0,
        tilt: 0.16 * shown,
        pedal: (ride.distance / WHEEL.radius) * GEAR,
        pedaling: shown,
        left: { front: 0.66 * shown },
        right: { front: 0.66 * shown },
        nod: -0.12 * shown,
      };
    },
  };
}
