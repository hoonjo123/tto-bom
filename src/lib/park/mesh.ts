import {
  compose,
  cross,
  identity,
  multiply,
  normalize,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  subtract,
  translation,
  type Mat4,
  type Vec3,
} from "./math";

export type Color = [number, number, number];

export type MeshData = {
  positions: number[];
  normals: number[];
  colors: number[];
  furs: number[];
  indices: number[];
};

export function hex(value: string): Color {
  return [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16)) as Color;
}

export function shade([r, g, b]: Color, amount: number): Color {
  return [r, g, b].map((channel) =>
    Math.min(Math.max(Math.round(channel * amount), 0), 255),
  ) as Color;
}

const power = (value: number, exponent: number) =>
  Math.sign(value) * Math.abs(value) ** exponent;

export class MeshBuilder {
  readonly data: MeshData = {
    positions: [],
    normals: [],
    colors: [],
    furs: [],
    indices: [],
  };

  constructor(private readonly detail = 1) {}

  private matrix: Mat4 = identity();
  private color: Color = [255, 255, 255];
  private glow = 0;
  private fur = 0;

  paint(color: Color | string, glow = 0): this {
    this.color = typeof color === "string" ? hex(color) : color;
    this.glow = glow;
    this.fur = 0;
    return this;
  }

  furry(length: number): this {
    this.fur = length;
    return this;
  }

  at(
    position: Vec3,
    draw: () => void,
    { x = 0, y = 0, z = 0, scale = 1 } = {},
  ): this {
    const previous = this.matrix;
    this.matrix = multiply(
      previous,
      compose(
        translation(...position),
        rotationY(y),
        rotationX(x),
        rotationZ(z),
        scaling(scale, scale, scale),
      ),
    );
    draw();
    this.matrix = previous;
    return this;
  }

  private refine(count: number, least: number): number {
    return Math.max(Math.round(count * this.detail), Math.min(count, least));
  }

  private vertex(
    [x, y, z]: Vec3,
    normal: Vec3,
    color = this.color,
    fur = this.fur,
  ): number {
    const m = this.matrix;
    const { positions, normals, colors, furs } = this.data;
    positions.push(
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
    );
    normals.push(
      ...normalize([
        m[0] * normal[0] + m[4] * normal[1] + m[8] * normal[2],
        m[1] * normal[0] + m[5] * normal[1] + m[9] * normal[2],
        m[2] * normal[0] + m[6] * normal[1] + m[10] * normal[2],
      ]),
    );
    colors.push(color[0], color[1], color[2], this.glow * 255);
    furs.push(fur);
    return positions.length / 3 - 1;
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3): this {
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: Vec3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const normal = normalize([
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ]);
    const [i, j, k, l] = [a, b, c, d].map((point) =>
      this.vertex(point, normal),
    );
    this.data.indices.push(i, j, k, i, k, l);
    return this;
  }

  box(width: number, height: number, depth: number): this {
    const x = width / 2;
    const z = depth / 2;
    const h = height;
    this.quad([-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]);
    this.quad([x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]);
    this.quad([x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]);
    this.quad([-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]);
    this.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]);
    this.quad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]);
    return this;
  }

  surface(
    rows: Vec3[][],
    colorAt?: (row: number, column: number) => Color,
    furAt?: (row: number, column: number) => number,
  ): this {
    const last = rows.length - 1;
    const ids = rows.map((row, r) =>
      row.map((point, c) => {
        const left = row[Math.max(c - 1, 0)];
        const right = row[Math.min(c + 1, row.length - 1)];
        const low = rows[Math.max(r - 1, 0)][c];
        const high = rows[Math.min(r + 1, last)][c];
        const along = subtract(right, left);
        const up = subtract(high, low);
        return this.vertex(
          point,
          normalize(cross(along, up)),
          colorAt?.(r, c),
          furAt?.(r, c),
        );
      }),
    );
    for (let r = 0; r < last; r += 1) {
      for (let c = 0; c < rows[r].length - 1; c += 1) {
        const [a, b] = [ids[r][c], ids[r][c + 1]];
        const [d, e] = [ids[r + 1][c], ids[r + 1][c + 1]];
        this.data.indices.push(a, b, e, a, e, d);
      }
    }
    return this;
  }

  lathe(profile: [number, number][], segments: number): this {
    const rows = profile.map(([radius, y], index) => {
      const before = profile[Math.max(index - 1, 0)];
      const after = profile[Math.min(index + 1, profile.length - 1)];
      const rise = after[1] - before[1];
      const run = after[0] - before[0];
      return Array.from({ length: segments + 1 }, (_, step) => {
        const angle = (step / segments) * Math.PI * 2;
        const s = Math.sin(angle);
        const c = Math.cos(angle);
        return this.vertex(
          [s * radius, y, c * radius],
          [s * rise, -run, c * rise],
        );
      });
    });
    for (let row = 0; row < rows.length - 1; row += 1) {
      for (let step = 0; step < segments; step += 1) {
        const a = rows[row][step];
        const b = rows[row][step + 1];
        const c = rows[row + 1][step + 1];
        const d = rows[row + 1][step];
        this.data.indices.push(a, b, c, a, c, d);
      }
    }
    return this;
  }

  cylinder(bottom: number, top: number, height: number, segments = 8): this {
    this.lathe(
      [
        [bottom, 0],
        [top, height],
      ],
      segments,
    );
    this.disc(top, height, segments);
    return this;
  }

  disc(radius: number, y: number, segments = 12): this {
    const center = this.vertex([0, y, 0], [0, 1, 0]);
    const rim = Array.from({ length: segments + 1 }, (_, step) => {
      const angle = (step / segments) * Math.PI * 2;
      return this.vertex(
        [Math.sin(angle) * radius, y, Math.cos(angle) * radius],
        [0, 1, 0],
      );
    });
    for (let step = 0; step < segments; step += 1) {
      this.data.indices.push(center, rim[step], rim[step + 1]);
    }
    return this;
  }

  blob(
    [rx, ry, rz]: Vec3,
    {
      segments: segmentCount = 16,
      rings: ringCount = 10,
      square = 1,
      colorAt,
      furAt,
    }: {
      segments?: number;
      rings?: number;
      square?: number;
      colorAt?: (x: number, y: number, z: number) => Color;
      furAt?: (x: number, y: number, z: number) => number;
    } = {},
  ): this {
    const segments = this.refine(segmentCount, 8);
    const rings = this.refine(ringCount, 5);
    const rows = Array.from({ length: rings + 1 }, (_, ring) => {
      const latitude = (ring / rings - 0.5) * Math.PI;
      return Array.from({ length: segments + 1 }, (_unused, step) => {
        const longitude = (step / segments) * Math.PI * 2;
        const nx = Math.cos(latitude) * Math.sin(longitude);
        const ny = Math.sin(latitude);
        const nz = Math.cos(latitude) * Math.cos(longitude);
        const flat = power(Math.cos(latitude), square);
        const x = flat * power(Math.sin(longitude), square);
        const y = power(Math.sin(latitude), square);
        const z = flat * power(Math.cos(longitude), square);
        const bend = 2 - square;
        return this.vertex(
          [x * rx, y * ry, z * rz],
          normalize([
            power(nx, bend) / rx,
            power(ny, bend) / ry,
            power(nz, bend) / rz,
          ]),
          colorAt?.(x, y, z),
          furAt?.(x, y, z),
        );
      });
    });
    for (let ring = 0; ring < rings; ring += 1) {
      for (let step = 0; step < segments; step += 1) {
        const a = rows[ring][step];
        const b = rows[ring][step + 1];
        const c = rows[ring + 1][step + 1];
        const d = rows[ring + 1][step];
        this.data.indices.push(a, b, c, a, c, d);
      }
    }
    return this;
  }

  tube(points: Vec3[], radii: number | number[], segmentCount = 7): this {
    const segments = this.refine(segmentCount, 4);
    const radiusAt = (index: number) =>
      typeof radii === "number" ? radii : radii[index];
    let side: Vec3 = [1, 0, 0];
    const rows = points.map((point, index) => {
      const before = points[Math.max(index - 1, 0)];
      const after = points[Math.min(index + 1, points.length - 1)];
      const along = normalize([
        after[0] - before[0],
        after[1] - before[1],
        after[2] - before[2],
      ]);
      const guide: Vec3 = Math.abs(along[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const raw: Vec3 = [
        guide[1] * along[2] - guide[2] * along[1],
        guide[2] * along[0] - guide[0] * along[2],
        guide[0] * along[1] - guide[1] * along[0],
      ];
      side = normalize(raw);
      const up: Vec3 = [
        along[1] * side[2] - along[2] * side[1],
        along[2] * side[0] - along[0] * side[2],
        along[0] * side[1] - along[1] * side[0],
      ];
      const radius = radiusAt(index);
      return Array.from({ length: segments + 1 }, (_, step) => {
        const angle = (step / segments) * Math.PI * 2;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const normal: Vec3 = [
          side[0] * c + up[0] * s,
          side[1] * c + up[1] * s,
          side[2] * c + up[2] * s,
        ];
        return this.vertex(
          [
            point[0] + normal[0] * radius,
            point[1] + normal[1] * radius,
            point[2] + normal[2] * radius,
          ],
          normal,
        );
      });
    });
    for (let row = 0; row < rows.length - 1; row += 1) {
      for (let step = 0; step < segments; step += 1) {
        const a = rows[row][step];
        const b = rows[row][step + 1];
        const c = rows[row + 1][step + 1];
        const d = rows[row + 1][step];
        this.data.indices.push(a, b, c, a, c, d);
      }
    }
    return this;
  }
}
