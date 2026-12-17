import { SURFACE } from "./city";
import { TOWER } from "./layout";
import { mix, type Vec3 } from "./math";
import { MeshBuilder, type MeshData } from "./mesh";

const HEIGHT = 168;
const HALF_WIDTH = 10.6;
const CROWN = 0.885;
const TURN = -0.42;
const FLOORS = 44;
const COLUMNS = 26;
const SEAM = 0.1;

function getHalfWidth(t: number): number {
  return HALF_WIDTH * (1 - 0.66 * t ** 2.15);
}

function getSeam(t: number): number {
  const open = Math.max((t - CROWN + 0.05) / (1 - CROWN + 0.05), 0);
  return SEAM + open ** 1.5 * 0.5;
}

function getPoint(angle: number, t: number, scale = 1): Vec3 {
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  const square = (Math.abs(s) ** 3.4 + Math.abs(c) ** 3.4) ** (-1 / 3.4);
  const reach = getHalfWidth(t) * square * scale;
  return [s * reach, t * HEIGHT, c * reach];
}

function getShellAngle(side: number, across: number, t: number): number {
  const seam = getSeam(t);
  return side * Math.PI + mix(seam, Math.PI - seam, across);
}

function addShell(mesh: MeshBuilder, side: number) {
  const rows = Array.from({ length: FLOORS + 1 }, (_, floor) => {
    const t = floor / FLOORS;
    return Array.from({ length: COLUMNS + 1 }, (_unused, column) =>
      getPoint(getShellAngle(side, column / COLUMNS, t), t),
    );
  });
  const crownRow = Math.ceil(CROWN * FLOORS);
  mesh.paint("#c3dcea", SURFACE.tower).surface(rows.slice(0, crownRow + 1));
  mesh.paint("#dfeaf1", SURFACE.tower).surface(rows.slice(crownRow));

  [0, 1].forEach((edge) => {
    const line = Array.from({ length: FLOORS + 1 }, (_, floor) => {
      const t = floor / FLOORS;
      return getPoint(getShellAngle(side, edge, t), t, 1.004);
    });
    mesh.paint("#f1f6f9", SURFACE.light).tube(line, 0.3, 5);
  });

  const rim = Array.from({ length: COLUMNS + 1 }, (_, column) =>
    getPoint(getShellAngle(side, column / COLUMNS, 1), 1),
  );
  mesh.tube(rim, 0.3, 5);

  const strands = 7;
  [-1, 1].forEach((way) => {
    for (let strand = -2; strand < strands + 2; strand += 1) {
      const line = Array.from({ length: 13 }, (_, step) => {
        const t = mix(CROWN - 0.035, 1, step / 12);
        const across = (strand + (way > 0 ? step : 12 - step) / 6) / strands;
        return { across, t };
      })
        .filter(({ across }) => across >= 0 && across <= 1)
        .map(({ across, t }) =>
          getPoint(getShellAngle(side, across, t), t, 1.012),
        );
      if (line.length > 1) {
        mesh.tube(line, 0.15, 4);
      }
    }
  });
}

function addCore(mesh: MeshBuilder) {
  const rows = Array.from({ length: 25 }, (_, floor) => {
    const t = (floor / 24) * CROWN;
    return Array.from({ length: 33 }, (_unused, column) =>
      getPoint((column / 32) * Math.PI * 2, t, 0.93),
    );
  });
  mesh.paint("#7f9fb3", SURFACE.tower).surface(rows);
  mesh
    .paint("#dfe6ea", SURFACE.light)
    .disc(getHalfWidth(CROWN) * 0.98, HEIGHT * CROWN, 24);
}

function addPodium(mesh: MeshBuilder) {
  mesh
    .paint("#e2dbd0", SURFACE.plain)
    .at([0, -0.25, 0], () => mesh.box(31, 0.35, 33.6));
  mesh
    .paint("#f1e6d8", SURFACE.windows)
    .at([0, 0.1, 0], () => mesh.box(28, 8.6, 30));
  mesh
    .paint("#d8c9b8", SURFACE.plain)
    .at([0, 8.7, 0], () => mesh.box(28.6, 0.7, 30.6));
  mesh
    .paint("#a8cf8c", SURFACE.plain)
    .at([0, 9.4, 0], () => mesh.box(26.4, 0.3, 28.4));
}

export function createTower(): MeshData {
  const mesh = new MeshBuilder();
  mesh.at([TOWER.x, 0, TOWER.z], () => {
    addPodium(mesh);
    mesh.at(
      [0, 0, 0],
      () => {
        addShell(mesh, 0);
        addShell(mesh, 1);
        addCore(mesh);
      },
      { y: TURN },
    );
  });
  return mesh.data;
}
