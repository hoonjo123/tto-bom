import { BOUNDS, type Ground } from "./layout";
import {
  clamp,
  compose,
  mix,
  mixAngle,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  translation,
  type Mat4,
} from "./math";
import type { Sprite } from "./family";

const CRUISE = 8.5;
const TOUR_SPEED = 4.2;
const TOUR_HEIGHT = 17;
const TAKEOFF_HEIGHT = 7;
const HEIGHT = { min: 2.6, max: 64 };
const LIFT_SPEED = 7.5;
const UNFOLD_SECONDS = 1.35;
const FOLD_SECONDS = 0.8;
const RISE_DELAY = 0.45;
const SPARKLE_COUNT = 34;
const TOUR_STEP = 7;

const FEATHERS = [
  { count: 17, from: 0.02, near: 0.6, far: 1.12, width: 0.17, depth: 0 },
  { count: 14, from: 0.02, near: 0.4, far: 0.62, width: 0.15, depth: 0.03 },
  { count: 11, from: 0, near: 0.26, far: 0.34, width: 0.13, depth: 0.055 },
].flatMap(({ count, from, near, far, width, depth }) =>
  Array.from({ length: count }, (_, index) => {
    const along = from + (index / (count - 1)) * (1 - from);
    return {
      along,
      length: mix(near, far, along ** 0.8),
      width: width * mix(1, 0.8, along),
      depth: depth + index * 0.0012,
    };
  }),
);

const ARM = {
  folded: [
    [0.05, 0],
    [0.17, 0.2],
    [0.2, 0.34],
    [0.24, 0.24],
  ],
  open: [
    [0.05, 0],
    [0.42, 0.34],
    [0.92, 0.6],
    [1.32, 0.52],
  ],
};

const ease = (t: number) => {
  const value = clamp(t, 0, 1);
  return value * value * (3 - 2 * value);
};

function getArmPoint(open: number, along: number): [number, number] {
  const place = clamp(along, 0, 0.9999) * (ARM.open.length - 1);
  const index = Math.floor(place);
  const t = place - index;
  const at = (axis: number) =>
    mix(
      mix(ARM.folded[index][axis], ARM.open[index][axis], open),
      mix(ARM.folded[index + 1][axis], ARM.open[index + 1][axis], open),
      t,
    );
  return [at(0), at(1)];
}

export function placeFeathers(
  body: Mat4,
  open: number,
  beat: number,
  strength: number,
): Mat4[] {
  if (open <= 0) {
    return [];
  }
  const appear = ease(open * 5);
  const reach = ease(open * 1.25);
  return [-1, 1].flatMap((side) => {
    const wing = compose(
      body,
      translation(side * 0.1, 0.62, -0.3),
      scaling(side, 1, 1),
      rotationY(0.28 + Math.sin(beat) * strength * 0.55),
      rotationZ(Math.sin(beat - 0.5) * strength * 0.3),
    );
    return FEATHERS.map(({ along, length, width, depth }) => {
      const spread = ease(open * 1.7 - along * 0.7);
      const [x, y] = getArmPoint(reach, along);
      const fan = mix(0.1, mix(0.05, 1.62, along ** 1.25), spread);
      const lag = Math.sin(beat - 1.1 - along) * strength * along * 0.5;
      return compose(
        wing,
        translation(x, y, -depth),
        rotationZ(fan),
        rotationX(0.1 - lag),
        scaling(width * appear, length * mix(0.45, 1, spread) * appear, appear),
      );
    });
  });
}

type FlightInput = {
  x: number;
  z: number;
  isAuto: boolean;
};

export function createFlight(route: Ground[]) {
  const state = {
    x: 0,
    z: 0,
    turn: 0,
    height: 0,
    speed: 0,
    climb: 0,
    bank: 0,
    open: 0,
    beat: 0,
    lift: 0,
    seconds: 0,
    isAloft: false,
  };
  let landing: Ground | null = null;
  let routeIndex = -1;

  const getTourPoint = (): Ground => {
    if (routeIndex < 0) {
      routeIndex = route.reduce(
        (best, { x, z }, index) =>
          Math.hypot(x - state.x, z - state.z) <
          Math.hypot(route[best].x - state.x, route[best].z - state.z)
            ? index
            : best,
        0,
      );
    }
    const target = () => route[(routeIndex + TOUR_STEP) % route.length];
    while (Math.hypot(target().x - state.x, target().z - state.z) < TOUR_STEP) {
      routeIndex = (routeIndex + 1) % route.length;
    }
    return target();
  };

  const getHeading = ({ x, z, isAuto }: FlightInput) => {
    if (landing) {
      const gap = Math.hypot(landing.x - state.x, landing.z - state.z);
      return {
        angle: Math.atan2(landing.x - state.x, landing.z - state.z),
        speed: Math.min(gap * 1.8, CRUISE),
      };
    }
    const amount = Math.min(Math.hypot(x, z), 1);
    if (amount > 0.12) {
      routeIndex = -1;
      return { angle: Math.atan2(x, z), speed: amount * CRUISE };
    }
    if (!isAuto) {
      return { angle: state.turn, speed: 0 };
    }
    const target = getTourPoint();
    return {
      angle: Math.atan2(target.x - state.x, target.z - state.z),
      speed: TOUR_SPEED,
    };
  };

  const getClimb = (isAuto: boolean): number => {
    if (landing) {
      const gap = Math.hypot(landing.x - state.x, landing.z - state.z);
      const goal = Math.max(gap - 0.8, 0) * 1.1;
      return clamp((goal - state.height) * 1.5, -6.5, 3) - 0.35;
    }
    if (state.seconds < RISE_DELAY) {
      return 0;
    }
    if (state.lift !== 0) {
      return state.lift * LIFT_SPEED;
    }
    if (isAuto) {
      return clamp((TOUR_HEIGHT - state.height) * 0.6, -3, 3);
    }
    return state.height < TAKEOFF_HEIGHT && state.seconds < 4 ? 3.4 : 0;
  };

  return {
    state,
    start({ x, z }: Ground, turn: number, height: number) {
      Object.assign(state, {
        x,
        z,
        turn,
        height,
        speed: 0,
        climb: 0,
        bank: 0,
        lift: 0,
        seconds: 0,
        isAloft: true,
      });
      landing = null;
      routeIndex = -1;
    },
    land(spot: Ground) {
      landing = spot;
      state.lift = 0;
    },
    update(input: FlightInput, floor: number, delta: number): "landed" | null {
      state.open = clamp(
        state.open +
          (state.isAloft ? delta / UNFOLD_SECONDS : -delta / FOLD_SECONDS),
        0,
        1,
      );
      if (!state.isAloft) {
        return null;
      }
      state.seconds += delta;
      const heading = getHeading(input);
      const follow = 1 - Math.exp(-delta * 2.2);
      state.speed = mix(state.speed, heading.speed, follow);
      const before = state.turn;
      if (heading.speed > 0.2) {
        state.turn = mixAngle(
          state.turn,
          heading.angle,
          1 - Math.exp(-delta * 3.2),
        );
      }
      const spin =
        Math.atan2(
          Math.sin(state.turn - before),
          Math.cos(state.turn - before),
        ) / Math.max(delta, 0.001);
      state.bank = mix(
        state.bank,
        clamp(-spin * state.speed * 0.05, -0.55, 0.55),
        1 - Math.exp(-delta * 4),
      );
      state.x = clamp(
        state.x + Math.sin(state.turn) * state.speed * delta,
        BOUNDS.minX,
        BOUNDS.maxX,
      );
      state.z = clamp(
        state.z + Math.cos(state.turn) * state.speed * delta,
        BOUNDS.minZ,
        BOUNDS.maxZ,
      );
      state.climb = mix(state.climb, getClimb(input.isAuto), follow * 1.4);
      const isUp = state.seconds > 4 && !landing;
      state.height = clamp(
        state.height + state.climb * delta,
        isUp ? Math.min(HEIGHT.min, state.height) : floor,
        HEIGHT.max,
      );
      state.beat +=
        delta * (3.4 + Math.max(state.climb, 0) * 0.85 + state.speed * 0.12);
      if (
        landing &&
        state.height - floor < 0.06 &&
        Math.hypot(landing.x - state.x, landing.z - state.z) < 1
      ) {
        state.isAloft = false;
        landing = null;
        return "landed";
      }
      return null;
    },
    getStrength(): number {
      return (
        (0.32 + Math.max(state.climb, 0) * 0.07) *
        clamp((state.open - 0.55) * 3, 0, 1)
      );
    },
    getTilt(): number {
      return clamp(state.speed / CRUISE, 0, 1) * 0.72;
    },
    getSparkles(time: number, at: [number, number, number]): Sprite[] {
      if (state.open <= 0) {
        return [];
      }
      const burst = state.isAloft
        ? clamp(1 - (state.seconds - 0.2) / 2.4, 0, 1)
        : 0;
      const trail = clamp(state.speed / CRUISE, 0, 1) * 0.55;
      const glitter = Math.max(burst, trail, state.isAloft ? 0.16 : 0);
      return Array.from({ length: SPARKLE_COUNT }, (_, index): Sprite => {
        const seed = index * 2.399;
        const t = (time * (0.35 + (index % 5) * 0.07) + index * 0.137) % 1;
        const side = index % 2 === 0 ? 1 : -1;
        const out = side * (0.35 + ((index * 0.37) % 1) * 1.7) * state.open;
        const back = -0.35 - t * (0.4 + state.speed * 0.32);
        const s = Math.sin(state.turn);
        const c = Math.cos(state.turn);
        return [
          at[0] + c * out + s * back,
          at[1] + 0.5 + Math.sin(seed * 3) * 0.75 - t * 0.7,
          at[2] - s * out + c * back,
          (0.1 + (index % 3) * 0.05) * Math.sin(t * Math.PI) * glitter * 1.4,
        ];
      });
    },
  };
}
