import {
  drawBikeCrank,
  drawBikeFrame,
  drawBikeFront,
  drawBikeWheel,
} from "./bike";
import { createBalloonPad } from "./balloon";
import {
  BALLOON,
  BENCHES,
  BRIDGE,
  CAFE,
  DOCK,
  FREE_TABLES,
  GAZEBO,
  getBenchTurn,
  getBridgeHeight,
  LAKE,
  LAMPS,
  PICNIC,
  PLAZA,
  resample,
  smoothLoop,
  TABLES,
  toGround,
  WATER_LEVEL,
  type Ground,
} from "./layout";
import { createRandom, type Vec3 } from "./math";
import { hex, MeshBuilder, shade, type Color, type MeshData } from "./mesh";

const WOOD = hex("#b98150");
const DARK_WOOD = hex("#8f5f3c");
const IRON = hex("#4c4752");
const STONE = hex("#d9cfc2");
function isFenceOpening({ x, z }: Ground): boolean {
  const isAtBridge = Math.abs(x - BRIDGE.x) < BRIDGE.width / 2 + 0.5;
  const isAtDock =
    Math.abs(x - DOCK.x) < DOCK.width / 2 + 0.35 &&
    z > DOCK.from &&
    z < DOCK.to;
  return isAtBridge || isAtDock;
}

function getLakeEdge(offset: number, gap: number): Ground[] {
  const outline = smoothLoop(LAKE, 8);
  const count = outline.length;
  const moved = outline.map((point, index) => {
    const before = outline[(index - 1 + count) % count];
    const after = outline[(index + 1) % count];
    const dx = after.x - before.x;
    const dz = after.z - before.z;
    const length = Math.hypot(dx, dz) || 1;
    return {
      x: point.x - (dz / length) * offset,
      z: point.z + (dx / length) * offset,
    };
  });
  return resample(moved, gap);
}

function addBank(mesh: MeshBuilder) {
  const top = getLakeEdge(0, 1.2);
  top.forEach((from, index) => {
    const to = top[(index + 1) % top.length];
    mesh.paint(shade(hex("#b9a894"), 0.92 + (index % 3) * 0.05));
    mesh.quad(
      [from.x, WATER_LEVEL - 0.6, from.z],
      [to.x, WATER_LEVEL - 0.6, to.z],
      [to.x, 0.02, to.z],
      [from.x, 0.02, from.z],
    );
  });
}

function addFence(mesh: MeshBuilder) {
  const posts = getLakeEdge(0.42, 2.4);
  posts.forEach((from, index) => {
    const to = posts[(index + 1) % posts.length];
    if (isFenceOpening(from)) {
      return;
    }
    mesh.at([from.x, 0, from.z], () => {
      mesh.paint(WOOD).cylinder(0.13, 0.12, 1.02, 9);
      mesh.paint(shade(WOOD, 1.18));
      mesh.at([0, 1.02, 0], () =>
        mesh.blob([0.125, 0.05, 0.125], { segments: 9, rings: 4 }),
      );
    });
    if (isFenceOpening(to) || Math.hypot(to.x - from.x, to.z - from.z) > 4) {
      return;
    }
    [0.42, 0.8].forEach((height, row) => {
      mesh.paint(shade(WOOD, row === 0 ? 0.94 : 1.06)).tube(
        [
          [from.x, height, from.z],
          [to.x, height, to.z],
        ],
        0.065,
        7,
      );
    });
  });
}

function addBridge(mesh: MeshBuilder) {
  const length = BRIDGE.to - BRIDGE.from;
  const planks = 46;
  const half = BRIDGE.width / 2;
  for (let index = 0; index < planks; index += 1) {
    const z0 = BRIDGE.from + (length * index) / planks;
    const z1 = BRIDGE.from + (length * (index + 0.94)) / planks;
    const y0 = getBridgeHeight(z0);
    const y1 = getBridgeHeight(z1);
    mesh.paint(shade(hex("#c08a58"), 0.92 + ((index * 7) % 5) * 0.035));
    mesh.quad([-half, y0, z1], [half, y0, z1], [half, y0, z0], [-half, y0, z0]);
    mesh.paint(DARK_WOOD);
    mesh.quad(
      [-half, y1 - 0.3, z1],
      [-half, y1 - 0.3, z0],
      [-half, y0, z0],
      [-half, y1, z1],
    );
    mesh.quad(
      [half, y0 - 0.3, z0],
      [half, y1 - 0.3, z1],
      [half, y1, z1],
      [half, y0, z0],
    );
  }
  [-1, 1].forEach((side) => {
    const x = side * (half - 0.12);
    const steps = 12;
    const point = (index: number, height: number): Vec3 => {
      const z = BRIDGE.from + (length * index) / steps;
      return [x, getBridgeHeight(z) + height, z];
    };
    const indices = Array.from({ length: steps + 1 }, (_, index) => index);
    mesh.paint(shade(WOOD, 1.05)).tube(
      indices.map((i) => point(i, 1)),
      0.08,
      8,
    );
    mesh.paint(WOOD).tube(
      indices.map((i) => point(i, 0.55)),
      0.055,
      7,
    );
    indices.forEach((index) => {
      const isEnd = index === 0 || index === steps;
      const at = point(index, 0);
      mesh.at(at, () => {
        mesh
          .paint(DARK_WOOD)
          .cylinder(
            isEnd ? 0.17 : 0.085,
            isEnd ? 0.16 : 0.08,
            isEnd ? 1.3 : 1,
            8,
          );
        if (isEnd) {
          mesh.paint(shade(WOOD, 1.1));
          mesh.at([0, 1.42, 0], () =>
            mesh.blob([0.2, 0.2, 0.2], { segments: 12, rings: 8 }),
          );
        }
      });
    });
  });
  mesh.paint(shade(DARK_WOOD, 0.8));
  [0.3, 0.7].forEach((t) => {
    const z = BRIDGE.from + length * t;
    [-1.7, 1.7].forEach((x) =>
      mesh.at([x, -1.4, z], () => mesh.cylinder(0.2, 0.2, 2.2, 8)),
    );
  });
}

function addDock(mesh: MeshBuilder) {
  const half = DOCK.width / 2;
  const length = DOCK.to - DOCK.from;
  const planks = 24;
  const gap = length / planks;
  for (let index = 0; index < planks; index += 1) {
    mesh.paint(shade(hex("#c9945f"), 0.94 + ((index * 5) % 4) * 0.035));
    mesh.at([DOCK.x, DOCK.height - 0.09, DOCK.from + gap * (index + 0.5)], () =>
      mesh.box(DOCK.width, 0.09, gap * 0.94),
    );
  }
  [-1, 1].forEach((side) => {
    const x = DOCK.x + side * (half - 0.14);
    mesh
      .paint(DARK_WOOD)
      .at([x, DOCK.height - 0.3, DOCK.from + length / 2], () =>
        mesh.box(0.16, 0.22, length),
      );
    [0.36, 0.68, 1].forEach((t) => {
      const z = DOCK.from + length * t - 0.16;
      const isEnd = t === 1;
      mesh.at([DOCK.x + side * (half + 0.02), -1.6, z], () => {
        mesh.paint(DARK_WOOD).cylinder(0.12, 0.11, isEnd ? 3.1 : 2.3, 9);
        if (isEnd) {
          mesh
            .paint("#fff0c2", 1)
            .at([0, 3.1, 0], () => mesh.cylinder(0.1, 0.12, 0.26, 8));
          mesh
            .paint(IRON)
            .at([0, 3.36, 0], () => mesh.cylinder(0.17, 0.02, 0.16, 8));
        }
      });
    });
  });
  mesh.at(
    [DOCK.x + half + 0.75, 0, DOCK.from - 0.3],
    () => {
      mesh.paint(DARK_WOOD).cylinder(0.07, 0.06, 1.5, 8);
      mesh
        .paint(shade(WOOD, 1.12))
        .at([0, 1.05, 0], () => mesh.box(1.15, 0.78, 0.08));
      mesh.paint("#fffdf8");
      [-1, 1].forEach((side) => {
        const z = side * 0.05;
        mesh.at([-0.08, 1.33, z], () => mesh.blob([0.27, 0.14, 0.02]));
        mesh.tube(
          [
            [0.12, 1.36, z],
            [0.23, 1.5, z],
            [0.18, 1.64, z],
            [0.27, 1.68, z],
          ],
          [0.06, 0.045, 0.04, 0.05],
          7,
        );
      });
    },
    { y: Math.PI },
  );
}

function addPicnic(mesh: MeshBuilder) {
  const checks = ["#f7b3ab", "#fff7ec"];
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 9; column += 1) {
      mesh.paint(checks[(row + column) % 2]);
      mesh.at([(column - 4) * 0.4, 0, (row - 3.5) * 0.4], () =>
        mesh.box(0.4, 0.035, 0.4),
      );
    }
  }
  mesh.at([0.15, 0.035, 0.55], () => {
    mesh.paint("#c99355").box(0.62, 0.3, 0.42);
    mesh.paint("#dca968").at([0, 0.3, 0], () => mesh.box(0.68, 0.05, 0.47));
    mesh.paint("#a9743c").tube(
      [
        [-0.28, 0.3, 0],
        [-0.2, 0.58, 0],
        [0.2, 0.58, 0],
        [0.28, 0.3, 0],
      ],
      0.025,
      6,
    );
  });
  [
    [-0.3, 0.05],
    [0.3, -0.15],
  ].forEach(([x, z], index) =>
    mesh.at([x, 0.035, z], () => {
      mesh.paint("#ffffff").cylinder(0.21, 0.23, 0.025, 16);
      mesh.paint(index === 0 ? "#f3d08c" : "#f58d86");
      [-0.07, 0.07].forEach((offset) =>
        mesh.at([offset, 0.07, offset * 0.6], () =>
          mesh.blob([0.08, 0.06, 0.08]),
        ),
      );
      mesh
        .paint("#8fca7c")
        .at([0.02, 0.07, -0.08], () => mesh.blob([0.06, 0.05, 0.05]));
    }),
  );
  mesh
    .paint("#79bde0")
    .at([-0.62, 0.035, -0.55], () => mesh.cylinder(0.08, 0.08, 0.34, 12));
  mesh
    .paint("#fff8ec")
    .at([-0.62, 0.37, -0.55], () => mesh.cylinder(0.07, 0.06, 0.07, 12));
}

function addCups(mesh: MeshBuilder, table: number) {
  [0, 1, 2].forEach((seat) => {
    const angle = table + (seat / 3) * Math.PI * 2 + 0.35;
    const color = ["#7b4f35", "#d9b083", "#f5b7c0"][seat];
    mesh.at([Math.sin(angle) * 0.36, 0.8, Math.cos(angle) * 0.36], () =>
      addCup(mesh, hex(color)),
    );
  });
}

function addBench(mesh: MeshBuilder) {
  mesh.paint(IRON);
  [-0.85, 0.85].forEach((x) => {
    mesh.tube(
      [
        [x, 0, 0.3],
        [x, 0.42, 0.24],
        [x, 0.45, -0.18],
        [x, 1, -0.36],
      ],
      0.045,
      6,
    );
    mesh.tube(
      [
        [x, 0, -0.36],
        [x, 0.44, -0.16],
      ],
      0.045,
      6,
    );
  });
  [-0.12, 0.07, 0.26].forEach((z, index) => {
    mesh.paint(shade(WOOD, 1.04 - index * 0.04));
    mesh.at([0, 0.46, z], () => mesh.box(2, 0.055, 0.16));
  });
  [0.62, 0.79, 0.96].forEach((y, index) => {
    mesh.paint(shade(WOOD, 0.98 + index * 0.05));
    mesh.at([0, y, -0.24 - index * 0.055], () => mesh.box(2, 0.13, 0.05), {
      x: -0.28,
    });
  });
}

function addLamp(mesh: MeshBuilder) {
  mesh.paint(IRON).lathe(
    [
      [0.24, 0],
      [0.24, 0.1],
      [0.15, 0.18],
      [0.14, 0.62],
      [0.08, 0.74],
      [0.06, 3.1],
      [0.12, 3.18],
      [0.06, 3.26],
      [0.17, 3.36],
    ],
    10,
  );
  mesh.paint("#fff0c2", 1).lathe(
    [
      [0.16, 3.38],
      [0.25, 3.86],
    ],
    6,
  );
  mesh.paint(IRON);
  for (let side = 0; side < 6; side += 1) {
    const angle = (side / 6) * Math.PI * 2;
    const s = Math.sin(angle);
    const c = Math.cos(angle);
    mesh.tube(
      [
        [s * 0.17, 3.36, c * 0.17],
        [s * 0.26, 3.88, c * 0.26],
      ],
      0.02,
      4,
    );
  }
  mesh.lathe(
    [
      [0.32, 3.86],
      [0.3, 3.92],
      [0.1, 4.12],
      [0.05, 4.2],
      [0.03, 4.34],
    ],
    6,
  );
}

function addTable(mesh: MeshBuilder, turn: number) {
  mesh.paint(IRON).cylinder(0.3, 0.26, 0.06, 12);
  mesh
    .paint("#f3ece2")
    .at([0, 0, 0], () => mesh.cylinder(0.035, 0.035, 2.5, 6));
  mesh.paint(WOOD);
  mesh.at([0, 0.74, 0], () => mesh.cylinder(0.6, 0.6, 0.06, 16));
  const colors = ["#f8c9c4", "#fff3e2"];
  for (let slice = 0; slice < 8; slice += 1) {
    const a = (slice / 8) * Math.PI * 2;
    const b = ((slice + 1) / 8) * Math.PI * 2;
    const rim = (angle: number, radius: number, y: number): Vec3 => [
      Math.sin(angle) * radius,
      y,
      Math.cos(angle) * radius,
    ];
    mesh.paint(colors[slice % 2]);
    mesh.quad(
      rim(a, 1.45, 2.12),
      rim(b, 1.45, 2.12),
      rim(b, 0.04, 2.62),
      rim(a, 0.04, 2.62),
    );
    mesh.quad(
      rim(a, 1.45, 1.96),
      rim(b, 1.45, 1.96),
      rim(b, 1.45, 2.12),
      rim(a, 1.45, 2.12),
    );
  }
  [0, 1, 2].forEach((seat) => {
    const angle = turn + (seat / 3) * Math.PI * 2;
    mesh.at(
      [Math.sin(angle) * 1.05, 0, Math.cos(angle) * 1.05],
      () => {
        mesh.paint(shade(WOOD, 1.06));
        mesh.at([0, 0.44, 0], () => mesh.cylinder(0.24, 0.24, 0.06, 12));
        mesh.paint(DARK_WOOD);
        [
          [-0.16, -0.16],
          [0.16, -0.16],
          [-0.16, 0.16],
          [0.16, 0.16],
        ].forEach(([x, z]) =>
          mesh.tube(
            [
              [x * 1.2, 0, z * 1.2],
              [x, 0.45, z],
            ],
            0.025,
            5,
          ),
        );
        mesh.tube(
          [
            [-0.2, 0.46, 0.16],
            [-0.19, 0.86, 0.23],
            [0, 0.95, 0.27],
            [0.19, 0.86, 0.23],
            [0.2, 0.46, 0.16],
          ],
          0.03,
          6,
        );
      },
      { y: angle },
    );
  });
}

function addPot(mesh: MeshBuilder, radius: number, height: number) {
  mesh.paint("#c98662").lathe(
    [
      [radius * 0.72, 0],
      [radius, height],
      [radius * 1.1, height],
      [radius * 1.1, height + 0.07],
    ],
    12,
  );
  mesh.paint("#7a5a44").disc(radius, height + 0.02);
}

function addCafe(mesh: MeshBuilder) {
  const cream = hex("#fbeedd");
  mesh.paint("#cfb79f").at([0, 0, 0], () => mesh.box(6.3, 0.3, 7.6));
  mesh.paint(cream).at([0, 0.3, 0], () => mesh.box(6, 3.5, 7.3));
  mesh.paint("#f2b7ac").at([0, 3.7, 0], () => mesh.box(6.5, 0.45, 7.8));
  mesh.paint("#dcd3cb").at([0, 4.02, 0], () => mesh.box(5.7, 0.16, 7));
  mesh.paint("#eee7e0").at([1.4, 4.1, 1.8], () => mesh.box(1.3, 0.9, 1));
  mesh.paint("#6b4a3a").at([-3.02, 1.35, -0.9], () => mesh.box(0.06, 1.7, 4));
  mesh
    .paint("#ffe3ac", 0.75)
    .at([-3.04, 2.3, -0.9], () => mesh.box(0.05, 0.6, 3.8));
  mesh
    .paint(shade(WOOD, 1.08))
    .at([-3.3, 1.2, -0.9], () => mesh.box(0.75, 0.12, 4.4));
  mesh.paint("#8ccfc0").at([-3.35, 1.32, 0.5], () => mesh.box(0.4, 0.5, 0.8));
  mesh
    .paint("#fffaf2")
    .at([-3.4, 1.32, -1.6], () => mesh.cylinder(0.09, 0.11, 0.2, 10));
  mesh
    .paint("#fffaf2")
    .at([-3.4, 1.32, -2], () => mesh.cylinder(0.09, 0.11, 0.2, 10));
  mesh.paint("#b98a68").at([-3.03, 0.3, 2.5], () => mesh.box(0.08, 2.35, 1.2));
  mesh
    .paint("#ffe9bd", 0.6)
    .at([-3.08, 1.5, 2.5], () => mesh.box(0.04, 0.8, 0.75));
  [-1, 1].forEach((side) => {
    mesh
      .paint("#8a6a56")
      .at([0.2, 1.3, side * 3.66], () => mesh.box(2.6, 1.6, 0.06));
    mesh
      .paint("#ffe9bd", 0.6)
      .at([0.2, 1.4, side * 3.7], () => mesh.box(2.4, 1.4, 0.05));
  });
  const stripes = ["#f4a79d", "#fff6ea", "#9ed8c9", "#fff6ea"];
  for (let index = 0; index < 16; index += 1) {
    const z = -3.5 + index * 0.44;
    mesh.paint(stripes[index % stripes.length]);
    mesh.quad(
      [-4.35, 2.75, z],
      [-4.35, 2.75, z + 0.44],
      [-3, 3.5, z + 0.44],
      [-3, 3.5, z],
    );
    mesh.quad(
      [-4.35, 2.5, z],
      [-4.35, 2.5, z + 0.44],
      [-4.35, 2.75, z + 0.44],
      [-4.35, 2.75, z],
    );
  }
  mesh
    .paint("#c98f6d")
    .at([-3.3, 4.1, 0], () => mesh.blob([0.1, 0.72, 1.75], { square: 0.55 }));
  mesh
    .paint("#fff6e8")
    .at([-3.38, 4.1, 0], () => mesh.blob([0.08, 0.58, 1.58], { square: 0.55 }));
  mesh.paint("#f09aa8").at([-3.47, 4.1, 0], () => mesh.blob([0.04, 0.2, 0.2]));
  [-3.9, 3.3].forEach((z) =>
    mesh.at([-3.7, 0.02, z], () => addPot(mesh, 0.38, 0.5)),
  );
  mesh.at(
    [-4.6, 0.04, 1.9],
    () => {
      mesh.paint(DARK_WOOD).box(0.06, 1.05, 0.72);
      mesh
        .paint("#3e4a46")
        .at([-0.04, 0.14, 0], () => mesh.box(0.03, 0.8, 0.58));
      mesh.paint("#f6efe0");
      [0.75, 0.6, 0.45].forEach((y, row) =>
        mesh.at([-0.065, y, 0], () => mesh.box(0.01, 0.035, 0.38 - row * 0.07)),
      );
    },
    { z: -0.16 },
  );
}

function addGazebo(mesh: MeshBuilder) {
  const corner = (side: number, radius: number, y: number): Vec3 => {
    const angle = ((side + 0.5) / 8) * Math.PI * 2;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
  };
  const ring = (radius: number, from: number, to: number) => {
    for (let side = 0; side < 8; side += 1) {
      mesh.quad(
        corner(side, radius, from),
        corner(side + 1, radius, from),
        corner(side + 1, radius, to),
        corner(side, radius, to),
      );
    }
  };
  const roof = (
    low: number,
    high: number,
    from: number,
    to: number,
    color: string,
  ) => {
    for (let side = 0; side < 8; side += 1) {
      mesh.paint(shade(hex(color), 0.94 + (side % 2) * 0.1));
      mesh.quad(
        corner(side, low, from),
        corner(side + 1, low, from),
        corner(side + 1, high, to),
        corner(side, high, to),
      );
    }
  };
  mesh.paint(DARK_WOOD);
  ring(2.9, 0, 0.35);
  mesh.paint(shade(WOOD, 1.06));
  for (let side = 0; side < 8; side += 1) {
    mesh.quad(
      corner(side, 2.9, 0.35),
      corner(side + 1, 2.9, 0.35),
      [0, 0.35, 0],
      [0, 0.35, 0],
    );
  }
  for (let side = 0; side < 8; side += 1) {
    const at = corner(side, 2.65, 0.35);
    mesh.paint(DARK_WOOD).at(at, () => mesh.cylinder(0.12, 0.1, 2.7, 8));
    if (side !== 1) {
      mesh.paint(WOOD);
      [0.5, 0.95].forEach((height) =>
        mesh.tube(
          [
            corner(side, 2.65, 0.35 + height),
            corner(side + 1, 2.65, 0.35 + height),
          ],
          0.05,
          6,
        ),
      );
      for (let bar = 1; bar < 7; bar += 1) {
        const a = corner(side, 2.65, 0);
        const b = corner(side + 1, 2.65, 0);
        const t = bar / 7;
        mesh.at([a[0] + (b[0] - a[0]) * t, 0.5, a[2] + (b[2] - a[2]) * t], () =>
          mesh.box(0.05, 0.8, 0.05),
        );
      }
    }
    mesh
      .paint(DARK_WOOD)
      .tube([corner(side, 2.65, 3), corner(side + 1, 2.65, 3)], 0.09, 6);
  }
  roof(3.6, 1.7, 2.95, 4.05, "#75656c");
  roof(1.95, 0.12, 3.98, 4.95, "#7f6f76");
  mesh.paint("#5e5058").at([0, 5.05, 0], () => mesh.blob([0.2, 0.24, 0.2]));
}

function addFountain(mesh: MeshBuilder) {
  mesh.paint(STONE).lathe(
    [
      [3.9, 0],
      [3.9, 0.55],
      [4.05, 0.6],
      [4.05, 0.75],
      [3.45, 0.75],
      [3.4, 0.3],
    ],
    40,
  );
  mesh.paint("#8fd3ec").disc(3.42, 0.56, 40);
  mesh.paint(shade(STONE, 0.96)).lathe(
    [
      [0.75, 0.5],
      [0.5, 0.8],
      [0.34, 1.3],
      [0.5, 1.65],
      [1.75, 2],
      [1.8, 2.12],
      [1.6, 2.12],
      [1.5, 1.98],
    ],
    28,
  );
  mesh.paint("#a5dff3").disc(1.55, 2.06, 28);
  mesh.paint(STONE).lathe(
    [
      [0.22, 2],
      [0.16, 2.5],
      [0.3, 2.7],
      [0.7, 2.85],
      [0.62, 2.9],
      [0.1, 2.86],
    ],
    20,
  );
}

function addWishes(mesh: MeshBuilder) {
  const random = createRandom(4);
  for (let index = 0; index < 46; index += 1) {
    const angle = random() * Math.PI * 2;
    const reach = 1.1 + random() * 2.1;
    mesh.paint(random() < 0.7 ? "#ffd968" : "#f1f3f5", 0.35);
    mesh.at([Math.sin(angle) * reach, 0.555, Math.cos(angle) * reach], () =>
      mesh.disc(0.065, 0.012, 10),
    );
  }
}

function addHouse(
  mesh: MeshBuilder,
  width: number,
  height: number,
  color: Color,
  random: () => number,
) {
  mesh.paint(color).box(width, height, 8);
  mesh
    .paint(shade(color, 0.86))
    .at([0, height, 0], () => mesh.box(width + 0.5, 0.5, 8.5));
  mesh
    .paint(shade(color, 1.1))
    .at([0, height + 0.5, 0], () => mesh.box(width - 0.7, 0.15, 7.3));
  const columns = Math.max(Math.floor(width / 2.4), 2);
  const floors = Math.floor(height / 3.1);
  for (let floor = 0; floor < floors; floor += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = ((column + 0.5) / columns - 0.5) * width;
      const isLit = random() < 0.6;
      [-1, 1].forEach((side) => {
        mesh
          .paint("#fff8ee")
          .at([x, floor * 3.1 + 0.85, side * 4.02], () =>
            mesh.box(1.35, 1.6, 0.06),
          );
        mesh.paint(isLit ? "#bfe0ee" : "#a9cfe2", isLit ? 0.8 : 0);
        mesh.at([x, floor * 3.1 + 0.97, side * 4.06], () =>
          mesh.box(1.1, 1.36, 0.06),
        );
      });
    }
  }
}

function addTown(mesh: MeshBuilder) {
  const random = createRandom(11);
  const colors = [
    "#f6d9cf",
    "#f7e6cc",
    "#d8e6ee",
    "#e9d8e6",
    "#dfeadb",
    "#f3dfd2",
  ].map(hex);
  const place = (x: number, z: number, turn: number, width: number) =>
    mesh.at(
      [x, 0, z],
      () =>
        addHouse(
          mesh,
          width,
          7 + Math.floor(random() * 3) * 3.1,
          colors[Math.floor(random() * colors.length)],
          random,
        ),
      { y: turn },
    );
  for (let x = -84; x < 84; x += 11) {
    if (Math.abs(x) > 6) {
      place(x, -52, 0, 9.4);
      place(x, 52, 0, 9.4);
    }
  }
  for (let z = -40; z < 44; z += 11) {
    if (Math.abs(z) > 6) {
      place(-88, z, Math.PI / 2, 9.4);
      place(88, z, Math.PI / 2, 9.4);
    }
  }
}

export function createScenery(): MeshData {
  const mesh = new MeshBuilder();
  const place = (point: Ground, draw: () => void, turn = 0, y = 0) =>
    mesh.at([point.x, y, point.z], draw, { y: turn });

  addBank(mesh);
  addFence(mesh);
  addBridge(mesh);
  BENCHES.forEach((bench) =>
    place(toGround(bench.at), () => addBench(mesh), getBenchTurn(bench)),
  );
  LAMPS.forEach((lamp) => place(toGround(lamp), () => addLamp(mesh)));
  TABLES.forEach((table, index) =>
    place(toGround(table), () => addTable(mesh, index), 0, 0.03),
  );
  TABLES.forEach((table, index) => {
    if (!FREE_TABLES.includes(index)) {
      place(toGround(table), () => addCups(mesh, index), 0, 0.03);
    }
  });
  addDock(mesh);
  place(toGround(BALLOON), () => createBalloonPad(mesh));
  place(toGround(PICNIC), () => addPicnic(mesh));
  place(toGround(CAFE), () => addCafe(mesh));
  place(toGround(GAZEBO), () => addGazebo(mesh));
  place(toGround(PLAZA.at), () => {
    addFountain(mesh);
    addWishes(mesh);
  });
  addTown(mesh);
  return mesh.data;
}

function addCup(mesh: MeshBuilder, drink: Color) {
  mesh.paint("#ffffff").cylinder(0.15, 0.16, 0.018, 16);
  mesh.paint("#fffdf8").lathe(
    [
      [0.05, 0.018],
      [0.085, 0.05],
      [0.1, 0.15],
      [0.088, 0.15],
    ],
    16,
  );
  mesh.paint(drink).disc(0.09, 0.135, 16);
  mesh.paint("#fffdf8").tube(
    [
      [0.09, 0.125, 0],
      [0.145, 0.115, 0],
      [0.14, 0.065, 0],
      [0.08, 0.055, 0],
    ],
    0.013,
    6,
  );
}

export type PropName =
  | "ball"
  | "balloon"
  | "coin"
  | "carrot"
  | "feather"
  | "bikeFrame"
  | "bikeFront"
  | "bikeWheel"
  | "bikeCrank"
  | "americano"
  | "latte"
  | "strawberry";

const DRINK_COLORS = {
  americano: "#5d3823",
  latte: "#cfa075",
  strawberry: "#f4a9b8",
};

function createProp(draw: (mesh: MeshBuilder) => void): MeshData {
  const mesh = new MeshBuilder();
  draw(mesh);
  return mesh.data;
}

function drawFeather(mesh: MeshBuilder) {
  const rows = Array.from({ length: 11 }, (_, row) => {
    const t = row / 10;
    const half =
      0.5 *
      Math.min(1, 0.3 + t * 2.4) *
      Math.sqrt(1 - Math.max(t - 0.7, 0) ** 2 * 11);
    return [-1, -0.5, 0, 0.5, 1].map(
      (side): Vec3 => [
        side * half + t * t * 0.18,
        -t,
        -0.05 * t * t - Math.abs(side) * 0.012 + (side === 0 ? 0.008 : 0),
      ],
    );
  });
  mesh
    .paint("#ffffff", 0.4)
    .surface(rows, (row, column) =>
      shade(
        [255, 253, 250],
        [0.8, 0.96, 0.88, 1, 0.94][column] * (0.8 + (row / 10) * 0.2),
      ),
    );
}

export function createProps(): Record<PropName, MeshData> {
  const cup = (color: string) => createProp((mesh) => addCup(mesh, hex(color)));
  return {
    ball: createProp((mesh) => {
      const stripes = ["#f58f86", "#fff8ec", "#f7cf6a", "#7cc7e8"].map(hex);
      mesh.blob([0.2, 0.2, 0.2], {
        segments: 24,
        rings: 14,
        colorAt: (x, _y, z) =>
          stripes[
            Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * 7.99) % 4
          ],
      });
    }),
    balloon: createProp((mesh) => {
      mesh
        .paint("#f7818f")
        .at([0, 0.42, 0], () =>
          mesh.blob([0.34, 0.41, 0.34], { segments: 22, rings: 16 }),
        );
      mesh.at([0, 0, 0], () => mesh.cylinder(0.055, 0.01, 0.05, 8));
      mesh
        .paint("#ffd7db")
        .at([-0.13, 0.58, 0.24], () => mesh.blob([0.05, 0.08, 0.03]));
      mesh.paint("#fffaf4").tube(
        [
          [0, 0, 0],
          [0.03, -0.3, 0.02],
          [-0.02, -0.62, 0],
          [0, -0.95, 0],
        ],
        0.008,
        4,
      );
    }),
    coin: createProp((mesh) => {
      mesh.paint("#ffd45c", 0.6);
      mesh.at([0, -0.016, 0], () => mesh.cylinder(0.1, 0.1, 0.032, 18));
      mesh.disc(0.1, -0.016, 18);
      mesh.paint("#e9ae2e", 0.5).disc(0.06, 0.018, 18);
    }),
    carrot: createProp((mesh) => {
      mesh.paint("#f5893f", 0.15).tube(
        [
          [0, -0.3, 0],
          [0, -0.22, 0],
          [0, -0.05, 0],
          [0, 0.12, 0],
          [0, 0.19, 0],
          [0, 0.21, 0],
        ],
        [0.008, 0.045, 0.092, 0.122, 0.1, 0.02],
        14,
      );
      [0, 2.1, 4.2].forEach((angle) => {
        const x = Math.sin(angle);
        const z = Math.cos(angle);
        mesh.paint("#58b368", 0.1).tube(
          [
            [0, 0.19, 0],
            [x * 0.05, 0.31, z * 0.05],
            [x * 0.13, 0.42, z * 0.13],
          ],
          [0.024, 0.038, 0.01],
          6,
        );
      });
    }),
    feather: createProp(drawFeather),
    bikeFrame: createProp(drawBikeFrame),
    bikeFront: createProp(drawBikeFront),
    bikeWheel: createProp(drawBikeWheel),
    bikeCrank: createProp(drawBikeCrank),
    americano: cup(DRINK_COLORS.americano),
    latte: cup(DRINK_COLORS.latte),
    strawberry: cup(DRINK_COLORS.strawberry),
  };
}

export function createSwanBoat(): MeshData {
  const mesh = new MeshBuilder();
  mesh.at([0, 0, 0], () => drawSwanBoat(mesh), { scale: 1.35 });
  return mesh.data;
}

function drawSwanBoat(mesh: MeshBuilder) {
  const white = hex("#fffdf8");
  mesh
    .paint("#e9b98e")
    .at([0, 0.1, 0], () => mesh.blob([0.98, 0.42, 1.75], { square: 0.8 }));
  mesh
    .paint("#6fa9cf")
    .at([0, 0.34, 0], () => mesh.blob([1.04, 0.09, 1.82], { square: 0.7 }));
  mesh
    .paint(white)
    .at([0, 0.5, 0], () => mesh.blob([0.96, 0.34, 1.68], { square: 0.8 }));
  [-1, 1].forEach((side) => {
    mesh.at([side * 0.82, 0.8, -0.45], () => mesh.blob([0.2, 0.42, 1.05]), {
      x: -0.3,
    });
    mesh.at([side * 0.7, 1.02, -1.15], () => mesh.blob([0.14, 0.3, 0.6]), {
      x: -0.55,
    });
  });
  mesh.tube(
    [
      [0, 0.6, 1.35],
      [0, 1.15, 1.72],
      [0, 1.75, 1.62],
      [0, 2.2, 1.5],
    ],
    [0.42, 0.27, 0.2, 0.2],
    12,
  );
  mesh.at([0, 2.36, 1.58], () => mesh.blob([0.31, 0.3, 0.36]));
  mesh
    .paint("#f5a04a")
    .at([0, 2.28, 1.98], () => mesh.blob([0.13, 0.08, 0.26]));
  mesh.paint("#f7c3bd");
  [-1, 1].forEach((side) =>
    mesh.at([side * 0.25, 2.28, 1.74], () => mesh.blob([0.06, 0.06, 0.06])),
  );
  mesh.paint("#2c2a33");
  [-1, 1].forEach((side) =>
    mesh.at([side * 0.22, 2.44, 1.78], () => mesh.blob([0.05, 0.065, 0.05])),
  );
  mesh.paint("#f0b878").at([0, 0.72, -0.1], () => mesh.box(1.2, 0.14, 0.5));
  mesh.at([0, 0.78, -0.42], () => mesh.box(1.2, 0.3, 0.1), { x: -0.15 });
  mesh.paint("#e8e2d8");
  [-0.62, 0.62].forEach((x) =>
    [-0.75, 0.6].forEach((z) =>
      mesh.tube(
        [
          [x, 0.7, z],
          [x, 2.12, z],
        ],
        0.03,
        5,
      ),
    ),
  );
  mesh
    .paint("#fff0d4")
    .at([0, 2.12, -0.07], () => mesh.blob([0.92, 0.2, 1], { square: 0.5 }));
}

export function createDuck(): MeshData {
  const mesh = new MeshBuilder();
  mesh.paint("#fff8dc");
  mesh.at([0, 0.14, 0], () => mesh.blob([0.2, 0.17, 0.3]));
  mesh.at([0, 0.25, -0.28], () => mesh.blob([0.08, 0.07, 0.12]), { x: 0.5 });
  mesh.at([0, 0.42, 0.2], () => mesh.blob([0.145, 0.15, 0.145]));
  mesh.paint("#f6ebc4");
  [-1, 1].forEach((side) =>
    mesh.at([side * 0.19, 0.18, -0.03], () => mesh.blob([0.05, 0.11, 0.2])),
  );
  mesh
    .paint("#f5a04a")
    .at([0, 0.39, 0.36], () => mesh.blob([0.075, 0.035, 0.09]));
  mesh.paint("#2c2a33");
  [-1, 1].forEach((side) =>
    mesh.at([side * 0.09, 0.46, 0.3], () => mesh.blob([0.022, 0.028, 0.022])),
  );
  return mesh.data;
}
