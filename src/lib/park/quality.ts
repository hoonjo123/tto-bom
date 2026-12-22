export type Quality = {
  pixelLimit: number;
  pixelRatio: number;
  meadowReach: number;
  bladeCount: number;
  bladeReach: number;
  furLayers: number;
  neighborFurLayers: number;
  mirrorScale: number;
  mirrorGap: number;
  hasDetail: boolean;
  hasCastShadows: boolean;
};

const QUALITIES: Quality[] = [
  {
    pixelLimit: 2_600_000,
    pixelRatio: 2,
    meadowReach: 62,
    bladeCount: 15000,
    bladeReach: 11,
    furLayers: 18,
    neighborFurLayers: 8,
    mirrorScale: 0.5,
    mirrorGap: 1,
    hasDetail: true,
    hasCastShadows: true,
  },
  {
    pixelLimit: 1_100_000,
    pixelRatio: 1.5,
    meadowReach: 40,
    bladeCount: 3500,
    bladeReach: 7,
    furLayers: 8,
    neighborFurLayers: 0,
    mirrorScale: 0.35,
    mirrorGap: 2,
    hasDetail: true,
    hasCastShadows: true,
  },
  {
    pixelLimit: 800_000,
    pixelRatio: 1,
    meadowReach: 26,
    bladeCount: 0,
    bladeReach: 0,
    furLayers: 0,
    neighborFurLayers: 0,
    mirrorScale: 0.3,
    mirrorGap: 3,
    hasDetail: false,
    hasCastShadows: false,
  },
];

const LOWEST = QUALITIES.length - 1;
const STORAGE_KEY = "ttobom:park-quality";
const WARM_UP_SECONDS = 1.5;
const CHECK_FRAMES = 40;
const HURRY_FRAMES = 10;
const SLOW_FRAME = 1 / 42;
const HEAVY_FRAME = 1 / 18;
const LOCKED_FRAME = 1 / 27;
const LEAST_GAIN = 0.92;
const SCALE_STEP = 0.82;
const MIN_SCALE = 0.5;
const SLOW_GPUS =
  /swiftshader|llvmpipe|basic render|\bhd graphics|mali-[gt][1-6]\d\b|adreno[^\d]*[3-5]\d\d/i;
const MODEST_GPUS = /intel|vega|radeon\(tm\) graphics/i;

type Setting = { level: number; scale: number };

function readGpuName(): string {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) {
    return "";
  }
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return String(name);
}

function guessLevel(): number {
  const name = readGpuName();
  if (SLOW_GPUS.test(name)) {
    return LOWEST;
  }
  return MODEST_GPUS.test(name) ? 1 : 0;
}

function readLevel(): number {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null
      ? guessLevel()
      : Math.min(Math.max(Number(saved) || 0, 0), LOWEST);
  } catch {
    return guessLevel();
  }
}

function saveLevel(level: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(level));
  } catch {
    return;
  }
}

export function createQualityTuner() {
  let setting: Setting = { level: readLevel(), scale: 1 };
  let last: { setting: Setting; average: number } | null = null;
  let isSettled = false;
  let seconds = 0;
  let frames = 0;
  let total = 0;

  const lower = ({ level, scale }: Setting, average: number): Setting => {
    if (level < LOWEST) {
      return { level: average > HEAVY_FRAME ? LOWEST : level + 1, scale };
    }
    return { level, scale: Math.max(scale * SCALE_STEP, MIN_SCALE) };
  };

  const check = (average: number) => {
    const isLocked =
      last !== null &&
      average < LOCKED_FRAME &&
      average > last.average * LEAST_GAIN;
    if (last && isLocked) {
      setting = last.setting;
      isSettled = true;
    } else if (average > SLOW_FRAME) {
      last = { setting, average };
      setting = lower(setting, average);
    } else {
      last = null;
    }
    saveLevel(setting.level);
  };

  return {
    get: (): Quality => QUALITIES[setting.level],
    isSmoothEdged: () => setting.level < LOWEST,
    getPixelRatio(width: number, height: number): number {
      const { pixelLimit, pixelRatio } = QUALITIES[setting.level];
      const fitting = Math.sqrt(pixelLimit / Math.max(width * height, 1));
      const ratio = Math.min(window.devicePixelRatio || 1, pixelRatio, fitting);
      return ratio * setting.scale;
    },
    watch(delta: number) {
      seconds += delta;
      if (isSettled || seconds < WARM_UP_SECONDS) {
        return;
      }
      frames += 1;
      total += delta;
      const average = total / frames;
      const isHeavy = frames >= HURRY_FRAMES && average > HEAVY_FRAME;
      if (isHeavy || frames >= CHECK_FRAMES) {
        check(average);
        frames = 0;
        total = 0;
      }
    },
  };
}
