import {
  createBalloonRide,
  getBalloonBase,
  getDeckSpot,
  placeBalloon,
  placeRope,
} from "./balloon";
import { createBike, type Ride } from "./bike";
import { createBoat, MOORING } from "./boat";
import { createCallers, type Talker } from "./callers";
import { createCameraman, type Shot } from "./camera";
import { getCup, getSipPose, getSteam, type Drink } from "./coffee";
import { placeBirds, placeCars, placeWheel } from "./city";
import {
  createFamily,
  createHearts,
  getSeat,
  type FamilyScene,
  type Sprite,
} from "./family";
import {
  getBoatHeight,
  getResidentBoats,
  placeBoat,
  placeDucks,
} from "./floaters";
import { createFlight, placeFeathers } from "./flight";
import { createGift } from "./gift";
import { DOCK, PLAZA, toGround } from "./layout";
import { clamp, mix, translation, type Vec3 } from "./math";
import {
  blendPalettes,
  PALETTES,
  type Palette,
  type TimeOfDay,
} from "./palettes";
import { createQualityTuner } from "./quality";
import { poseRabbit, type RabbitMotion } from "./rabbit";
import { createRenderer, type Scene } from "./renderer";
import { createRoute, createWalker, isInCafe } from "./walker";
import { createWish } from "./wish";

const TIME_BLEND_SECONDS = 1.8;
const RUN_DELAY = 0.8;
const PLAYER_BOAT = 2;
const TALK_ANGLE = 1.05;
const TALK_DROP = 1.7;

export type ParkMode =
  | "walking"
  | "sitting"
  | "coffee"
  | "boating"
  | "wishing"
  | "talking"
  | "ballooning"
  | "flying";

export type ParkSpot =
  | "talk"
  | "boat"
  | "balloon"
  | "fountain"
  | "cafe"
  | "bench";

export type ParkStatus = {
  mode: ParkMode;
  near: ParkSpot | null;
  talker: Talker | null;
  isAuto: boolean;
  isRunning: boolean;
  isRiding: boolean;
  isReturning: boolean;
  height: number;
};

export type ParkSound =
  | "jump"
  | "coin"
  | "splash"
  | "cup"
  | "lift"
  | "carrot"
  | "bell"
  | "wings";

export type CallerMark = {
  id: number;
  x: number;
  y: number;
  isAhead: boolean;
  distance: number;
};

type MarkListener = (marks: CallerMark[]) => void;

const START_STATUS: ParkStatus = {
  mode: "walking",
  near: null,
  talker: null,
  isAuto: false,
  isRunning: false,
  isRiding: false,
  isReturning: false,
  height: 0,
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
  const quality = createQualityTuner();
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: quality.isSmoothEdged(),
    stencil: true,
    powerPreference: "high-performance",
  });
  if (!gl) {
    throw new Error("이 브라우저에서는 공원을 열 수 없어요.");
  }
  const renderer = await createRenderer(gl, assetPath);
  const route = createRoute();
  const walker = createWalker(renderer.probe, route);
  const boat = createBoat(renderer.probe);
  const balloon = createBalloonRide();
  const wish = createWish();
  const callers = createCallers();
  const gift = createGift();
  const bike = createBike();
  const flight = createFlight(route);
  const getFamily = createFamily(route);
  const camera = createCameraman(walker.state, isInCafe);

  const stick = { x: 0, y: 0, push: 0 };
  const talk = { id: 0, turn: 0, wasAuto: false, isAnswered: false };
  const coffee = { drink: "latte" as Drink, seconds: 0 };
  const status: ParkStatus = { ...START_STATUS };
  const paint = { from: PALETTES.day, to: PALETTES.day, t: 1 };
  let family: FamilyScene = getFamily(
    0,
    walker.state,
    getResidentBoats(0),
    getBalloonBase(0, 0),
  );
  let onMarks: MarkListener | null = null;
  let time = 0;
  let liftedAt = -9;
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
    const ratio = quality.getPixelRatio(
      canvas.clientWidth,
      canvas.clientHeight,
    );
    const width = Math.max(Math.round(canvas.clientWidth * ratio), 1);
    const height = Math.max(Math.round(canvas.clientHeight * ratio), 1);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };

  const standUp = () => {
    walker.stand();
    changeStatus({ mode: "walking" });
  };

  const findSpot = (): ParkSpot | null => {
    if (status.mode !== "walking" || walker.hasErrand()) {
      return null;
    }
    if (callers.getNear(family.residents, walker.state) !== null) {
      return "talk";
    }
    if (boat.isNear(walker.state)) {
      return "boat";
    }
    if (balloon.isNear(walker.state)) {
      return "balloon";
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
      isRunning:
        status.mode === "walking" && !status.isRiding && stick.push > RUN_DELAY,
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

  const leaveBalloon = () => {
    const { spot, turn } = balloon.leave();
    walker.place(spot, turn);
    changeStatus({
      mode: "walking",
      isReturning: false,
      isAuto: false,
      height: 0,
    });
  };

  const getBase = () => getBalloonBase(balloon.state.height, time);

  const hopTo = (ground: Vec3, goal: Vec3, amount: number): Vec3 => [
    mix(ground[0], goal[0], amount),
    mix(ground[1], goal[1], amount) + Math.sin(amount * Math.PI) * 0.8,
    mix(ground[2], goal[2], amount),
  ];

  const getHero = (): Vec3 => {
    const { state } = walker;
    if (status.mode === "flying") {
      return [flight.state.x, flight.state.height, flight.state.z];
    }
    const ground: Vec3 = [state.x, walker.getHeight(), state.z];
    if (balloon.state.boarding > 0) {
      return hopTo(
        ground,
        getDeckSpot(getBase(), balloon.state),
        balloon.state.boarding,
      );
    }
    const { boarding } = boat.state;
    if (boarding === 0) {
      return [ground[0], ground[1] + state.rise, ground[2]];
    }
    const { position } = getSeat(
      boat.getPose(),
      getBoatHeight(time, PLAYER_BOAT),
      0,
    );
    return hopTo(ground, position, boarding);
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
          patience: 10,
        };
      case "coffee":
        return {
          turn: state.turn + 0.7 + Math.sin(coffee.seconds * 0.12) * 1.7,
          distance: 4.4,
          pitch: 0.08,
          haste: 0.7,
          patience: 10,
        };
      case "boating":
        return {
          turn:
            boat.state.speed > 0.3 && stick.y > -0.35 ? boat.state.turn : null,
          distance: 8,
          pitch: 0.27,
          haste: 0.8,
          patience: 5,
        };
      case "ballooning":
        return {
          turn:
            status.isAuto || time - liftedAt < 4 ? balloon.state.turn : null,
          distance: clamp(4.6 - camera.view.pitch * 2.6, 2.4, 4.2),
          pitch: balloon.state.height > 12 ? 0.46 : 0.2,
          haste: 0.8,
          patience: 5,
          wide: 1.8,
        };
      case "talking":
        return {
          turn: talk.turn,
          distance: 6,
          pitch: 0.36,
          haste: 2.2,
          patience: 10,
        };
      case "flying":
        return {
          turn:
            flight.state.speed > 0.6 && stick.y > -0.35
              ? flight.state.turn
              : null,
          distance: 7.4,
          pitch: 0.24,
          haste: 1,
          patience: 3,
          wide: 1.3,
          isFree: true,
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
          distance: status.isRunning || status.isRiding ? 6.5 : 5.6,
          pitch: 0.2,
          haste: status.isRunning || status.isRiding ? 1.7 : 1.1,
        };
    }
  };

  const stepWalker = (delta: number) => {
    if (["boating", "ballooning", "flying"].includes(status.mode)) {
      return;
    }
    const isStill = status.mode === "wishing" || status.mode === "talking";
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

  const getFocus = (): Vec3 => {
    const { state } = walker;
    if (status.mode === "talking") {
      const [x, , z] = family.residents[talk.id].motion.position;
      return [
        mix(state.x, x, 0.5),
        walker.getHeight() - TALK_DROP,
        mix(state.z, z, 0.5),
      ];
    }
    if (status.mode === "flying") {
      return [flight.state.x, flight.state.height, flight.state.z];
    }
    return [state.x, walker.getHeight() + state.rise * 0.35, state.z];
  };

  const stepFlight = (delta: number) => {
    const isFlying = status.mode === "flying";
    const event = flight.update(
      isFlying ? getDirection() : { x: 0, z: 0, isAuto: false },
      isFlying ? walker.getHeight() : 0,
      delta,
    );
    if (!isFlying) {
      return;
    }
    const { x, z, turn, height } = flight.state;
    walker.place({ x, z }, turn);
    changeStatus({ height: Math.round(height) });
    if (event === "landed") {
      changeStatus({
        mode: "walking",
        isAuto: false,
        isReturning: false,
        height: 0,
      });
    }
  };

  const getOff = () => {
    walker.setRiding(false);
    changeStatus({ isRiding: false });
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
    stepFlight(delta);
    bike.update(status.isRiding, delta);

    const isBoating = status.mode === "boating";
    if (isBoating && Math.hypot(stick.x, stick.y) > 0.12) {
      boat.state.isReturning = false;
      changeStatus({ isReturning: false });
    }
    boat.update(getDirection(), time, delta);
    if (isBoating && boat.state.isReturning && boat.isMoored()) {
      leaveBoat();
    }

    const isBallooning = status.mode === "ballooning";
    balloon.update(
      isBallooning ? getDirection() : { x: 0, z: 0, isAuto: false },
      delta,
    );
    if (isBallooning) {
      changeStatus({ height: Math.round(balloon.state.height) });
      if (balloon.state.phase === "moored") {
        leaveBalloon();
      }
    }

    const event = wish.update(delta);
    if (event === "thrown") {
      onSound("coin");
    } else if (event === "landed") {
      onSound("splash");
    } else if (event === "ended" && status.mode === "wishing") {
      changeStatus({ mode: "walking" });
    }

    if (gift.update(delta) === "caught") {
      onSound("carrot");
    }

    changeStatus({ near: findSpot() });
    const [deckX, deckY, deckZ] = getDeckSpot(getBase(), balloon.state);
    family = getFamily(
      time,
      isBallooning
        ? { x: deckX, z: deckZ }
        : isBoating
          ? boat.state
          : walker.state,
      getResidentBoats(time),
      getBase(),
    );
    const { state } = walker;
    if (status.mode === "walking") {
      callers.update(family.residents, state, delta);
    }
    camera.update(
      isBallooning
        ? [deckX, deckY, deckZ]
        : isBoating
          ? [boat.state.x, 0.3, boat.state.z]
          : getFocus(),
      getShot(),
      delta,
    );
  };

  const getRide = (): Ride => {
    const { state } = walker;
    return {
      x: state.x,
      z: state.z,
      turn: state.turn,
      height: walker.getHeight() + state.rise,
      lean: state.lean,
      steer: state.steer,
      distance: state.distance,
    };
  };

  const getHeroMotion = (): RabbitMotion => {
    const { state } = walker;
    const { boarding } = boat.state;
    const isAboard = boarding > 0;
    if (balloon.state.boarding > 0.5) {
      return {
        time,
        position: getHero(),
        turn: balloon.state.turn,
        stride: balloon.state.stride,
        speed: balloon.state.pace,
        left: { front: 0.3 },
        right: { front: 0.3 },
      };
    }
    if (status.mode === "flying") {
      const { turn, bank, climb } = flight.state;
      const tilt = flight.getTilt();
      const wave = Math.sin(time * 2.1) * 0.06;
      return {
        time,
        position: getHero(),
        turn,
        lean: bank,
        tilt,
        air: 0.35 + wave,
        nod: -tilt * 0.75 - clamp(climb * 0.03, -0.15, 0.2),
        left: { up: 0.42 + wave },
        right: { up: 0.42 - wave },
      };
    }
    const air = clamp(state.rise * 2.2, 0, 1);
    const pose: Partial<RabbitMotion> = wish.isActive()
      ? wish.getPose()
      : gift.isActive()
        ? gift.getPose()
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
      ...(bike.getShown() > 0 && !isAboard && !gift.isActive()
        ? bike.getMotion(getRide())
        : {}),
    };
  };

  const getThanks = (): Sprite[] => {
    if (!gift.isActive()) {
      return [];
    }
    const [x, y, z] = gift.getGiver();
    return createHearts([{ at: { x, z }, height: y + 0.7 }], time);
  };

  const getMarks = (): CallerMark[] =>
    status.mode === "walking"
      ? callers
          .getCallers(family.residents, walker.state)
          .map(({ id, position, distance }) => ({
            id,
            distance,
            ...renderer.locate(position),
          }))
      : [];

  const getScene = (): Scene => {
    const motion = getHeroMotion();
    const residentBoats = getResidentBoats(time);
    const boats = [...residentBoats, boat.getPose()];
    const coin = wish.getCoin();
    const carrot = gift.getCarrot();
    const { seat } = walker.state;
    const cup =
      status.mode === "coffee" && seat ? getCup(seat, coffee.seconds) : null;
    const rise = motion.position[1] - walker.getHeight();
    const isOnLand =
      boat.state.boarding === 0 &&
      balloon.state.boarding === 0 &&
      walker.state.sitting < 0.5;
    const base = getBase();
    const isFlying = status.mode === "flying";
    const altitude = isFlying ? flight.state.height : balloon.state.height;
    const isHigh = altitude > 5;
    const bones = poseRabbit(motion);
    return {
      ...camera.getShot(),
      time,
      palette: getPalette(),
      rush: walker.getRush(),
      height: isFlying && !isHigh ? 0 : altitude,
      sightline: [
        motion.position[0],
        motion.position[1] + 0.9,
        motion.position[2],
        isOnLand && !isFlying ? 1.15 : 0,
      ],
      hero: {
        at: isOnLand
          ? [motion.position[0], walker.getHeight(), motion.position[2]]
          : [
              motion.position[0],
              balloon.state.boarding > 0 ? motion.position[1] : -50,
              motion.position[2],
            ],
        radius: 0.62 * clamp(1 - rise * 0.4, 0.5, 1),
      },
      rabbits: [
        {
          look: "tomi",
          at: motion.position,
          bones,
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
      balloon: placeBalloon(base, time),
      rope: placeRope(base),
      wheel: placeWheel(time),
      cars: isHigh ? placeCars(time) : [],
      birds: placeBirds(time),
      props: [
        { name: "ball", model: translation(...family.ball) },
        { name: "balloon", model: translation(...family.balloon) },
        ...(coin ? [{ name: "coin" as const, model: coin }] : []),
        ...(carrot ? [{ name: "carrot" as const, model: carrot }] : []),
        ...bike.getProps(getRide()),
        ...(cup ? [{ name: coffee.drink, model: cup }] : []),
      ],
      feathers: placeFeathers(
        bones.slice(0, 16),
        flight.state.open,
        flight.state.beat,
        flight.getStrength(),
      ),
      sprites: {
        shadows: family.residents
          .filter(({ isWalking }) => isWalking)
          .map(({ motion: { position, scale = 1 } }) =>
            getShadow(position, scale),
          ),
        hearts: [...family.hearts, ...getThanks()],
        bubbles: [...family.bubbles, ...wish.getSplash()],
        steam: cup ? getSteam(cup, coffee.seconds) : [],
        sparkles: [
          ...wish.getSparkles(),
          ...flight.getSparkles(time, motion.position),
        ],
      },
    };
  };

  const draw = () => {
    renderer.render(getScene(), quality.get());
    onMarks?.(getMarks());
  };

  const tick = (now: number) => {
    request = requestAnimationFrame(tick);
    const gap = (now - previous) / 1000;
    previous = now;
    if (gap > 0 && gap < 0.5) {
      quality.watch(gap);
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
    setZoom: camera.setZoom,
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
      changeStatus({
        isAuto,
        isReturning:
          ["ballooning", "flying"].includes(status.mode) && status.isReturning,
      });
    },
    setLift(lift: number) {
      flight.state.lift = status.mode === "flying" ? lift : 0;
    },
    setRiding(isRiding: boolean) {
      if (status.mode !== "walking") {
        return;
      }
      walker.setRiding(isRiding);
      camera.settle();
      changeStatus({ isRiding });
      if (isRiding) {
        onSound("bell");
      }
    },
    takeOff() {
      if (status.mode !== "walking") {
        return;
      }
      getOff();
      const { state } = walker;
      flight.start(state, state.turn, walker.getHeight() + state.rise);
      state.rise = 0;
      state.climb = 0;
      camera.settle();
      onSound("wings");
      changeStatus({ mode: "flying", isAuto: false, isReturning: false });
    },
    touchDown() {
      flight.land(walker.findLanding(flight.state));
      changeStatus({ isReturning: true, isAuto: false });
    },
    setJumping(isJumping: boolean) {
      if (status.mode === "flying") {
        flight.state.lift = isJumping ? 1 : 0;
        return;
      }
      if (isJumping && walker.state.seat) {
        standUp();
      }
      const canJump = isJumping && status.mode === "walking";
      walker.state.isJumping = canJump;
      walker.state.hasTapped ||= canJump;
    },
    sit() {
      const bench = walker.getNearBench();
      if (bench) {
        getOff();
        walker.sit(bench);
        camera.settle();
        changeStatus({ mode: "sitting", isAuto: false });
      }
    },
    standUp,
    orderCoffee(drink: Drink) {
      getOff();
      coffee.drink = drink;
      walker.goToCafe();
      camera.settle();
      changeStatus({ isAuto: false });
    },
    setWordCount: callers.setWordCount,
    watchMarks(listener: MarkListener) {
      onMarks = listener;
      return () => {
        onMarks = null;
      };
    },
    startTalk() {
      const { state } = walker;
      const id = callers.getNear(family.residents, state);
      if (id === null) {
        return;
      }
      const { look, motion } = family.residents[id];
      const turn = Math.atan2(
        motion.position[0] - state.x,
        motion.position[2] - state.z,
      );
      const side = Math.sin(camera.view.yaw - turn) < 0 ? -1 : 1;
      Object.assign(talk, {
        id,
        turn: turn + side * TALK_ANGLE,
        wasAuto: status.isAuto,
        isAnswered: false,
      });
      walker.place(state, turn);
      camera.settle();
      changeStatus({
        mode: "talking",
        talker: look as Talker,
        isAuto: false,
      });
    },
    answerTalk(isCorrect: boolean) {
      const { state } = walker;
      talk.isAnswered = true;
      if (isCorrect) {
        gift.start(family.residents[talk.id].motion.position, [
          state.x,
          walker.getHeight(),
          state.z,
        ]);
      }
    },
    endTalk() {
      if (talk.isAnswered) {
        callers.finish(talk.id);
      }
      gift.stop();
      camera.settle();
      changeStatus({ mode: "walking", talker: null, isAuto: talk.wasAuto });
    },
    makeWish() {
      getOff();
      const center = toGround(PLAZA.at);
      const { state } = walker;
      walker.place(state, Math.atan2(center.x - state.x, center.z - state.z));
      wish.start(state);
      camera.settle();
      changeStatus({ mode: "wishing", isAuto: false });
    },
    boardBoat() {
      getOff();
      walker.place({ x: DOCK.x, z: DOCK.to - 0.6 }, 0);
      Object.assign(boat.state, MOORING);
      boat.board();
      camera.settle();
      changeStatus({ mode: "boating", isAuto: false });
    },
    boardBalloon() {
      getOff();
      balloon.board(walker.state);
      liftedAt = time;
      camera.settle();
      onSound("lift");
      changeStatus({ mode: "ballooning", isAuto: false, isReturning: false });
    },
    returnBalloon() {
      balloon.descend();
      changeStatus({ isReturning: true });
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
