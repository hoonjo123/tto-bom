import { toGround, type MapPoint } from "./layout";
import {
  clamp,
  compose,
  mix,
  mixAngle,
  rotationX,
  rotationY,
  rotationZ,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import {
  blendPalettes,
  PALETTES,
  type Palette,
  type TimeOfDay,
} from "./palettes";
import { poseRabbit } from "./rabbit";
import { createRenderer, WATER_LEVEL } from "./renderer";
import { createWalker, isInCafe } from "./walker";

const MAX_PIXEL_RATIO = 2;
const MIN_SCALE = 0.5;
const SLOW_FRAME = 1 / 38;
const CHECK_FRAMES = 45;
const TIME_BLEND_SECONDS = 1.8;
const FOLLOW_DELAY = 1.6;
const PITCH = { start: 0.2, min: 0.03, max: 0.85 };
const DISTANCE = 5.6;
const SITTING_DISTANCE = 6.6;
const CLOSEST = 1.6;

const BOATS: {
  at: MapPoint;
  radius: MapPoint;
  speed: number;
  start: number;
}[] = [
  { at: [440, 395], radius: [62, 92], speed: 0.034, start: 0.5 },
  { at: [925, 390], radius: [62, 96], speed: -0.03, start: 2.6 },
  { at: [800, 400], radius: [44, 62], speed: 0.042, start: 4.4 },
];

const DUCKS: { at: MapPoint; radius: number; speed: number; start: number }[] =
  [
    { at: [980, 262], radius: 1.8, speed: 0.22, start: 0 },
    { at: [992, 270], radius: 1.6, speed: 0.22, start: 0.7 },
    { at: [550, 320], radius: 2.4, speed: -0.18, start: 2 },
    { at: [380, 270], radius: 2, speed: 0.2, start: 4 },
    { at: [1000, 530], radius: 2.2, speed: -0.2, start: 1 },
  ];

export type ParkStatus = {
  isNearBench: boolean;
  isSitting: boolean;
  isAuto: boolean;
};

type ParkOptions = {
  assetPath: string;
  onStatus: (status: ParkStatus) => void;
  onLost: () => void;
};

function getFloaters(time: number): { boats: Mat4[]; ducks: Mat4[] } {
  const boats = BOATS.map(({ at, radius, speed, start }, index) => {
    const angle = start + time * speed;
    const center = toGround(at);
    const size = [radius[0] * 0.12, radius[1] * 0.12];
    const turn = Math.atan2(
      Math.cos(angle) * size[0] * Math.sign(speed),
      -Math.sin(angle) * size[1] * Math.sign(speed),
    );
    return compose(
      translation(
        center.x + Math.sin(angle) * size[0],
        WATER_LEVEL - 0.08 + Math.sin(time * 0.9 + index) * 0.03,
        center.z + Math.cos(angle) * size[1],
      ),
      rotationY(turn),
      rotationZ(Math.sin(time * 0.8 + index * 2) * 0.025),
    );
  });
  const ducks = DUCKS.map(({ at, radius, speed, start }) => {
    const angle = start + time * speed;
    const center = toGround(at);
    return compose(
      translation(
        center.x + Math.sin(angle) * radius,
        WATER_LEVEL - 0.05 + Math.sin(time * 2 + start) * 0.015,
        center.z + Math.cos(angle) * radius,
      ),
      rotationY(angle + (Math.PI / 2) * Math.sign(speed)),
      rotationX(Math.sin(time * 1.6 + start) * 0.04),
    );
  });
  return { boats, ducks };
}

export async function createPark(
  canvas: HTMLCanvasElement,
  { assetPath, onStatus, onLost }: ParkOptions,
) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!gl) {
    throw new Error("이 브라우저에서는 공원을 열 수 없어요.");
  }
  const renderer = await createRenderer(gl, assetPath);
  const walker = createWalker(renderer.probe);

  const stick = { x: 0, y: 0 };
  const view = {
    yaw: walker.state.turn,
    pitch: PITCH.start,
    distance: DISTANCE,
    idle: 9,
  };
  const focus = { x: walker.state.x, y: 0, z: walker.state.z };
  const status: ParkStatus = {
    isNearBench: false,
    isSitting: false,
    isAuto: false,
  };
  const paint = { from: PALETTES.day, to: PALETTES.day, t: 1 };
  const frames = { count: 0, total: 0, scale: 1 };
  let time = 0;
  let previous = 0;
  let request = 0;
  let isDisposed = false;

  const changeStatus = (next: Partial<ParkStatus>) => {
    const hasChanged = (Object.keys(next) as (keyof ParkStatus)[]).some(
      (key) => status[key] !== next[key],
    );
    if (hasChanged) {
      Object.assign(status, next);
      onStatus({ ...status });
    }
  };

  const getPalette = (): Palette =>
    paint.t >= 1
      ? paint.to
      : blendPalettes(
          paint.from,
          paint.to,
          paint.t * paint.t * (3 - 2 * paint.t),
        );

  const resize = () => {
    const ratio =
      Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO) * frames.scale;
    const width = Math.max(Math.round(canvas.clientWidth * ratio), 1);
    const height = Math.max(Math.round(canvas.clientHeight * ratio), 1);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };

  const tuneScale = (delta: number) => {
    frames.count += 1;
    frames.total += delta;
    if (frames.count < CHECK_FRAMES) {
      return;
    }
    if (frames.total / frames.count > SLOW_FRAME) {
      frames.scale = Math.max(frames.scale * 0.84, MIN_SCALE);
    }
    frames.count = 0;
    frames.total = 0;
  };

  const getRoom = (wanted: number) => {
    let room = wanted;
    while (
      room > CLOSEST &&
      isInCafe(
        focus.x - Math.sin(view.yaw) * room,
        focus.z - Math.cos(view.yaw) * room,
      )
    ) {
      room -= 0.3;
    }
    return room;
  };

  const step = (delta: number) => {
    time += delta;
    view.idle += delta;
    paint.t = Math.min(paint.t + delta / TIME_BLEND_SECONDS, 1);

    const hasStick = Math.hypot(stick.x, stick.y) > 0.12;
    if (hasStick && walker.state.bench) {
      walker.stand();
      changeStatus({ isSitting: false });
    }
    if (hasStick) {
      changeStatus({ isAuto: false });
    }
    const s = Math.sin(view.yaw);
    const c = Math.cos(view.yaw);
    walker.update(
      {
        x: s * stick.y - c * stick.x,
        z: c * stick.y + s * stick.x,
        isAuto: status.isAuto,
      },
      delta,
    );
    changeStatus({ isNearBench: walker.getNearBench() !== null });

    const { state } = walker;
    const isSitting = state.bench !== null;
    const isBackward = stick.y < -0.35;
    if (
      view.idle > FOLLOW_DELAY &&
      (isSitting || (walker.getPace() > 0.1 && !isBackward))
    ) {
      const goal = isSitting
        ? state.turn + 0.42 + Math.sin(time * 0.11) * 0.22
        : state.turn;
      view.yaw = mixAngle(
        view.yaw,
        goal,
        1 - Math.exp(-delta * (isSitting ? 0.9 : 1.1)),
      );
      view.pitch = mix(
        view.pitch,
        isSitting ? 0.16 : PITCH.start,
        1 - Math.exp(-delta * 0.6),
      );
    }
    const room = getRoom(isSitting ? SITTING_DISTANCE : DISTANCE);
    view.distance = mix(
      view.distance,
      room,
      1 - Math.exp(-delta * (room < view.distance ? 8 : 1.5)),
    );
    const follow = 1 - Math.exp(-delta * 7);
    focus.x = mix(focus.x, state.x, follow);
    focus.y = mix(focus.y, walker.getHeight(), follow);
    focus.z = mix(focus.z, state.z, follow);
  };

  const draw = () => {
    const { state } = walker;
    const height = walker.getHeight();
    const flat = Math.cos(view.pitch) * view.distance;
    const target: Vec3 = [focus.x, focus.y + 1.62, focus.z];
    const eye: Vec3 = [
      target[0] - Math.sin(view.yaw) * flat,
      Math.max(target[1] + Math.sin(view.pitch) * view.distance, 0.5),
      target[2] - Math.cos(view.yaw) * flat,
    ];
    renderer.render({
      eye,
      target,
      time,
      palette: getPalette(),
      rabbit: poseRabbit({
        position: [state.x, height, state.z],
        turn: state.turn,
        stride: state.stride,
        speed: walker.getPace(),
        sitting: state.sitting,
        time,
      }),
      rabbitAt: [state.x, height, state.z],
      ...getFloaters(time),
    });
  };

  const tick = (now: number) => {
    request = requestAnimationFrame(tick);
    const gap = (now - previous) / 1000;
    previous = now;
    if (gap > 0 && gap < 0.5) {
      tuneScale(gap);
    }
    resize();
    step(clamp(gap, 0, 0.05));
    draw();
  };

  const start = () => {
    if (!request && !isDisposed) {
      previous = performance.now();
      request = requestAnimationFrame(tick);
    }
  };

  const stop = () => {
    cancelAnimationFrame(request);
    request = 0;
  };

  const handleVisibility = () => (document.hidden ? stop() : start());

  const handleLost = (event: Event) => {
    event.preventDefault();
    stop();
    if (!isDisposed) {
      onLost();
    }
  };

  document.addEventListener("visibilitychange", handleVisibility);
  canvas.addEventListener("webglcontextlost", handleLost);

  return {
    start,
    setStick(x: number, y: number) {
      stick.x = x;
      stick.y = y;
    },
    rotate(dx: number, dy: number) {
      view.yaw -= dx * 0.0062;
      view.pitch = clamp(view.pitch + dy * 0.0042, PITCH.min, PITCH.max);
      view.idle = 0;
    },
    setTime(next: TimeOfDay) {
      const isRunning = request !== 0;
      paint.from = isRunning ? getPalette() : PALETTES[next];
      paint.to = PALETTES[next];
      paint.t = isRunning ? 0 : 1;
    },
    setAuto(isAuto: boolean) {
      if (isAuto && walker.state.bench) {
        walker.stand();
      }
      view.idle = FOLLOW_DELAY;
      changeStatus(isAuto ? { isAuto, isSitting: false } : { isAuto });
    },
    toggleSit() {
      if (walker.state.bench) {
        walker.stand();
        changeStatus({ isSitting: false });
        return;
      }
      const bench = walker.getNearBench();
      if (bench) {
        walker.sit(bench);
        view.idle = FOLLOW_DELAY;
        changeStatus({ isSitting: true, isAuto: false });
      }
    },
    dispose() {
      isDisposed = true;
      stop();
      document.removeEventListener("visibilitychange", handleVisibility);
      canvas.removeEventListener("webglcontextlost", handleLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

export type Park = Awaited<ReturnType<typeof createPark>>;
