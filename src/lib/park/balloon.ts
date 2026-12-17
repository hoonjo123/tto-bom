import { BALLOON, toGround, type Ground } from "./layout";
import {
  clamp,
  compose,
  mix,
  mixAngle,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import { hex, MeshBuilder, shade, type MeshData } from "./mesh";

const TOP = 72;
const FLOOR = 0.62;
const RISE_SPEED = 4.6;
const SINK_SPEED = 6.2;
const BOARD_SECONDS = 0.8;
const BOARD_REACH = 6.4;
const DECK = { inner: 0.95, outer: 1.82, rail: 2.2 };
const WALK_SPEED = 1.5;
const STROLL_TURN = 0.13;
const EXIT_ANGLE = -2.35;
const ENVELOPE = { radius: 5.4, y: 9.6 };

export const BALLOON_AT = toGround(BALLOON);

export type BalloonPhase = "moored" | "rising" | "hovering" | "sinking";

export type BalloonInput = {
  x: number;
  z: number;
  isAuto: boolean;
};

export function createBalloonRide() {
  const state = {
    phase: "moored" as BalloonPhase,
    height: 0,
    speed: 0,
    boarding: 0,
    isAboard: false,
    x: -1.2,
    z: -1.2,
    turn: 0,
    stride: 0,
    pace: 0,
  };

  const lift = (delta: number) => {
    const { phase, height } = state;
    if (phase === "rising") {
      const goal = Math.min(RISE_SPEED, 0.5 + (TOP - height) * 0.35);
      state.speed = mix(state.speed, goal, 1 - Math.exp(-delta * 0.9));
    } else if (phase === "sinking") {
      const goal = -Math.min(SINK_SPEED, 0.35 + height * 0.4);
      state.speed = mix(state.speed, goal, 1 - Math.exp(-delta * 0.9));
    } else {
      state.speed = 0;
    }
    state.height = clamp(height + state.speed * delta, 0, TOP);
    if (phase === "rising" && state.height >= TOP - 0.05) {
      state.phase = "hovering";
    } else if (phase === "sinking" && state.height <= 0.01) {
      state.height = 0;
      state.phase = "moored";
    }
  };

  const walk = ({ x, z, isAuto }: BalloonInput, delta: number) => {
    const amount = Math.min(Math.hypot(x, z), 1);
    const here = Math.atan2(state.x, state.z);
    let next: Ground | null = null;
    if (amount > 0.12) {
      next = {
        x: state.x + x * WALK_SPEED * delta,
        z: state.z + z * WALK_SPEED * delta,
      };
    } else if (isAuto) {
      const angle = here + STROLL_TURN * delta;
      next = {
        x: Math.sin(angle) * DECK.outer,
        z: Math.cos(angle) * DECK.outer,
      };
    }
    state.pace = mix(
      state.pace,
      amount > 0.12 ? amount * 0.6 : next ? 0.2 : 0,
      1 - Math.exp(-delta * 6),
    );
    if (!next) {
      return;
    }
    const reach = Math.hypot(next.x, next.z) || 1;
    const scale = clamp(reach, DECK.inner, DECK.outer) / reach;
    const before = { x: state.x, z: state.z };
    state.x = next.x * scale;
    state.z = next.z * scale;
    const moved = Math.hypot(state.x - before.x, state.z - before.z);
    state.stride += moved / 0.24;
    const goal = isAuto || moved < delta * 0.4 ? here : Math.atan2(x, z);
    state.turn = mixAngle(state.turn, goal, 1 - Math.exp(-delta * 5));
  };

  return {
    state,
    isNear({ x, z }: Ground): boolean {
      return (
        state.phase === "moored" &&
        Math.hypot(x - BALLOON_AT.x, z - BALLOON_AT.z) < BOARD_REACH
      );
    },
    board(from: Ground) {
      const angle = Math.atan2(from.x - BALLOON_AT.x, from.z - BALLOON_AT.z);
      state.x = Math.sin(angle) * DECK.outer;
      state.z = Math.cos(angle) * DECK.outer;
      state.turn = angle;
      state.isAboard = true;
      state.phase = "rising";
      state.speed = 0;
    },
    descend() {
      if (state.phase !== "moored") {
        state.phase = "sinking";
      }
    },
    leave(): { spot: Ground; turn: number } {
      state.isAboard = false;
      return {
        spot: {
          x: BALLOON_AT.x + Math.sin(EXIT_ANGLE) * 3.9,
          z: BALLOON_AT.z + Math.cos(EXIT_ANGLE) * 3.9,
        },
        turn: EXIT_ANGLE,
      };
    },
    update(input: BalloonInput, delta: number) {
      state.boarding = clamp(
        state.boarding + (state.isAboard ? delta : -delta) / BOARD_SECONDS,
        0,
        1,
      );
      if (state.isAboard && state.boarding < 1) {
        return;
      }
      lift(delta);
      if (state.isAboard) {
        walk(input, delta);
      }
    },
  };
}

export type BalloonRide = ReturnType<typeof createBalloonRide>;

export function getBalloonBase(height: number, time: number): Vec3 {
  const sway = Math.min(height, 40) * 0.028;
  return [
    BALLOON_AT.x + Math.sin(time * 0.31) * sway,
    height,
    BALLOON_AT.z + Math.cos(time * 0.24) * sway,
  ];
}

export function getDeckSpot([x, y, z]: Vec3, spot: Ground): Vec3 {
  return [x + spot.x, y + FLOOR, z + spot.z];
}

export function placeBalloon(base: Vec3, time: number): Mat4 {
  return compose(
    translation(base[0], base[1], base[2]),
    rotationY(-2.4 + Math.sin(time * 0.13) * 0.05),
    rotationX(Math.sin(time * 0.5) * 0.006),
  );
}

export function placeRope(base: Vec3): Mat4 {
  const top = base[1] + FLOOR;
  return compose(
    translation(BALLOON_AT.x, 0.1, BALLOON_AT.z),
    rotationZ(-(base[0] - BALLOON_AT.x) / top),
    rotationX((base[2] - BALLOON_AT.z) / top),
    scaling(1, top - 0.1, 1),
  );
}

export function createRope(): MeshData {
  const mesh = new MeshBuilder();
  mesh.paint("#6d6873").lathe(
    [
      [0.05, 0],
      [0.05, 1],
    ],
    6,
  );
  return mesh.data;
}

export function createBalloonPad(mesh: MeshBuilder) {
  mesh.paint("#e4d8c8").cylinder(3.3, 3.2, 0.14, 40);
  mesh.paint("#f6b9c4").disc(2.9, 0.15, 40);
  mesh.paint("#fff6ea").disc(2.65, 0.16, 40);
  mesh
    .paint("#4c4752")
    .at([0, 0.14, 0], () => mesh.cylinder(0.5, 0.42, 0.3, 14));
  [1.04, 1.46].forEach((turn) => {
    const angle = turn * Math.PI;
    mesh.at([Math.sin(angle) * 4.1, 0, Math.cos(angle) * 4.1], () => {
      mesh.paint("#8f5f3c").cylinder(0.08, 0.07, 1.2, 8);
      mesh
        .paint("#fff0c2", 1)
        .at([0, 1.2, 0], () => mesh.blob([0.2, 0.2, 0.2]));
    });
  });
}

function addFace(mesh: MeshBuilder) {
  const { radius } = ENVELOPE;
  const on = (angle: number, rise: number, out = 0.02): Vec3 => [
    Math.sin(angle) * Math.cos(rise) * (radius + out),
    Math.sin(rise) * (radius + out),
    Math.cos(angle) * Math.cos(rise) * (radius + out),
  ];
  [-1, 1].forEach((side) => {
    const eye = Array.from({ length: 11 }, (_, step) => {
      const t = (step / 10) * Math.PI;
      return on(side * 0.4 - Math.cos(t) * 0.12, 0.1 + Math.sin(t) * 0.085);
    });
    mesh.paint("#5a4650").tube(eye, 0.11, 7);
    const smile = Array.from({ length: 11 }, (_, step) => {
      const t = (step / 10) * Math.PI;
      return on(
        side * (0.065 - Math.cos(t) * 0.065),
        -0.13 - Math.sin(t) * 0.05,
      );
    });
    mesh.paint("#7a5358").tube(smile, 0.075, 6);
    mesh
      .paint("#f9b3bc", 0.5)
      .at(
        on(side * 0.62, -0.1, -0.12),
        () => mesh.blob([0.72, 0.46, 0.16], { segments: 18, rings: 10 }),
        { y: side * 0.62, x: 0.1 },
      );
  });
  mesh
    .paint("#f58f9d", 0.3)
    .at(on(0, -0.05), () =>
      mesh.blob([0.3, 0.2, 0.14], { segments: 14, rings: 8 }),
    );
}

function addEnvelope(mesh: MeshBuilder) {
  const { radius, y } = ENVELOPE;
  const cream = hex("#fff3d2");
  const petal = hex("#ffe3df");
  mesh.at([0, y, 0], () => {
    mesh.paint(cream, 0.62).blob([radius, radius, radius], {
      segments: 48,
      rings: 28,
      colorAt: (x, _height, z) => {
        const gore = Math.floor(
          ((Math.atan2(x, z) / Math.PI + 1) / 2) * 24 + 0.01,
        );
        return gore % 2 === 0 ? cream : petal;
      },
    });
    addFace(mesh);
    [-1, 1].forEach((side) =>
      mesh.at(
        [side * 2.1, radius * 0.86, 0],
        () => {
          mesh
            .paint(cream, 0.62)
            .at([0, 2.1, 0], () =>
              mesh.blob([1.15, 2.9, 0.62], { segments: 20, rings: 16 }),
            );
          mesh
            .paint("#f9bcc4", 0.5)
            .at([0, 2.1, 0.32], () =>
              mesh.blob([0.66, 2.1, 0.38], { segments: 16, rings: 14 }),
            );
        },
        { z: side * -0.28 },
      ),
    );
    mesh.paint("#f2a7b3", 0.3).lathe(
      [
        [radius * 0.74, -radius * 0.69],
        [radius * 0.69, -radius * 0.74],
      ],
      40,
    );
  });
}

function addGondola(mesh: MeshBuilder) {
  const { rail } = DECK;
  mesh.paint("#b98150").lathe(
    [
      [0.5, FLOOR - 0.3],
      [rail + 0.12, FLOOR - 0.24],
      [rail + 0.16, FLOOR - 0.02],
      [rail, FLOOR],
      [0.46, FLOOR],
      [0.5, FLOOR - 0.3],
    ],
    32,
  );
  mesh.paint("#d9a56f").lathe(
    [
      [rail - 0.06, FLOOR + 0.004],
      [0.5, FLOOR + 0.004],
    ],
    32,
  );
  const ring = (radius: number, y: number, thickness: number) =>
    mesh.tube(
      Array.from({ length: 33 }, (_, step): Vec3 => {
        const angle = (step / 32) * Math.PI * 2;
        return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
      }),
      thickness,
      7,
    );
  mesh.paint("#fff6ea");
  ring(rail + 0.04, FLOOR + 0.5, 0.022);
  mesh.paint("#b98150");
  ring(rail + 0.04, FLOOR + 0.94, 0.07);
  mesh
    .paint("#b98150")
    .at([0, FLOOR - 0.28, 0], () => mesh.cylinder(0.5, 0.5, 0.78, 20));
  mesh.paint("#fff6ea").disc(0.42, FLOOR + 0.51, 20);
  mesh.paint("#f2a7b3");
  ring(0.5, FLOOR + 0.5, 0.05);
  for (let post = 0; post < 12; post += 1) {
    const angle = (post / 12) * Math.PI * 2;
    const s = Math.sin(angle);
    const c = Math.cos(angle);
    mesh.paint("#b98150").tube(
      [
        [s * (rail + 0.04), FLOOR, c * (rail + 0.04)],
        [s * (rail + 0.04), FLOOR + 0.94, c * (rail + 0.04)],
      ],
      0.045,
      6,
    );
    const { radius, y } = ENVELOPE;
    const knot = 0.8;
    mesh.paint(shade(hex("#b9a58f"), post % 2 === 0 ? 1 : 1.08)).tube(
      [
        [s * (rail + 0.04), FLOOR + 0.94, c * (rail + 0.04)],
        [
          s * Math.cos(knot) * radius,
          y - Math.sin(knot) * radius,
          c * Math.cos(knot) * radius,
        ],
      ],
      0.022,
      5,
    );
  }
  for (let flag = 0; flag < 24; flag += 1) {
    const angle = ((flag + 0.5) / 24) * Math.PI * 2;
    const turn = (offset: number, y: number): Vec3 => [
      Math.sin(angle + offset) * (rail + 0.2),
      y,
      Math.cos(angle + offset) * (rail + 0.2),
    ];
    mesh.paint(["#f7a6b2", "#ffe08d", "#9ed2ee"][flag % 3]);
    mesh.quad(
      turn(0, FLOOR - 0.5),
      turn(0.09, FLOOR - 0.08),
      turn(0, FLOOR - 0.08),
      turn(-0.09, FLOOR - 0.08),
    );
  }
}

export function createBalloonMesh(): MeshData {
  const mesh = new MeshBuilder();
  addEnvelope(mesh);
  addGondola(mesh);
  return mesh.data;
}
