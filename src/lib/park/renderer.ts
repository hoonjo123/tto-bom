import { createBalloonMesh, createRope } from "./balloon";
import { createBird, createCar, createCity, createWheel } from "./city";
import { createSight, getNearestGap, type Chunk, type Sight } from "./chunks";
import type { Quality } from "./quality";
import { createTower } from "./tower";
import { createFoliage, type GroundProbe } from "./foliage";
import {
  createColorTarget,
  createShadowTarget,
  createSpriteBatch,
  deleteTarget,
  loadImage,
  Program,
  uploadBlades,
  uploadChunks,
  uploadCylinder,
  uploadFoliage,
  uploadGrid,
  uploadImage,
  uploadMesh,
  uploadParticles,
  uploadSkin,
  type ChunkedDrawable,
  type Drawable,
  type Gl,
  type Skin,
  type Target,
} from "./gl";
import {
  LAMPS,
  MAP_HEIGHT,
  MAP_WIDTH,
  METERS_PER_PIXEL,
  PICNIC,
  toGround,
  WATER_LEVEL,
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
import type { Sprite } from "./family";
import { LOOKS, type LookName } from "./looks";
import { createRabbitSkin } from "./rabbitSkin";
import {
  createDuck,
  createProps,
  createScenery,
  createSwanBoat,
  type PropName,
} from "./scenery";
import {
  BLADES,
  CITY,
  FOLIAGE,
  GROUND,
  PETAL,
  SHADOW_FOLIAGE,
  SHADOW_SOLID,
  SKIN,
  SKY,
  SOLID,
  TOWN,
  WATER,
} from "./shaders";

const WIDTH = MAP_WIDTH * METERS_PER_PIXEL;
const DEPTH = MAP_HEIGHT * METERS_PER_PIXEL;
const SHADOW_SIZE = 2048;
const SHADOW_REACH = 34;
const PARK_REACH = 92;
const HIGH_PLACE = 13;
const HAZE = { low: 0.0085, high: 0.0015 };
const FAR = 1900;
const SHADOW_STEP = 5;
const CHUNK_SIZE = 14;
const TOWN_CHUNK_SIZE = 70;
const LAKE_CELL = 10;
const MAX_BLADES = 15000;
const CAST_SIGHT = 24;
const HERO_FUR_SIGHT = 16;
const NEIGHBOR_FUR_SIGHT = 8;
const ALWAYS = 10000;
const PETAL_COUNT = 420;
const DROP_COUNT = 260;
const NO_CLIP = -1000;
const NO_HERO = [0, -50, 0, 0.1];
const RESIDENT_DETAIL = 0.52;
const RESIDENT_SIGHT = 78;
const MIRROR_SIGHT = 42;
const SOLID_FADE = 3.6;
const RESIDENT_FADE = 4.7;
const DECK_FADE = 2;
const PROP_FADE = 1.4;
const SPRITE_LIMIT = 96;
const SPRITE_MODES = {
  shadows: 3,
  hearts: 4,
  bubbles: 5,
  steam: 6,
  sparkles: 7,
} as const;
const IMAGES = [
  "ground.png",
  "light.png",
  "foliage.webp",
  "grass.webp",
  "stone.webp",
  "plank.webp",
  "stone_n.webp",
  "city.webp",
  "citymask.png",
] as const;

export type Scene = {
  eye: Vec3;
  target: Vec3;
  time: number;
  palette: Palette;
  rush: number;
  rabbits: { look: LookName; at: Vec3; bones: Float32Array }[];
  hero: { at: Vec3; radius: number };
  height: number;
  sightline: [number, number, number, number];
  boats: Mat4[];
  wakes: number[];
  ducks: Mat4[];
  balloon: Mat4;
  rope: Mat4;
  wheel: Mat4;
  cars: Mat4[];
  birds: Mat4[];
  props: { name: PropName; model: Mat4 }[];
  feathers: Mat4[];
  sprites: Record<keyof typeof SPRITE_MODES, Sprite[]>;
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
    view: multiply(perspective(fov, aspect, 0.15, FAR), look),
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

function isInSight(camera: Camera, [x, y, z]: Vec3, sight: number): boolean {
  const { view, eye } = camera;
  if (Math.hypot(x - eye[0], z - eye[2]) > sight) {
    return false;
  }
  const depth = view[3] * x + view[7] * (y + 1) + view[11] * z + view[15];
  const across = view[0] * x + view[4] * (y + 1) + view[8] * z + view[12];
  return depth > -1.5 && Math.abs(across) < depth + 3.5;
}

function getFurLayers(
  look: LookName,
  at: Vec3,
  eye: Vec3,
  { furLayers, neighborFurLayers }: Quality,
): number {
  const gap = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
  const isHero = look === "tomi";
  const sight = isHero ? HERO_FUR_SIGHT : NEIGHBOR_FUR_SIGHT;
  const layers = isHero ? furLayers : neighborFurLayers;
  return gap < sight ? Math.ceil(layers * Math.min(1, 1.5 - gap / sight)) : 0;
}

function createSeeds(count: number, seed: number): Float32Array {
  const random = createRandom(seed);
  return Float32Array.from({ length: count * 4 }, random);
}

function findLake(probe: GroundProbe): Vec3[] {
  const steps = [0, 0.25, 0.5, 0.75, 1].map((step) => step * LAKE_CELL);
  const cells: Vec3[] = [];
  for (let x = -WIDTH / 2; x < WIDTH / 2; x += LAKE_CELL) {
    for (let z = -DEPTH / 2; z < DEPTH / 2; z += LAKE_CELL) {
      if (
        steps.some((a) => steps.some((b) => probe(x + a, z + b).lake < 0.2))
      ) {
        cells.push([x + LAKE_CELL / 2, 0, z + LAKE_CELL / 2]);
      }
    }
  }
  return cells;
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
    reliefImage,
    cityImage,
    maskImage,
  ] = images;
  const probe = readShape(shapeImage);
  const lake = findLake(probe);

  const programs = {
    solid: new Program(gl, SOLID),
    town: new Program(gl, TOWN),
    skin: new Program(gl, SKIN),
    foliage: new Program(gl, FOLIAGE),
    shadowSolid: new Program(gl, SHADOW_SOLID),
    shadowFoliage: new Program(gl, SHADOW_FOLIAGE),
    ground: new Program(gl, GROUND),
    water: new Program(gl, WATER),
    sky: new Program(gl, SKY),
    city: new Program(gl, CITY),
    petal: new Program(gl, PETAL),
    blades: new Program(gl, BLADES),
  };
  const textures = {
    shape: uploadImage(gl, shapeImage, { hasMips: false }),
    lamp: uploadImage(gl, lampImage, { hasMips: false }),
    atlas: uploadImage(gl, atlasImage),
    grass: uploadImage(gl, grassImage, { isTile: true }),
    stone: uploadImage(gl, stoneImage, { isTile: true }),
    plank: uploadImage(gl, plankImage, { isTile: true }),
    relief: uploadImage(gl, reliefImage, { isTile: true }),
    city: uploadImage(gl, cityImage, { isTile: true }),
    cityMask: uploadImage(gl, maskImage, { isTile: true }),
  };
  images.forEach((image) => image.close());

  const { foliage, trunks, trees, meadow } = createFoliage(probe);
  const city = createCity();
  const drawables = {
    scenery: uploadChunks(gl, createScenery(), CHUNK_SIZE),
    trunks: uploadChunks(gl, trunks, CHUNK_SIZE),
    foliage: uploadFoliage(gl, foliage),
    boat: uploadMesh(gl, createSwanBoat()),
    duck: uploadMesh(gl, createDuck()),
    balloon: uploadMesh(gl, createBalloonMesh()),
    rope: uploadMesh(gl, createRope()),
    town: uploadChunks(gl, city.town, TOWN_CHUNK_SIZE),
    tower: uploadMesh(gl, createTower()),
    plants: uploadMesh(gl, city.plants),
    wheel: uploadMesh(gl, createWheel()),
    car: uploadMesh(gl, createCar()),
    bird: uploadMesh(gl, createBird()),
    ground: uploadGrid(gl, WIDTH, DEPTH),
    city: uploadCylinder(gl, 620, -15, 143, 2),
    petals: uploadParticles(gl, createSeeds(PETAL_COUNT, 5)),
    blades: uploadBlades(gl, createSeeds(MAX_BLADES, 13)),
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
  const skins = Object.fromEntries(
    Object.entries(LOOKS).map(([name, look]) => [
      name,
      uploadSkin(
        gl,
        createRabbitSkin(look, name === "tomi" ? 1 : RESIDENT_DETAIL),
      ),
    ]),
  ) as Record<LookName, Skin>;
  const props = Object.fromEntries(
    Object.entries(createProps()).map(([name, mesh]) => [
      name,
      uploadMesh(gl, mesh),
    ]),
  ) as Record<PropName, Drawable>;
  const drawSprites = createSpriteBatch(gl, SPRITE_LIMIT);
  const emptyArray = gl.createVertexArray();

  const multiDraw = gl.getExtension("WEBGL_multi_draw");
  const shadow = createShadowTarget(gl, SHADOW_SIZE);
  let mirror: Target | null = null;
  let shadowView = identity();
  let shadowKey = "";
  let screenView = identity();
  let mirrorAge = Infinity;
  let isLakeSeen = true;

  const draw = ({ array, count }: Drawable) => {
    gl.bindVertexArray(array);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
  };

  const drawChunks = ({ array }: Drawable, chunks: Chunk[]) => {
    gl.bindVertexArray(array);
    if (multiDraw) {
      multiDraw.multiDrawElementsWEBGL(
        gl.TRIANGLES,
        Int32Array.from(chunks, ({ count }) => count),
        0,
        gl.UNSIGNED_INT,
        Int32Array.from(chunks, ({ first }) => first * 4),
        0,
        chunks.length,
      );
      return;
    }
    chunks.forEach(({ first, count }) =>
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4),
    );
  };

  const drawSeen = (drawable: ChunkedDrawable, canSee: Sight) =>
    drawChunks(
      drawable,
      drawable.chunks.filter(({ center, radius }) => canSee(center, radius)),
    );

  const sortSeen = (
    chunks: Chunk[],
    canSee: Sight,
    eye: Vec3,
    reach = Infinity,
  ): Chunk[] =>
    chunks
      .filter(({ center, radius }) => canSee(center, radius))
      .map((chunk) => ({ chunk, gap: getNearestGap(chunk, eye) }))
      .filter(({ gap }) => gap < reach)
      .sort((a, b) => a.gap - b.gap)
      .map(({ chunk }) => chunk);

  const renderShadow = ({ palette, hero, height }: Scene) => {
    const isHigh = height > HIGH_PLACE;
    const reach = isHigh ? PARK_REACH : SHADOW_REACH;
    const centerX = isHigh
      ? 0
      : Math.round(hero.at[0] / SHADOW_STEP) * SHADOW_STEP;
    const centerZ = isHigh
      ? 0
      : Math.round(hero.at[2] / SHADOW_STEP) * SHADOW_STEP;
    const key = `${centerX}/${centerZ}/${reach}/${palette.sun.join()}`;
    if (key === shadowKey) {
      return;
    }
    shadowKey = key;
    const sun = normalize(palette.sun);
    const away = reach * 2.06;
    const center: Vec3 = [centerX, 0, centerZ];
    const eye: Vec3 = [
      center[0] + sun[0] * away,
      center[1] + sun[1] * away,
      center[2] + sun[2] * away,
    ];
    shadowView = multiply(
      orthographic(reach, 1, away * 2),
      lookAt(eye, center),
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.frame);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2, 4);
    programs.shadowSolid.use();
    programs.shadowSolid.set({ uView: shadowView });
    const isLit = createSight(shadowView);
    drawSeen(drawables.scenery, isLit);
    drawSeen(drawables.trunks, isLit);
    programs.shadowFoliage.use();
    programs.shadowFoliage.set({ uView: shadowView });
    programs.shadowFoliage.bind("uAtlas", 0, textures.atlas);
    drawChunks(
      drawables.foliage,
      trees.filter(({ center, radius }) => isLit(center, radius)),
    );
    gl.disable(gl.POLYGON_OFFSET_FILL);
  };

  const drawCastShadows = (camera: Camera, { rabbits, hero }: Scene) => {
    const { skin } = programs;
    skin.use();
    skin.set({ uFlatten: 1, uLayer: 0, uFade: 0 });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL, 0, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    rabbits.forEach(({ look, at, bones }) => {
      const ground = look === "tomi" ? hero.at[1] : 0;
      if (ground >= 0 && isInSight(camera, at, CAST_SIGHT)) {
        skin.set({ uBones: bones, uGround: ground });
        draw(skins[look]);
      }
    });
    gl.disable(gl.STENCIL_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  const drawFur = (camera: Camera, scene: Scene, quality: Quality) => {
    const { skin } = programs;
    skin.set({ uHero: NO_HERO, uFlatten: 0, uIsFurry: 1 });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    scene.rabbits.forEach(({ look, at, bones }) => {
      const layers = getFurLayers(look, at, camera.eye, quality);
      if (layers < 1 || !isInSight(camera, at, HERO_FUR_SIGHT)) {
        return;
      }
      const { array, furCount } = skins[look];
      skin.set({ uBones: bones, uFade: look === "tomi" ? 0 : RESIDENT_FADE });
      gl.bindVertexArray(array);
      for (let layer = 1; layer <= layers; layer += 1) {
        skin.set({ uLayer: layer / layers });
        gl.drawElements(gl.TRIANGLES, furCount, gl.UNSIGNED_INT, 0);
      }
    });
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  const drawBlades = (camera: Camera, { bladeCount, bladeReach }: Quality) => {
    const { x, z } = toGround(PICNIC);
    const [aheadX, , aheadZ] = normalize([
      camera.forward[0],
      0,
      camera.forward[2],
    ]);
    const gap = bladeReach * 0.85;
    programs.blades.set({
      uReach: bladeReach,
      uBare: [x, z, 2.1],
      uMiddle: [camera.eye[0] + aheadX * gap, 0, camera.eye[2] + aheadZ * gap],
    });
    programs.blades.bind("uShape", 3, textures.shape);
    programs.blades.bind("uGrass", 4, textures.grass);
    gl.bindVertexArray(drawables.blades.array);
    gl.drawElementsInstanced(
      gl.TRIANGLES,
      drawables.blades.count,
      gl.UNSIGNED_INT,
      0,
      bladeCount,
    );
  };

  const renderWorld = (
    camera: Camera,
    scene: Scene,
    quality: Quality,
    isMirror: boolean,
  ) => {
    const { palette, time, hero, height } = scene;
    const canSee = createSight(camera.view);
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
      uExposure: palette.exposure,
      uDetail: quality.hasDetail && !isMirror ? 1 : 0,
      uSightline: scene.sightline,
      uHaze:
        HAZE.low +
        (HAZE.high - HAZE.low) *
          Math.min(Math.max(scene.height - 4, 0) / 20, 1),
      uClipY: isMirror ? WATER_LEVEL : NO_CLIP,
      uHero: [...hero.at, hero.radius],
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
    programs.solid.set({
      uModel: identity(),
      uBark: 1,
      uFeather: 0,
      uFade: SOLID_FADE,
      uShine: 0,
    });
    drawSeen(drawables.trunks, canSee);
    programs.solid.set({ uBark: 0 });
    drawSeen(drawables.scenery, canSee);
    [
      [drawables.boat, scene.boats] as const,
      [drawables.duck, scene.ducks] as const,
      [drawables.rope, [scene.rope]] as const,
      [drawables.wheel, height > 0 ? [scene.wheel] : []] as const,
      [drawables.car, isMirror ? [] : scene.cars] as const,
      [drawables.bird, scene.birds] as const,
    ].forEach(([drawable, models]) =>
      models.forEach((model) => {
        programs.solid.set({ uModel: model });
        draw(drawable);
      }),
    );
    programs.solid.set({ uModel: scene.balloon, uShine: 0.26 });
    draw(drawables.balloon);
    programs.solid.set({ uShine: 0 });
    programs.solid.set({ uFade: PROP_FADE });
    scene.props.forEach(({ name, model }) => {
      programs.solid.set({ uModel: model });
      draw(props[name]);
    });
    if (scene.feathers.length > 0) {
      programs.solid.set({ uFeather: 1 });
      gl.bindVertexArray(props.feather.array);
      scene.feathers.forEach((model) => {
        programs.solid.set({ uModel: model });
        gl.drawElements(gl.TRIANGLES, props.feather.count, gl.UNSIGNED_INT, 0);
      });
      programs.solid.set({ uFeather: 0 });
    }

    begin(programs.skin);
    programs.skin.set({ uHero: NO_HERO, uLayer: 0, uFlatten: 0 });
    const sight = isMirror ? MIRROR_SIGHT : RESIDENT_SIGHT;
    scene.rabbits.forEach(({ look, at, bones }) => {
      if (isInSight(camera, at, sight)) {
        const layers = getFurLayers(look, at, camera.eye, quality);
        programs.skin.set({
          uIsFurry: !isMirror && layers > 0 ? 1 : 0,
          uBones: bones,
          uFade: look === "tomi" ? 0 : height > 0 ? DECK_FADE : RESIDENT_FADE,
        });
        draw(skins[look]);
      }
    });

    begin(programs.foliage);
    programs.foliage.set({ uReach: ALWAYS });
    drawChunks(drawables.foliage, sortSeen(trees, canSee, camera.eye));
    if (!isMirror) {
      const reach = quality.meadowReach * (height > HIGH_PLACE ? 2.5 : 1);
      programs.foliage.set({ uReach: reach });
      drawChunks(
        drawables.foliage,
        sortSeen(meadow, canSee, camera.eye, reach),
      );
    }

    if (!isMirror) {
      begin(programs.ground);
      programs.ground.bind("uShape", 3, textures.shape);
      programs.ground.bind("uGrass", 4, textures.grass);
      programs.ground.bind("uStone", 5, textures.stone);
      programs.ground.bind("uPlank", 6, textures.plank);
      programs.ground.bind("uRelief", 7, textures.relief);
      draw(drawables.ground);
      if (quality.hasCastShadows && height === 0) {
        drawCastShadows(camera, scene);
      }
      if (quality.bladeCount > 0 && height < 5) {
        begin(programs.blades);
        drawBlades(camera, quality);
      }
    }

    begin(programs.town);
    programs.town.set({
      uWater: palette.water,
      uDeep: palette.deepWater,
      uZenith: palette.zenith,
    });
    draw(drawables.tower);
    if (!isMirror) {
      drawSeen(drawables.town, canSee);
      if (height > 0) {
        draw(drawables.plants);
      }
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
      uBoats: scene.wakes,
    });
    programs.water.bind("uShape", 3, textures.shape);
    programs.water.bind("uMirror", 4, mirror.texture);
    if (isLakeSeen) {
      draw(drawables.ground);
    }

    begin(programs.skin);
    drawFur(camera, scene, quality);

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
    (["shadows", "hearts", "bubbles", "steam"] as const).forEach((name) => {
      programs.petal.set({ uMode: SPRITE_MODES[name] });
      drawSprites(scene.sprites[name]);
    });
    programs.petal.set({ uMode: 1 });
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
    programs.petal.set({ uMode: SPRITE_MODES.sparkles });
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    drawSprites(scene.sprites.sparkles);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  const resizeMirror = (width: number, height: number, scale: number) => {
    const mirrorWidth = Math.max(Math.round(width * scale), 1);
    const mirrorHeight = Math.max(Math.round(height * scale), 1);
    if (mirror?.width === mirrorWidth && mirror.height === mirrorHeight) {
      return mirror;
    }
    if (mirror) {
      deleteTarget(gl, mirror);
    }
    mirror = createColorTarget(gl, mirrorWidth, mirrorHeight);
    mirrorAge = Infinity;
    return mirror;
  };

  return {
    probe,
    locate([x, y, z]: Vec3): { x: number; y: number; isAhead: boolean } {
      const m = screenView;
      const across = m[0] * x + m[4] * y + m[8] * z + m[12];
      const up = m[1] * x + m[5] * y + m[9] * z + m[13];
      const depth = m[3] * x + m[7] * y + m[11] * z + m[15];
      const size = Math.max(Math.abs(depth), 0.01);
      return {
        x: 0.5 + across / size / 2,
        y: 0.5 - up / size / 2,
        isAhead: depth > 0.2,
      };
    },
    render(scene: Scene, quality: Quality) {
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const aspect = width / height;
      const fov = (aspect < 0.8 ? 1.12 : 0.92) + scene.rush * 0.13;
      const camera = createCamera(scene.eye, scene.target, fov, aspect);
      screenView = camera.view;

      gl.enable(gl.DEPTH_TEST);
      renderShadow(scene);

      const target = resizeMirror(width, height, quality.mirrorScale);
      const canSee = createSight(camera.view);
      isLakeSeen = lake.some((center) => canSee(center, LAKE_CELL * 0.75));
      mirrorAge += 1;
      if (isLakeSeen && mirrorAge >= quality.mirrorGap) {
        mirrorAge = 0;
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
        gl.viewport(0, 0, target.width, target.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        renderWorld(flipCamera(camera), scene, quality, true);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.clear(
        gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT,
      );
      renderWorld(camera, scene, quality, false);
    },
  };
}

export type Renderer = Awaited<ReturnType<typeof createRenderer>>;
