import { createFoliage, type GroundProbe } from "./foliage";
import {
  createColorTarget,
  createShadowTarget,
  deleteTarget,
  loadImage,
  Program,
  uploadCylinder,
  uploadFoliage,
  uploadGrid,
  uploadImage,
  uploadMesh,
  uploadParticles,
  type Drawable,
  type Gl,
  type Target,
} from "./gl";
import {
  LAMPS,
  MAP_HEIGHT,
  MAP_WIDTH,
  METERS_PER_PIXEL,
  toGround,
} from "./layout";
import {
  createRandom,
  identity,
  lookAt,
  multiply,
  normalize,
  orthographic,
  perspective,
  type Mat4,
  type Vec3,
} from "./math";
import type { Palette } from "./palettes";
import { createRabbit, type RabbitPart } from "./rabbit";
import { createDuck, createScenery, createSwanBoat } from "./scenery";
import {
  CITY,
  FOLIAGE,
  GROUND,
  PETAL,
  SHADOW_FOLIAGE,
  SHADOW_SOLID,
  SKY,
  SOLID,
  WATER,
} from "./shaders";

const WIDTH = MAP_WIDTH * METERS_PER_PIXEL;
const DEPTH = MAP_HEIGHT * METERS_PER_PIXEL;
export const WATER_LEVEL = -0.45;
const SHADOW_SIZE = 2048;
const SHADOW_REACH = 34;
const SHADOW_STEP = 5;
const MIRROR_SCALE = 0.45;
const PETAL_COUNT = 420;
const DROP_COUNT = 260;
const NO_CLIP = -1000;
const IMAGES = [
  "ground.png",
  "light.png",
  "foliage.webp",
  "grass.webp",
  "stone.webp",
  "plank.webp",
  "city.webp",
  "citymask.png",
] as const;

export type Scene = {
  eye: Vec3;
  target: Vec3;
  time: number;
  palette: Palette;
  rabbit: Record<RabbitPart, Mat4>;
  rabbitAt: Vec3;
  boats: Mat4[];
  ducks: Mat4[];
};

type Camera = {
  view: Mat4;
  eye: Vec3;
  right: Vec3;
  up: Vec3;
  forward: Vec3;
};

function createCamera(
  eye: Vec3,
  target: Vec3,
  fov: number,
  aspect: number,
): Camera {
  const look = lookAt(eye, target);
  const height = Math.tan(fov / 2);
  const width = height * aspect;
  return {
    view: multiply(perspective(fov, aspect, 0.15, 620), look),
    eye,
    right: [look[0] * width, look[4] * width, look[8] * width],
    up: [look[1] * height, look[5] * height, look[9] * height],
    forward: [-look[2], -look[6], -look[10]],
  };
}

function flipCamera(camera: Camera): Camera {
  const flip = identity();
  flip[5] = -1;
  flip[13] = WATER_LEVEL * 2;
  return {
    view: multiply(camera.view, flip),
    eye: [camera.eye[0], WATER_LEVEL * 2 - camera.eye[1], camera.eye[2]],
    right: [camera.right[0], -camera.right[1], camera.right[2]],
    up: [camera.up[0], -camera.up[1], camera.up[2]],
    forward: [camera.forward[0], -camera.forward[1], camera.forward[2]],
  };
}

function createSeeds(count: number, seed: number): Float32Array {
  const random = createRandom(seed);
  return Float32Array.from({ length: count * 4 }, random);
}

function readShape(image: ImageBitmap): GroundProbe {
  const { width, height } = image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("화면을 그릴 수 없습니다.");
  }
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  return (x, z) => {
    const px = Math.floor((x / WIDTH + 0.5) * width);
    const py = Math.floor((z / DEPTH + 0.5) * height);
    if (px < 0 || py < 0 || px >= width || py >= height) {
      return { path: 4, lake: 4, deck: 4 };
    }
    const at = (py * width + px) * 4;
    const decode = (channel: number) => (data[at + channel] - 128) * 0.03;
    return { path: decode(0), lake: decode(1), deck: decode(2) };
  };
}

export async function createRenderer(gl: Gl, assetPath: string) {
  const images = await Promise.all(
    IMAGES.map((name) => loadImage(`${assetPath}/${name}`)),
  );
  const [
    shapeImage,
    lampImage,
    atlasImage,
    grassImage,
    stoneImage,
    plankImage,
    cityImage,
    maskImage,
  ] = images;
  const probe = readShape(shapeImage);

  const programs = {
    solid: new Program(gl, SOLID),
    foliage: new Program(gl, FOLIAGE),
    shadowSolid: new Program(gl, SHADOW_SOLID),
    shadowFoliage: new Program(gl, SHADOW_FOLIAGE),
    ground: new Program(gl, GROUND),
    water: new Program(gl, WATER),
    sky: new Program(gl, SKY),
    city: new Program(gl, CITY),
    petal: new Program(gl, PETAL),
  };
  const textures = {
    shape: uploadImage(gl, shapeImage, { hasMips: false }),
    lamp: uploadImage(gl, lampImage, { hasMips: false }),
    atlas: uploadImage(gl, atlasImage),
    grass: uploadImage(gl, grassImage, { isTile: true }),
    stone: uploadImage(gl, stoneImage, { isTile: true }),
    plank: uploadImage(gl, plankImage, { isTile: true }),
    city: uploadImage(gl, cityImage, { isTile: true }),
    cityMask: uploadImage(gl, maskImage, { isTile: true }),
  };
  images.forEach((image) => image.close());

  const { foliage, trunks, reflectedCount } = createFoliage(probe);
  const rabbitData = createRabbit();
  const parts = Object.keys(rabbitData) as RabbitPart[];
  const drawables = {
    scenery: uploadMesh(gl, createScenery()),
    trunks: uploadMesh(gl, trunks),
    foliage: uploadFoliage(gl, foliage),
    boat: uploadMesh(gl, createSwanBoat()),
    duck: uploadMesh(gl, createDuck()),
    ground: uploadGrid(gl, WIDTH, DEPTH),
    city: uploadCylinder(gl, 250, -6, 58, 2),
    petals: uploadParticles(gl, createSeeds(PETAL_COUNT, 5)),
    drops: uploadParticles(gl, createSeeds(DROP_COUNT, 9)),
    halos: uploadParticles(
      gl,
      new Float32Array(
        LAMPS.flatMap((lamp) => {
          const { x, z } = toGround(lamp);
          return [x, 3.62, z, 0];
        }),
      ),
    ),
  };
  const rabbit = Object.fromEntries(
    parts.map((part) => [part, uploadMesh(gl, rabbitData[part])]),
  ) as Record<RabbitPart, Drawable>;
  const emptyArray = gl.createVertexArray();

  const shadow = createShadowTarget(gl, SHADOW_SIZE);
  let mirror: Target | null = null;
  let shadowView = identity();
  let shadowKey = "";

  const draw = ({ array, count }: Drawable) => {
    gl.bindVertexArray(array);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
  };

  const renderShadow = ({ palette, rabbitAt }: Scene) => {
    const centerX = Math.round(rabbitAt[0] / SHADOW_STEP) * SHADOW_STEP;
    const centerZ = Math.round(rabbitAt[2] / SHADOW_STEP) * SHADOW_STEP;
    const key = `${centerX}/${centerZ}/${palette.sun.join()}`;
    if (key === shadowKey) {
      return;
    }
    shadowKey = key;
    const sun = normalize(palette.sun);
    const center: Vec3 = [centerX, 0, centerZ];
    const eye: Vec3 = [
      center[0] + sun[0] * 70,
      center[1] + sun[1] * 70,
      center[2] + sun[2] * 70,
    ];
    shadowView = multiply(
      orthographic(SHADOW_REACH, 1, 140),
      lookAt(eye, center),
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.frame);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2, 4);
    programs.shadowSolid.use();
    programs.shadowSolid.set({ uView: shadowView });
    draw(drawables.scenery);
    draw(drawables.trunks);
    programs.shadowFoliage.use();
    programs.shadowFoliage.set({ uView: shadowView });
    programs.shadowFoliage.bind("uAtlas", 0, textures.atlas);
    draw(drawables.foliage);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  };

  const renderWorld = (camera: Camera, scene: Scene, isMirror: boolean) => {
    const { palette, time, rabbitAt } = scene;
    const shared = {
      uView: camera.view,
      uEye: camera.eye,
      uTime: time,
      uSun: normalize(palette.sun),
      uLight: palette.light,
      uAmbientSky: palette.ambientSky,
      uAmbientGround: palette.ambientGround,
      uFog: palette.fog,
      uHorizon: palette.horizon,
      uNight: palette.night,
      uClipY: isMirror ? WATER_LEVEL : NO_CLIP,
      uHero: [...rabbitAt, 0.62],
      uShadowView: shadowView,
      uRight: camera.right,
      uUp: camera.up,
      uForward: camera.forward,
    };
    const begin = (program: Program) => {
      program.use();
      program.set(shared);
      program.bind("uShadow", 0, shadow.texture);
      program.bind("uLamp", 1, textures.lamp);
      program.bind("uAtlas", 2, textures.atlas);
    };

    gl.disable(gl.BLEND);
    begin(programs.solid);
    programs.solid.set({ uModel: identity(), uFur: 0 });
    draw(drawables.scenery);
    draw(drawables.trunks);
    [
      [drawables.boat, scene.boats] as const,
      [drawables.duck, scene.ducks] as const,
    ].forEach(([drawable, models]) =>
      models.forEach((model) => {
        programs.solid.set({ uModel: model });
        draw(drawable);
      }),
    );
    programs.solid.set({ uFur: 1, uHero: [0, -50, 0, 0.1] });
    parts.forEach((part) => {
      programs.solid.set({ uModel: scene.rabbit[part] });
      draw(rabbit[part]);
    });

    begin(programs.foliage);
    draw(
      isMirror
        ? { ...drawables.foliage, count: reflectedCount }
        : drawables.foliage,
    );

    if (!isMirror) {
      begin(programs.ground);
      programs.ground.bind("uShape", 3, textures.shape);
      programs.ground.bind("uGrass", 4, textures.grass);
      programs.ground.bind("uStone", 5, textures.stone);
      programs.ground.bind("uPlank", 6, textures.plank);
      draw(drawables.ground);
    }

    begin(programs.city);
    programs.city.bind("uCity", 3, textures.city);
    programs.city.bind("uCityMask", 4, textures.cityMask);
    draw(drawables.city);

    programs.sky.use();
    programs.sky.set({
      ...shared,
      uZenith: palette.zenith,
      uGlow: palette.glow,
      uCloud: palette.cloud,
    });
    gl.depthFunc(gl.LEQUAL);
    gl.bindVertexArray(emptyArray);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LESS);

    if (isMirror || !mirror) {
      return;
    }
    begin(programs.water);
    programs.water.set({
      uLevel: WATER_LEVEL,
      uSize: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      uWater: palette.water,
      uDeep: palette.deepWater,
    });
    programs.water.bind("uShape", 3, textures.shape);
    programs.water.bind("uMirror", 4, mirror.texture);
    draw(drawables.ground);

    begin(programs.petal);
    programs.petal.set({ uMode: 0 });
    gl.bindVertexArray(drawables.petals.array);
    gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0, PETAL_COUNT);
    const right = normalize(camera.right);
    const up = normalize(camera.up);
    programs.petal.set({ uMode: 1, uRight: right, uUp: up });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(drawables.drops.array);
    gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0, DROP_COUNT);
    if (palette.night > 0) {
      programs.petal.set({ uMode: 2 });
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.bindVertexArray(drawables.halos.array);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        6,
        gl.UNSIGNED_INT,
        0,
        LAMPS.length,
      );
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  const resizeMirror = (width: number, height: number) => {
    const mirrorWidth = Math.max(Math.round(width * MIRROR_SCALE), 1);
    const mirrorHeight = Math.max(Math.round(height * MIRROR_SCALE), 1);
    if (mirror?.width === mirrorWidth && mirror.height === mirrorHeight) {
      return mirror;
    }
    if (mirror) {
      deleteTarget(gl, mirror);
    }
    mirror = createColorTarget(gl, mirrorWidth, mirrorHeight);
    return mirror;
  };

  return {
    probe,
    render(scene: Scene) {
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const aspect = width / height;
      const fov = aspect < 0.8 ? 1.12 : 0.92;
      const camera = createCamera(scene.eye, scene.target, fov, aspect);

      gl.enable(gl.DEPTH_TEST);
      renderShadow(scene);

      const target = resizeMirror(width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
      gl.viewport(0, 0, target.width, target.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      renderWorld(flipCamera(camera), scene, true);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      renderWorld(camera, scene, false);
    },
  };
}

export type Renderer = Awaited<ReturnType<typeof createRenderer>>;
