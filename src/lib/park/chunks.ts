import { clamp, type Mat4, type Vec3 } from "./math";

export type Chunk = {
  first: number;
  count: number;
  center: Vec3;
  radius: number;
};

type Box = { low: Vec3; high: Vec3 };

type Vertices = { values: number[]; stride: number };

const AXES = [0, 1, 2] as const;

function measure(
  { values, stride }: Vertices,
  indices: number[],
): Pick<Chunk, "center" | "radius"> {
  const box: Box = {
    low: [Infinity, Infinity, Infinity],
    high: [-Infinity, -Infinity, -Infinity],
  };
  indices.forEach((index) =>
    AXES.forEach((axis) => {
      const value = values[index * stride + axis];
      box.low[axis] = Math.min(box.low[axis], value);
      box.high[axis] = Math.max(box.high[axis], value);
    }),
  );
  const { low, high } = box;
  return {
    center: [
      (low[0] + high[0]) / 2,
      (low[1] + high[1]) / 2,
      (low[2] + high[2]) / 2,
    ],
    radius:
      Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2,
  };
}

export function splitIntoChunks(
  vertices: Vertices,
  indices: number[],
  size: number,
  shapeSize = 3,
): { indices: number[]; chunks: Chunk[] } {
  const cells = new Map<string, number[]>();
  for (let at = 0; at < indices.length; at += shapeSize) {
    const corner = indices[at] * vertices.stride;
    const key = [vertices.values[corner], vertices.values[corner + 2]]
      .map((value) => Math.floor(value / size))
      .join();
    const cell = cells.get(key) ?? [];
    for (let step = 0; step < shapeSize; step += 1) {
      cell.push(indices[at + step]);
    }
    cells.set(key, cell);
  }
  const sorted: number[] = [];
  const chunks = [...cells.values()].map((cell) => {
    const first = sorted.length;
    cell.forEach((index) => sorted.push(index));
    return { first, count: cell.length, ...measure(vertices, cell) };
  });
  return { indices: sorted, chunks };
}

export function createSight(view: Mat4) {
  const planes = [
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
  ].map(([row, sign]) => {
    const plane = [0, 4, 8, 12].map(
      (column) => view[column + 3] + sign * view[column + row],
    );
    const length = Math.hypot(plane[0], plane[1], plane[2]) || 1;
    return plane.map((value) => value / length);
  });
  return (center: Vec3, radius: number): boolean =>
    planes.every(
      ([x, y, z, offset]) =>
        x * center[0] + y * center[1] + z * center[2] + offset > -radius,
    );
}

export type Sight = ReturnType<typeof createSight>;

export function getNearestGap({ center, radius }: Chunk, eye: Vec3): number {
  return clamp(
    Math.hypot(center[0] - eye[0], center[2] - eye[2]) - radius,
    0,
    Infinity,
  );
}
