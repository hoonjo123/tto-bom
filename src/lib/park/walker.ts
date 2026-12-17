import type { GroundProbe } from "./foliage";
import {
  BENCHES,
  BOUNDS,
  BRIDGE,
  CAFE,
  CHERRY_TREES,
  GAZEBO,
  GREEN_TREES,
  LAMPS,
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
import { clamp, mix, mixAngle } from "./math";
import { getBenchTurn, getBridgeHeight } from "./scenery";

const WALK_SPEED = 2.7;
const STROLL_SPEED = 1.45;
const STRIDE_LENGTH = 0.27;
const BENCH_REACH = 4.8;
const ROUTE_GAP = 1;
const ROUTE_AHEAD = 4;
const FOUNTAIN_DETOUR = 6.8;
const LAKE_MARGIN = 0.95;
const DODGES = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];

const BLOCKS = [
  [CHERRY_TREES, 0.85],
  [GREEN_TREES, 0.75],
  [PINE_TREES, 0.75],
  [LAMPS, 0.6],
  [TABLES, 1.75],
  [BENCHES.map(({ at }) => at), 1.05],
  [[PLAZA.at], 4.6],
  [[GAZEBO], 3.4],
].flatMap(([points, radius]) =>
  (points as MapPoint[]).map((point) => ({
    ...toGround(point),
    radius: radius as number,
  })),
);

export type Bench = Ground & { turn: number };

export const BENCH_SEATS: Bench[] = BENCHES.map((bench) => ({
  ...toGround(bench.at),
  turn: getBenchTurn(bench),
}));

export type WalkInput = {
  x: number;
  z: number;
  isAuto: boolean;
};

export function isInCafe(x: number, z: number): boolean {
  const cafe = toGround(CAFE);
  return x > cafe.x - 4.2 && x < cafe.x + 3.7 && Math.abs(z - cafe.z) < 4.4;
}

function createRoute(): Ground[] {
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

export function createWalker(probe: GroundProbe) {
  const route = createRoute();
  const start = toGround([1040, 137]);
  const state = {
    x: start.x,
    z: start.z,
    turn: -Math.PI / 2,
    stride: 0,
    speed: 0,
    sitting: 0,
    bench: null as Bench | null,
  };
  let routeIndex = -1;

  const isOpen = (x: number, z: number) => {
    if (
      x < BOUNDS.minX ||
      x > BOUNDS.maxX ||
      z < BOUNDS.minZ ||
      z > BOUNDS.maxZ
    ) {
      return false;
    }
    const isOnBridge =
      Math.abs(x - BRIDGE.x) < BRIDGE.width / 2 - 0.5 &&
      z > BRIDGE.from - 1.5 &&
      z < BRIDGE.to + 1.5;
    if (!isOnBridge && probe(x, z).lake < LAKE_MARGIN) {
      return false;
    }
    if (isInCafe(x, z)) {
      return false;
    }
    const plaza = toGround(PLAZA.at);
    const radius = Math.hypot(x - plaza.x, z - plaza.z);
    if (radius > PLAZA_BEDS.from - 0.5 && radius < PLAZA_BEDS.to + 0.5) {
      const angle = Math.atan2(x - plaza.x, z - plaza.z) / (Math.PI * 2);
      const isInBed = PLAZA_BEDS.turns.some((turn) => {
        const gap = Math.abs(((angle - turn + 1.5) % 1) - 0.5);
        return gap * Math.PI * 2 < PLAZA_BEDS.spread / 2 + 0.04;
      });
      if (isInBed) {
        return false;
      }
    }
    return BLOCKS.every(
      (block) => Math.hypot(x - block.x, z - block.z) > block.radius,
    );
  };

  const findRoute = () => {
    if (routeIndex < 0) {
      routeIndex = route.reduce((best, point, index) => {
        const distance = Math.hypot(point.x - state.x, point.z - state.z);
        const bestPoint = route[best];
        return distance <
          Math.hypot(bestPoint.x - state.x, bestPoint.z - state.z)
          ? index
          : best;
      }, 0);
    }
    for (let step = 0; step < 6; step += 1) {
      const next = route[(routeIndex + 1) % route.length];
      const here = route[routeIndex];
      const nextGap = Math.hypot(next.x - state.x, next.z - state.z);
      if (nextGap > Math.hypot(here.x - state.x, here.z - state.z)) {
        break;
      }
      routeIndex = (routeIndex + 1) % route.length;
    }
    return route[(routeIndex + ROUTE_AHEAD) % route.length];
  };

  const getHeading = ({ x, z, isAuto }: WalkInput) => {
    const amount = Math.min(Math.hypot(x, z), 1);
    if (amount > 0.12) {
      routeIndex = -1;
      return { angle: Math.atan2(x, z), speed: amount * WALK_SPEED };
    }
    if (isAuto) {
      const target = findRoute();
      return {
        angle: Math.atan2(target.x - state.x, target.z - state.z),
        speed: STROLL_SPEED,
      };
    }
    return null;
  };

  const walk = (input: WalkInput, delta: number) => {
    const heading = getHeading(input);
    const goal = heading ? heading.speed : 0;
    state.speed = mix(state.speed, goal, 1 - Math.exp(-delta * 6));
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
    state.x += Math.sin(angle) * pace;
    state.z += Math.cos(angle) * pace;
    state.stride += pace / STRIDE_LENGTH;
    state.turn = mixAngle(state.turn, angle, 1 - Math.exp(-delta * 8));
  };

  return {
    state,
    isOpen,
    route,
    getNearBench(): Bench | null {
      const near = BENCH_SEATS.map((bench) => ({
        bench,
        distance: Math.hypot(bench.x - state.x, bench.z - state.z),
      })).sort((a, b) => a.distance - b.distance)[0];
      return near.distance < BENCH_REACH ? near.bench : null;
    },
    sit(bench: Bench) {
      state.bench = bench;
      routeIndex = -1;
    },
    stand() {
      const { bench } = state;
      if (!bench) {
        return;
      }
      state.bench = null;
      const front = [1.5, 1.9, 2.3].find((reach) =>
        isOpen(
          bench.x + Math.sin(bench.turn) * reach,
          bench.z + Math.cos(bench.turn) * reach,
        ),
      );
      state.x = bench.x + Math.sin(bench.turn) * (front ?? 1.5);
      state.z = bench.z + Math.cos(bench.turn) * (front ?? 1.5);
    },
    update(input: WalkInput, delta: number) {
      const { bench } = state;
      const ease = 1 - Math.exp(-delta * 5);
      state.sitting = mix(state.sitting, bench ? 1 : 0, ease);
      if (bench) {
        state.speed = mix(state.speed, 0, ease);
        state.x = mix(state.x, bench.x + Math.sin(bench.turn) * 0.2, ease);
        state.z = mix(state.z, bench.z + Math.cos(bench.turn) * 0.2, ease);
        state.turn = mixAngle(state.turn, bench.turn, ease);
        return;
      }
      walk(input, delta);
    },
    getHeight(): number {
      return Math.abs(state.x - BRIDGE.x) < BRIDGE.width / 2
        ? getBridgeHeight(state.z)
        : 0;
    },
    getPace(): number {
      return clamp(state.speed / 2, 0, 1);
    },
  };
}

export type Walker = ReturnType<typeof createWalker>;
