import { createBoat, MOORING } from "./boat";
import { createCameraman, type Shot } from "./camera";
import { getCup, getSipPose, getSteam, type Drink } from "./coffee";
import { createFamily, getSeat, type FamilyScene, type Sprite } from "./family";
import {
  getBoatHeight,
  getResidentBoats,
  placeBoat,
  placeDucks,
} from "./floaters";
import { DOCK, PLAZA, toGround } from "./layout";
import { clamp, mix, translation, type Vec3 } from "./math";
import {
  blendPalettes,
  PALETTES,
  type Palette,
  type TimeOfDay,
} from "./palettes";
import { poseRabbit, type RabbitMotion } from "./rabbit";
import { createRenderer, type Scene } from "./renderer";
import { createRoute, createWalker, isInCafe } from "./walker";
import { createWish } from "./wish";

const MAX_PIXEL_RATIO = 2;
const MIN_SCALE = 0.5;
const SLOW_FRAME = 1 / 38;
const CHECK_FRAMES = 45;
const TIME_BLEND_SECONDS = 1.8;
const RUN_DELAY = 0.8;
const PLAYER_BOAT = 2;

export type ParkMode = "walking" | "sitting" | "coffee" | "boating" | "wishing";

export type ParkSpot = "boat" | "fountain" | "cafe" | "bench";

export type ParkStatus = {
  mode: ParkMode;
  near: ParkSpot | null;
  isAuto: boolean;
  isRunning: boolean;
  isReturning: boolean;
};

export type ParkSound = "jump" | "coin" | "splash" | "cup";

const START_STATUS: ParkStatus = {
  mode: "walking",
  near: null,
  isAuto: false,
  isRunning: false,
  isReturning: false,
};

type ParkOptions = {
  assetPath: string;
  onStatus: (status: ParkStatus) => void;
  onSound: (sound: ParkSound) => void;
  onLost: () => void;
};

function getShadow([x, y, z]: Vec3, scale: number): Sprite {
  return [x, 0.03, z, 0.62 * scale * clamp(1 - y * 0.5, 0.4, 1)];
}

export async function createPark(
  canvas: HTMLCanvasElement,
  { assetPath, onStatus, onSound, onLost }: ParkOptions,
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
  const route = createRoute();
  const walker = createWalker(renderer.probe, route);
  const boat = createBoat(renderer.probe);
  const wish = createWish();
  const getFamily = createFamily(route);
  const camera = createCameraman(walker.state, isInCafe);

  const stick = { x: 0, y: 0, push: 0 };
  const coffee = { drink: "latte" as Drink, seconds: 0 };
  const status: ParkStatus = { ...START_STATUS };
  const paint = { from: PALETTES.day, to: PALETTES.day, t: 1 };
  const frames = { count: 0, total: 0, scale: 1 };
  let family: FamilyScene = getFamily(0, walker.state, getResidentBoats(0));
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

  const standUp = () => {
    walker.stand();
    changeStatus({ mode: "walking" });
  };

  const findSpot = (): ParkSpot | null => {
    if (status.mode !== "walking" || walker.hasErrand()) {
      return null;
    }
    if (boat.isNear(walker.state)) {
      return "boat";
    }
    if (walker.isNearFountain()) {
      return "fountain";
    }
    if (walker.isNearCafe()) {
      return "cafe";
    }
    return walker.getNearBench() ? "bench" : null;
  };

  const checkRunning = (delta: number) => {
    const strength = Math.hypot(stick.x, stick.y);
    const isPushing =
      strength > 0.82 && stick.y > (status.isRunning ? 0.2 : 0.6);
    stick.push = isPushing ? stick.push + delta : 0;
    changeStatus({
      isRunning: status.mode === "walking" && stick.push > RUN_DELAY,
    });
  };

  const getDirection = () => {
    const s = Math.sin(camera.view.yaw);
    const c = Math.cos(camera.view.yaw);
    return {
      x: s * stick.y - c * stick.x,
      z: c * stick.y + s * stick.x,
      isAuto: status.isAuto,
      isRunning: status.isRunning,
    };
  };

  const leaveBoat = () => {
    boat.state.isAboard = false;
    boat.state.isReturning = false;
    walker.place({ x: DOCK.x, z: DOCK.to - 2.6 }, Math.PI);
    camera.view.pitch = 0.5;
    changeStatus({ mode: "walking", isReturning: false, isAuto: false });
  };

  const getHero = (): Vec3 => {
    const { state } = walker;
    const ground: Vec3 = [state.x, walker.getHeight(), state.z];
    const { boarding } = boat.state;
    if (boarding === 0) {
      return [ground[0], ground[1] + state.rise, ground[2]];
    }
    const { position } = getSeat(
      boat.getPose(),
      getBoatHeight(time, PLAYER_BOAT),
      0,
    );
    return [
      mix(ground[0], position[0], boarding),
      mix(ground[1], position[1], boarding) +
        Math.sin(boarding * Math.PI) * 0.8,
      mix(ground[2], position[2], boarding),
    ];
  };

  const getShot = (): Shot => {
    const { state } = walker;
    switch (status.mode) {
      case "sitting":
        return {
          turn: state.turn + 0.42 + Math.sin(time * 0.11) * 0.22,
          distance: 6.6,
          pitch: 0.16,
          haste: 0.9,
        };
      case "coffee":
        return {
          turn: state.turn + 0.7 + Math.sin(coffee.seconds * 0.12) * 1.7,
          distance: 4.4,
          pitch: 0.08,
          haste: 0.7,
        };
      case "boating":
        return {
          turn:
            boat.state.speed > 0.3 && stick.y > -0.35 ? boat.state.turn : null,
          distance: 8,
          pitch: 0.27,
          haste: 0.8,
        };
      case "wishing":
        return {
          turn: state.turn + 0.26,
          distance: 5.4,
          pitch: 0.2,
          haste: 1.6,
        };
      default:
        return {
          turn: walker.getPace() > 0.1 && stick.y >= -0.35 ? state.turn : null,
          distance: status.isRunning ? 6.5 : 5.6,
          pitch: 0.2,
          haste: status.isRunning ? 1.7 : 1.1,
        };
    }
  };

  const stepWalker = (delta: number) => {
    if (status.mode === "boating") {
      return;
    }
    const isStill = status.mode === "wishing";
    const wasGrounded = walker.state.rise === 0;
    const hadErrand = walker.hasErrand();
    const direction = getDirection();
    walker.update(
      isStill ? { x: 0, z: 0, isAuto: false, isRunning: false } : direction,
      delta,
    );
    if (wasGrounded && walker.state.rise > 0) {
      onSound("jump");
    }
    if (hadErrand && walker.state.seat) {
      coffee.seconds = 0;
      onSound("cup");
      changeStatus({ mode: "coffee" });
    }
    if (!walker.state.seat) {
      walker.makeRoom(
        family.residents
          .filter(({ isWalking }) => isWalking)
          .map(({ motion }) => ({
            x: motion.position[0],
            z: motion.position[2],
          })),
      );
    }
  };

  const step = (delta: number) => {
    time += delta;
    coffee.seconds += delta;
    paint.t = Math.min(paint.t + delta / TIME_BLEND_SECONDS, 1);

    if (Math.hypot(stick.x, stick.y) > 0.12) {
      changeStatus({ isAuto: false });
      if (walker.state.seat) {
        standUp();
      }
    }
    checkRunning(delta);
    stepWalker(delta);

    const isBoating = status.mode === "boating";
    if (isBoating && Math.hypot(stick.x, stick.y) > 0.12) {
      boat.state.isReturning = false;
      changeStatus({ isReturning: false });
    }
    boat.update(getDirection(), time, delta);
    if (isBoating && boat.state.isReturning && boat.isMoored()) {
      leaveBoat();
    }

    const event = wish.update(delta);
    if (event === "thrown") {
      onSound("coin");
    } else if (event === "landed") {
      onSound("splash");
    } else if (event === "ended" && status.mode === "wishing") {
      changeStatus({ mode: "walking" });
    }

    changeStatus({ near: findSpot() });
    family = getFamily(
      time,
      isBoating ? boat.state : walker.state,
      getResidentBoats(time),
    );
    const { state } = walker;
    camera.update(
      isBoating
        ? [boat.state.x, 0.3, boat.state.z]
        : [state.x, walker.getHeight() + state.rise * 0.35, state.z],
      getShot(),
      delta,
    );
  };

  const getHeroMotion = (): RabbitMotion => {
    const { state } = walker;
    const { boarding } = boat.state;
    const isAboard = boarding > 0;
    const air = clamp(state.rise * 2.2, 0, 1);
    const pose: Partial<RabbitMotion> = wish.isActive()
      ? wish.getPose()
      : status.mode === "coffee"
        ? getSipPose(coffee.seconds)
        : {
            left: { up: air * 0.6, front: boarding * 0.5 },
            right: { up: air * 0.6, front: boarding * 0.5 },
          };
    return {
      time,
      position: getHero(),
      turn: isAboard
        ? boarding > 0.5
          ? boat.state.turn
          : state.turn
        : state.turn,
      stride: state.stride,
      speed: isAboard ? 0 : walker.getPace() * (1 - air),
      rush: walker.getRush(),
      air,
      sitting: isAboard ? boarding : state.sitting,
      lift: isAboard ? 0 : state.lift,
      ...pose,
    };
  };

  const getScene = (): Scene => {
    const motion = getHeroMotion();
    const residentBoats = getResidentBoats(time);
    const boats = [...residentBoats, boat.getPose()];
    const coin = wish.getCoin();
    const { seat } = walker.state;
    const cup =
      status.mode === "coffee" && seat ? getCup(seat, coffee.seconds) : null;
    const rise = motion.position[1] - walker.getHeight();
    const isOnLand = boat.state.boarding === 0 && walker.state.sitting < 0.5;
    return {
      ...camera.getShot(),
      time,
      palette: getPalette(),
      rush: walker.getRush(),
      hero: {
        at: isOnLand
          ? [motion.position[0], walker.getHeight(), motion.position[2]]
          : [motion.position[0], -50, motion.position[2]],
        radius: 0.62 * clamp(1 - rise * 0.4, 0.5, 1),
      },
      rabbits: [
        {
          look: "tomi",
          at: motion.position,
          bones: poseRabbit(motion),
        },
        ...family.residents.map(({ look, motion: resident }) => ({
          look,
          at: resident.position,
          bones: poseRabbit(resident),
        })),
      ],
      boats: boats.map((pose, index) => placeBoat(pose, time, index)),
      wakes: boats.flatMap(({ x, z, turn, speed }) => [x, z, turn, speed]),
      ducks: placeDucks(time, boat.state),
      props: [
        { name: "ball", model: translation(...family.ball) },
        { name: "balloon", model: translation(...family.balloon) },
        ...(coin ? [{ name: "coin" as const, model: coin }] : []),
        ...(cup ? [{ name: coffee.drink, model: cup }] : []),
      ],
      sprites: {
        shadows: family.residents
          .filter(({ isWalking }) => isWalking)
          .map(({ motion: { position, scale = 1 } }) =>
            getShadow(position, scale),
          ),
        hearts: family.hearts,
        bubbles: [...family.bubbles, ...wish.getSplash()],
        steam: cup ? getSteam(cup, coffee.seconds) : [],
        sparkles: wish.getSparkles(),
      },
    };
  };

  const draw = () => renderer.render(getScene());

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
    rotate: camera.rotate,
    setTime(next: TimeOfDay) {
      const isShown = request !== 0;
      paint.from = isShown ? getPalette() : PALETTES[next];
      paint.to = PALETTES[next];
      paint.t = isShown ? 0 : 1;
    },
    setAuto(isAuto: boolean) {
      if (isAuto && walker.state.seat) {
        standUp();
      }
      boat.state.isReturning = false;
      camera.settle();
      changeStatus({ isAuto, isReturning: false });
    },
    setJumping(isJumping: boolean) {
      if (isJumping && walker.state.seat) {
        standUp();
      }
      walker.state.isJumping = isJumping && status.mode === "walking";
    },
    sit() {
      const bench = walker.getNearBench();
      if (bench) {
        walker.sit(bench);
        camera.settle();
        changeStatus({ mode: "sitting", isAuto: false });
      }
    },
    standUp,
    orderCoffee(drink: Drink) {
      coffee.drink = drink;
      walker.goToCafe();
      camera.settle();
      changeStatus({ isAuto: false });
    },
    makeWish() {
      const center = toGround(PLAZA.at);
      const { state } = walker;
      walker.place(state, Math.atan2(center.x - state.x, center.z - state.z));
      wish.start(state);
      camera.settle();
      changeStatus({ mode: "wishing", isAuto: false });
    },
    boardBoat() {
      walker.place({ x: DOCK.x, z: DOCK.to - 0.6 }, 0);
      Object.assign(boat.state, MOORING);
      boat.board();
      camera.settle();
      changeStatus({ mode: "boating", isAuto: false });
    },
    returnBoat() {
      boat.returnToDock();
      camera.settle();
      changeStatus({ isReturning: true, isAuto: false });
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
