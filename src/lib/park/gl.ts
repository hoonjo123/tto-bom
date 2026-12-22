import { splitIntoChunks, type Chunk } from "./chunks";
import type { Mat4 } from "./math";
import type { FoliageData } from "./foliage";
import type { MeshData } from "./mesh";
import type { SkinData } from "./rabbitSkin";

export type Gl = WebGL2RenderingContext;

const MIN_FUR = 0.03;

export type Drawable = {
  array: WebGLVertexArrayObject;
  count: number;
};

type UniformValue = number | readonly number[] | Mat4;

export class Program {
  private readonly program: WebGLProgram;
  private readonly locations = new Map<string, WebGLUniformLocation | null>();

  constructor(
    private readonly gl: Gl,
    source: { vertex: string; fragment: string },
  ) {
    const program = gl.createProgram();
    const shaders = [
      [gl.VERTEX_SHADER, source.vertex] as const,
      [gl.FRAGMENT_SHADER, source.fragment] as const,
    ].map(([type, code]) => {
      const shader = gl.createShader(type);
      if (!shader) {
        throw new Error("화면을 그릴 수 없습니다.");
      }
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(
        shaders.map((shader) => gl.getShaderInfoLog(shader)).join("\n") ||
          gl.getProgramInfoLog(program) ||
          "화면을 그릴 수 없습니다.",
      );
    }
    this.program = program;
  }

  use() {
    this.gl.useProgram(this.program);
  }

  private locate(name: string) {
    if (!this.locations.has(name)) {
      this.locations.set(name, this.gl.getUniformLocation(this.program, name));
    }
    return this.locations.get(name) ?? null;
  }

  set(values: Record<string, UniformValue>) {
    const { gl } = this;
    Object.entries(values).forEach(([name, value]) => {
      const location = this.locate(name);
      if (!location) {
        return;
      }
      if (typeof value === "number") {
        gl.uniform1f(location, value);
      } else if (value.length % 16 === 0) {
        gl.uniformMatrix4fv(location, false, value as Mat4);
      } else if (value.length % 4 === 0) {
        gl.uniform4fv(location, value);
      } else if (value.length === 3) {
        gl.uniform3fv(location, value);
      } else {
        gl.uniform2fv(location, value);
      }
    });
  }

  bind(name: string, unit: number, texture: WebGLTexture) {
    const { gl } = this;
    const location = this.locate(name);
    if (location) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(location, unit);
    }
  }
}

function addAttribute(
  gl: Gl,
  location: number,
  data: Float32Array | Uint8Array,
  size: number,
) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(location);
  const isByte = data instanceof Uint8Array;
  gl.vertexAttribPointer(
    location,
    size,
    isByte ? gl.UNSIGNED_BYTE : gl.FLOAT,
    isByte,
    0,
    0,
  );
}

function createArray(gl: Gl, indices: number[], fill: () => void): Drawable {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  fill();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(indices),
    gl.STATIC_DRAW,
  );
  gl.bindVertexArray(null);
  return { array, count: indices.length };
}

export type ChunkedDrawable = Drawable & { chunks: Chunk[] };

export function uploadChunks(
  gl: Gl,
  data: MeshData,
  size: number,
): ChunkedDrawable {
  const { indices, chunks } = splitIntoChunks(
    { values: data.positions, stride: 3 },
    data.indices,
    size,
  );
  return { ...uploadMesh(gl, { ...data, indices }), chunks };
}

export function uploadMesh(gl: Gl, data: MeshData): Drawable {
  return createArray(gl, data.indices, () => {
    addAttribute(gl, 0, new Float32Array(data.positions), 3);
    addAttribute(gl, 1, new Float32Array(data.normals), 3);
    addAttribute(gl, 2, new Uint8Array(data.colors), 4);
  });
}

export type Skin = Drawable & { furCount: number };

export function uploadSkin(gl: Gl, data: SkinData): Skin {
  const furry: number[] = [];
  const bare: number[] = [];
  for (let at = 0; at < data.indices.length; at += 3) {
    const corners = data.indices.slice(at, at + 3);
    const isFurry = corners.some((corner) => data.furs[corner] > MIN_FUR);
    (isFurry ? furry : bare).push(...corners);
  }
  const drawable = createArray(gl, [...furry, ...bare], () => {
    addAttribute(gl, 0, new Float32Array(data.positions), 3);
    addAttribute(gl, 1, new Float32Array(data.normals), 3);
    addAttribute(gl, 2, new Uint8Array(data.colors), 4);
    addAttribute(gl, 3, new Float32Array(data.bones), 1);
    addAttribute(gl, 4, new Float32Array(data.furs), 1);
  });
  return { ...drawable, furCount: furry.length };
}

export function uploadFoliage(gl: Gl, data: FoliageData): Drawable {
  return createArray(gl, data.indices, () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array(data.vertices),
      gl.STATIC_DRAW,
    );
    [3, 3, 2].reduce((offset, size, location) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset);
      return offset + size * 4;
    }, 0);
    addAttribute(gl, 3, new Uint8Array(data.tints), 4);
  });
}

export function uploadGrid(gl: Gl, width: number, depth: number): Drawable {
  const x = width / 2;
  const z = depth / 2;
  return createArray(gl, [0, 1, 2, 0, 2, 3], () =>
    addAttribute(gl, 0, new Float32Array([-x, -z, x, -z, x, z, -x, z]), 2),
  );
}

export function uploadCylinder(
  gl: Gl,
  radius: number,
  low: number,
  high: number,
  repeat: number,
): Drawable {
  const segments = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let step = 0; step <= segments; step += 1) {
    const angle = (step / segments) * Math.PI * 2;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    positions.push(x, low, z, x, high, z);
    uvs.push((step / segments) * repeat, 1, (step / segments) * repeat, 0);
    if (step < segments) {
      const at = step * 2;
      indices.push(at, at + 2, at + 3, at, at + 3, at + 1);
    }
  }
  return createArray(gl, indices, () => {
    addAttribute(gl, 0, new Float32Array(positions), 3);
    addAttribute(gl, 1, new Float32Array(uvs), 2);
  });
}

export function uploadParticles(gl: Gl, seeds: Float32Array): Drawable {
  return createArray(gl, [0, 1, 2, 0, 2, 3], () => {
    addAttribute(gl, 0, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2);
    addAttribute(gl, 1, seeds, 4);
    gl.vertexAttribDivisor(1, 1);
  });
}

export function uploadBlades(gl: Gl, seeds: Float32Array): Drawable {
  const blades = [-1, 0, 1].flatMap((blade) => [
    [blade, -1, 0],
    [blade, 1, 0],
    [blade, -0.7, 0.55],
    [blade, 0.7, 0.55],
    [blade, 0, 1],
  ]);
  const indices = [0, 5, 10].flatMap((first) =>
    [0, 1, 3, 0, 3, 2, 2, 3, 4].map((corner) => first + corner),
  );
  return createArray(gl, indices, () => {
    addAttribute(gl, 0, new Float32Array(blades.flat()), 3);
    addAttribute(gl, 1, seeds, 4);
    gl.vertexAttribDivisor(1, 1);
  });
}

export function createSpriteBatch(gl: Gl, limit: number) {
  const buffer = gl.createBuffer();
  const { array } = createArray(gl, [0, 1, 2, 0, 2, 3], () => {
    addAttribute(gl, 0, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, limit * 16, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
  });
  return (sprites: readonly (readonly number[])[]) => {
    const count = Math.min(sprites.length, limit);
    if (count === 0) {
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array(sprites.slice(0, count).flat()),
      gl.DYNAMIC_DRAW,
    );
    gl.bindVertexArray(array);
    gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0, count);
  };
}

export async function loadImage(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("공원 그림을 불러오지 못했습니다.");
  }
  return createImageBitmap(await response.blob(), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
}

export function uploadImage(
  gl: Gl,
  image: ImageBitmap,
  { isTile = false, hasMips = true } = {},
): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  const wrap = isTile ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_WRAP_T,
    isTile ? wrap : gl.CLAMP_TO_EDGE,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (hasMips) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
    if (anisotropy && isTile) {
      gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  return texture;
}

export type Target = {
  frame: WebGLFramebuffer;
  texture: WebGLTexture;
  width: number;
  height: number;
};

export function createShadowTarget(gl: Gl, size: number): Target {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_COMPARE_MODE,
    gl.COMPARE_REF_TO_TEXTURE,
  );
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    texture,
    0,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { frame, texture, width: size, height: size };
}

export function createColorTarget(
  gl: Gl,
  width: number,
  height: number,
): Target {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0,
  );
  gl.framebufferRenderbuffer(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.RENDERBUFFER,
    depth,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { frame, texture, width, height };
}

export function deleteTarget(gl: Gl, target: Target) {
  gl.deleteFramebuffer(target.frame);
  gl.deleteTexture(target.texture);
}
