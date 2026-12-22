import type { GroundProbe } from "./foliage";
import {
  BALLOON,
  BENCHES,
  BOUNDS,
  BRIDGE,
  CAFE,
  CHERRY_TREES,
  DOCK,
  FREE_TABLES,
  GAZEBO,
  getBenchTurn,
  getBridgeHeight,
  GREEN_TREES,
  LAMPS,
  PICNIC,
  PINE_TREES,
  PLAZA,
  PLAZA_BEDS,
  resample,
  RING,
  smoothLoop,
  TABLES,
  toGround,
  type Ground,
  type MapPoint,
} from "./layout";
import { mix, mixAngle } from "./math";

const WALK_SPEED = 2.7;
const RUN_SPEED = 5.6;
const STROLL_SPEED = 1.45;
const ERRAND_SPEED = 2.4;
const ERRAND_SECONDS = 9;
const BIKE_SPEED = 6.8;
const BIKE_CRUISE = 3.4;
const BIKE_TURN = 2.5;
const WALK_STRIDE = 0.27;
const RUN_STRIDE = 0.44;
const JUMP_SPEED = 4.5;
const GRAVITY = 11.5;
const BENCH_REACH = 4.8;
const CAFE_REACH = 4.4;
const FOUNTAIN_REACH = 8.2;
const ROUTE_GAP = 1;
const ROUTE_AHEAD = 4;
const FOUNTAIN_DETOUR = 6.8;
const LAKE_MARGIN = 0.95;
const PERSONAL_SPACE = 0.85;
const DODGES = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];
const STAND_REACHES = [1.5, 1.9, 2.3, -1.1, -1.5];

const BLOCKS = [
  [CHERRY_TREES, 0.85],
  [GREEN_TREES, 0.75],
  [PINE_TREES, 0.75],
  [LAMPS, 0.6],
  [TABLES, 1.75],
  [BENCHES.map(({ at }) => at), 1.05],
  [[PLAZA.at], 4.6],
  [[GAZEBO], 3.4],
  [[PICNIC], 1.9],
  [[BALLOON], 3.2],
].flatMap(([points, radius]) =>
  (points as MapPoint[]).map((point) => ({
    ...toGround(point),
    radius: radius as number,
  })),
);

export type Seat = Ground & {
  turn: number;
  forward: number;
  lift: number;
};

const BENCH_SEATS: Seat[] = BENCHES.filter(({ isTaken }) => !isTaken).map(
  (bench) => ({
    ...toGround(bench.at),
    turn: getBenchTurn(bench),
    forward: 0.2,
    lift: 0.34,
  }),
);

const CAFE_SEATS: Seat[] = FREE_TABLES.map((index) => {
  const table = toGround(TABLES[index]);
  const angle = [0, 1, 2]
    .map((seat) => index + (seat / 3) * Math.PI * 2)
    .sort((a, b) => Math.sin(b) - Math.sin(a))[0];
  return {
    x: table.x + Math.sin(angle) * 0.95,
    z: table.z + Math.cos(angle) * 0.95,
    turn: angle + Math.PI,
    forward: 0,
    lift: 0.4,
  };
});

const COUNTER: Ground = {
  x: toGround(CAFE).x - 4.6,
  z: toGround(CAFE).z - 0.9,
};

export type WalkInput = {
  x: number;
  z: number;
  isAuto: boolean;
  isRunning: boolean;
};

function getDistance(a: Ground, b: Ground): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function findNearest(from: Ground, seats: Seat[]): Seat {
  return seats.reduce((best, seat) =>
    getDistance(seat, from) < getDistance(best, from) ? seat : best,
  );
}

export function isInCafe(x: number, z: number): boolean {
  const cafe = toGround(CAFE);
  return x > cafe.x - 4.2 && x < cafe.x + 3.7 && Math.abs(z - cafe.z) < 4.4;
}

function isOnDock(x: number, z: number): boolean {
  return (
    Math.abs(x - DOCK.x) < DOCK.width / 2 - 0.35 &&
    z > DOCK.from - 1 &&
    z < DOCK.to - 0.45
  );
}

function isOnBridge(x: number, z: number): boolean {
  return (
    Math.abs(x - BRIDGE.x) < BRIDGE.width / 2 - 0.5 &&
    z > BRIDGE.from - 1.5 &&
    z < BRIDGE.to + 1.5
  );
}

function isInFlowerBed(x: number, z: number): boolean {
  const plaza = toGround(PLAZA.at);
  const radius = Math.hypot(x - plaza.x, z - plaza.z);
  if (radius < PLAZA_BEDS.from - 0.5 || radius > PLAZA_BEDS.to + 0.5) {
    return false;
  }
  const angle = Math.atan2(x - plaza.x, z - plaza.z) / (Math.PI * 2);
  return PLAZA_BEDS.turns.some((turn) => {
    const gap = Math.abs(((angle - turn + 1.5) % 1) - 0.5);
    return gap * Math.PI * 2 < PLAZA_BEDS.spread / 2 + 0.04;
  });
}

export function createRoute(): Ground[] {
  const plaza = toGround(PLAZA.at);
  return resample(smoothLoop(RING, 8), ROUTE_GAP)
    .map(({ x, z }) => {
      const gap = x - plaza.x;
      if (Math.abs(gap) >= FOUNTAIN_DETOUR || z < plaza.z - 8) {
        return { x, z };
      }
      return { x, z: plaza.z - Math.sqrt(FOUNTAIN_DETOUR ** 2 - gap ** 2) };
    })
    .reverse();
}

export function createWalker(probe: GroundProbe, route: Ground[]) {
  const start = toGround([1040, 137]);
  const state = {
    x: start.x,
    z: start.z,
    turn: -Math.PI / 2,
    stride: 0,
    speed: 0,
    sitting: 0,
    seat: null as Seat | null,
    lift: 0.34,
    rise: 0,
    climb: 0,
    lean: 0,
    steer: 0,
    distance: 0,
    isRiding: false,
    isJumping: false,
    hasTapped: false,
  };
  let routeIndex = -1;
  let errand: { seat: Seat; spot: Ground; left: number } | null = null;

  const isOpen = (x: number, z: number) => {
    if (
      x < BOUNDS.minX ||
      x > BOUNDS.maxX ||
      z < BOUNDS.minZ ||
      z > BOUNDS.maxZ
    ) {
      return false;
    }
    if (
      !isOnBridge(x, z) &&
      !isOnDock(x, z) &&
      probe(x, z).lake < LAKE_MARGIN
    ) {
      return false;
    }
    if (isInCafe(x, z) || isInFlowerBed(x, z)) {
      return false;
    }
    return BLOCKS.every(
      (block) => Math.hypot(x - block.x, z - block.z) > block.radius,
    );
  };

  const findRoute = () => {
    if (routeIndex < 0) {
      routeIndex = route.reduce(
        (best, point, index) =>
          getDistance(point, state) < getDistance(route[best], state)
            ? index
            : best,
        0,
      );
    }
    for (let step = 0; step < 6; step += 1) {
      const next = route[(routeIndex + 1) % route.length];
      if (getDistance(next, state) > getDistance(route[routeIndex], state)) {
        break;
      }
      routeIndex = (routeIndex + 1) % route.length;
    }
    return route[(routeIndex + ROUTE_AHEAD) % route.length];
  };

  const headTo = (target: Ground, speed: number) => ({
    angle: Math.atan2(target.x - state.x, target.z - state.z),
    speed,
  });

  const getHeading = ({ x, z, isAuto, isRunning }: WalkInput) => {
    const amount = Math.min(Math.hypot(x, z), 1);
    if (amount > 0.12) {
      routeIndex = -1;
      errand = null;
      return {
        angle: Math.atan2(x, z),
        speed: state.isRiding
          ? amount * BIKE_SPEED
          : isRunning
            ? RUN_SPEED
            : amount * WALK_SPEED,
      };
    }
    if (errand) {
      return headTo(errand.spot, ERRAND_SPEED);
    }
    return isAuto
      ? headTo(findRoute(), state.isRiding ? BIKE_CRUISE : STROLL_SPEED)
      : null;
  };

  const walk = (input: WalkInput, delta: number) => {
    const heading = getHeading(input);
    const goal = heading ? heading.speed : 0;
    state.speed = mix(state.speed, goal, 1 - Math.exp(-delta * 5));
    if (!heading) {
      return;
    }
    const step = state.speed * delta;
    const dodge = DODGES.find((angle) => {
      const at = heading.angle + angle;
      return isOpen(
        state.x + Math.sin(at) * (step + 0.05),
        state.z + Math.cos(at) * (step + 0.05),
      );
    });
    if (dodge === undefined) {
      state.speed = mix(state.speed, 0, 1 - Math.exp(-delta * 12));
      state.turn = mixAngle(
        state.turn,
        heading.angle,
        1 - Math.exp(-delta * 8),
      );
      return;
    }
    const angle = heading.angle + dodge;
    const pace = step * Math.max(Math.cos(dodge), 0.45);
    const stride = mix(
      WALK_STRIDE,
      RUN_STRIDE,
      Math.min(Math.max(state.speed - WALK_SPEED, 0) / 2, 1),
    );
    state.x += Math.sin(angle) * pace;
    state.z += Math.cos(angle) * pace;
    state.stride += pace / stride;
    state.turn = mixAngle(state.turn, angle, 1 - Math.exp(-delta * 8));
  };

  const ride = (input: WalkInput, delta: number) => {
    const heading = getHeading(input);
    const raw = heading ? heading.angle - state.turn : 0;
    const gap = Math.atan2(Math.sin(raw), Math.cos(raw));
    const isSharp = Math.abs(gap) > 1.9;
    const goal = heading ? heading.speed * (isSharp ? 0.35 : 1) : 0;
    state.speed = mix(
      state.speed,
      goal,
      1 - Math.exp(-delta * (heading ? 1.7 : 1.1)),
    );
    const agility = Math.min(0.35 + state.speed * 0.4, 1);
    const spin = Math.max(Math.min(gap * 3.4, BIKE_TURN), -BIKE_TURN) * agility;
    state.turn += spin * delta;
    const ease = 1 - Math.exp(-delta * 7);
    state.steer = mix(state.steer, spin * 0.16, ease);
    state.lean = mix(state.lean, -spin * state.speed * 0.021, ease);
    const step = state.speed * delta;
    const dodge = DODGES.find((angle) =>
      isOpen(
        state.x + Math.sin(state.turn + angle) * (step + 0.06),
        state.z + Math.cos(state.turn + angle) * (step + 0.06),
      ),
    );
    if (dodge === undefined) {
      state.speed *= Math.exp(-delta * 14);
      return;
    }
    const pace = step * Math.cos(dodge * 0.8);
    state.turn += dodge * delta * 4;
    state.x += Math.sin(state.turn + dodge) * pace;
    state.z += Math.cos(state.turn + dodge) * pace;
    state.distance += pace;
  };

  const jump = (delta: number) => {
    if ((state.isJumping || state.hasTapped) && state.rise === 0) {
      state.climb = JUMP_SPEED;
    }
    state.hasTapped = false;
    if (state.rise === 0 && state.climb === 0) {
      return;
    }
    state.climb -= GRAVITY * delta;
    state.rise = Math.max(state.rise + state.climb * delta, 0);
    if (state.rise === 0) {
      state.climb = 0;
    }
  };

  const sit = (seat: Seat) => {
    state.seat = seat;
    state.lift = seat.lift;
    routeIndex = -1;
    errand = null;
  };

  const runErrand = (delta: number) => {
    if (!errand) {
      return;
    }
    errand.left -= delta;
    if (getDistance(errand.spot, state) < 0.5 || errand.left <= 0) {
      sit(errand.seat);
    }
  };

  return {
    state,
    isOpen,
    sit,
    getNearBench(): Seat | null {
      const bench = findNearest(state, BENCH_SEATS);
      return getDistance(bench, state) < BENCH_REACH ? bench : null;
    },
    isNearFountain(): boolean {
      return getDistance(toGround(PLAZA.at), state) < FOUNTAIN_REACH;
    },
    isNearCafe(): boolean {
      return (
        getDistance(COUNTER, state) < CAFE_REACH ||
        getDistance(findNearest(state, CAFE_SEATS), state) < CAFE_REACH
      );
    },
    goToCafe() {
      const seat = findNearest(state, CAFE_SEATS);
      errand = {
        seat,
        spot: {
          x: seat.x - Math.sin(seat.turn) * 1.15,
          z: seat.z - Math.cos(seat.turn) * 1.15,
        },
        left: ERRAND_SECONDS,
      };
    },
    hasErrand(): boolean {
      return errand !== null;
    },
    stand() {
      const { seat } = state;
      errand = null;
      if (!seat) {
        return;
      }
      state.seat = null;
      const reach =
        STAND_REACHES.find((distance) =>
          isOpen(
            seat.x + Math.sin(seat.turn) * distance,
            seat.z + Math.cos(seat.turn) * distance,
          ),
        ) ?? STAND_REACHES[0];
      state.x = seat.x + Math.sin(seat.turn) * reach;
      state.z = seat.z + Math.cos(seat.turn) * reach;
    },
    place({ x, z }: Ground, turn: number) {
      state.x = x;
      state.z = z;
      state.turn = turn;
      state.speed = 0;
    },
    makeRoom(others: Ground[]) {
      others.forEach((other) => {
        const gap = getDistance(other, state);
        if (gap >= PERSONAL_SPACE || gap < 0.01) {
          return;
        }
        const x = other.x + ((state.x - other.x) / gap) * PERSONAL_SPACE;
        const z = other.z + ((state.z - other.z) / gap) * PERSONAL_SPACE;
        if (isOpen(x, z)) {
          state.x = x;
          state.z = z;
        }
      });
    },
    update(input: WalkInput, delta: number) {
      const { seat } = state;
      const ease = 1 - Math.exp(-delta * 5);
      state.sitting = mix(state.sitting, seat ? 1 : 0, ease);
      if (seat) {
        const { turn, forward } = seat;
        state.speed = mix(state.speed, 0, ease);
        state.rise = mix(state.rise, 0, ease);
        state.climb = 0;
        state.x = mix(state.x, seat.x + Math.sin(turn) * forward, ease);
        state.z = mix(state.z, seat.z + Math.cos(turn) * forward, ease);
        state.turn = mixAngle(state.turn, turn, ease);
        return;
      }
      if (state.isRiding) {
        ride(input, delta);
      } else {
        walk(input, delta);
      }
      jump(delta);
      runErrand(delta);
    },
    setRiding(isRiding: boolean) {
      state.isRiding = isRiding;
      state.lean = 0;
      state.steer = 0;
      if (!isRiding) {
        state.speed = Math.min(state.speed, WALK_SPEED);
      }
    },
    findLanding(from: Ground): Ground {
      for (let reach = 0; reach < 60; reach += 0.8) {
        const count = Math.max(Math.round(reach * 5), 1);
        for (let step = 0; step < count; step += 1) {
          const angle = (step / count) * Math.PI * 2;
          const x = from.x + Math.sin(angle) * reach;
          const z = from.z + Math.cos(angle) * reach;
          if (isOpen(x, z)) {
            return { x, z };
          }
        }
      }
      return start;
    },
    getHeight(): number {
      const { x, z } = state;
      if (Math.abs(x - BRIDGE.x) < BRIDGE.width / 2) {
        return getBridgeHeight(z);
      }
      const isDock =
        Math.abs(x - DOCK.x) < DOCK.width / 2 && z > DOCK.from && z < DOCK.to;
      return isDock ? DOCK.height : 0;
    },
    getPace(): number {
      const walking = Math.min(state.speed / 2, 1);
      return walking + Math.max(state.speed - WALK_SPEED, 0) * 0.12;
    },
    getRush(): number {
      return Math.min(
        Math.max(state.speed - WALK_SPEED, 0) / (RUN_SPEED - WALK_SPEED),
        1,
      );
    },
  };
}

export type Walker = ReturnType<typeof createWalker>;
