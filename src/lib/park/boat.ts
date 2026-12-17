import { getResidentBoats, type BoatPose } from "./floaters";
import type { GroundProbe } from "./foliage";
import {
  BRIDGE,
  DOCK,
  METERS_PER_PIXEL,
  toGround,
  type Ground,
  type MapPoint,
} from "./layout";
import { mix, mixAngle } from "./math";

const SPEED = 3.1;
const DRIFT_SPEED = 1.3;
const SHORE_MARGIN = 2;
const BOAT_GAP = 3.6;
const DOCK_GAP = 1.45;
const MOOR_REACH = 1.6;
const BOARD_REACH = 3.4;
const BOARD_SECONDS = 0.75;
const DODGES = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5];
const DRIFT: { at: MapPoint; radius: MapPoint } = {
  at: [930, 395],
  radius: [56, 92],
};

export const MOORING: Ground & { turn: number } = {
  x: DOCK.x,
  z: DOCK.to + 1.5,
  turn: -Math.PI / 2,
};

export type BoatInput = {
  x: number;
  z: number;
  isAuto: boolean;
};

function getDriftPoint(angle: number): Ground {
  const center = toGround(DRIFT.at);
  return {
    x: center.x + Math.sin(angle) * DRIFT.radius[0] * METERS_PER_PIXEL,
    z: center.z + Math.cos(angle) * DRIFT.radius[1] * METERS_PER_PIXEL,
  };
}

export function createBoat(probe: GroundProbe) {
  const state = {
    ...MOORING,
    speed: 0,
    boarding: 0,
    isAboard: false,
    isReturning: false,
  };

  const isOpen = (x: number, z: number, time: number) => {
    const isInDock =
      Math.abs(x - DOCK.x) < DOCK.width / 2 + DOCK_GAP - 0.1 &&
      z < DOCK.to + DOCK_GAP;
    return (
      x > BRIDGE.x + BRIDGE.width / 2 + 1.7 &&
      probe(x, z).lake < -SHORE_MARGIN &&
      !isInDock &&
      getResidentBoats(time).every(
        (other) =>
          Math.hypot(x - other.x, z - other.z) > BOAT_GAP ||
          Math.hypot(x - other.x, z - other.z) >
            Math.hypot(state.x - other.x, state.z - other.z),
      )
    );
  };

  const getHeading = ({ x, z, isAuto }: BoatInput) => {
    if (state.isReturning) {
      const gap = Math.hypot(MOORING.x - state.x, MOORING.z - state.z);
      return {
        angle: Math.atan2(MOORING.x - state.x, MOORING.z - state.z),
        speed: Math.min(SPEED * 0.8, 0.7 + gap * 0.5),
      };
    }
    const amount = Math.min(Math.hypot(x, z), 1);
    if (amount > 0.12) {
      return { angle: Math.atan2(x, z), speed: amount * SPEED };
    }
    if (isAuto) {
      const center = toGround(DRIFT.at);
      const angle = Math.atan2(
        (state.x - center.x) / DRIFT.radius[0],
        (state.z - center.z) / DRIFT.radius[1],
      );
      const target = getDriftPoint(angle - 0.45);
      return {
        angle: Math.atan2(target.x - state.x, target.z - state.z),
        speed: DRIFT_SPEED,
      };
    }
    return null;
  };

  const moor = (delta: number) => {
    const ease = 1 - Math.exp(-delta * 2.6);
    state.x = mix(state.x, MOORING.x, ease);
    state.z = mix(state.z, MOORING.z, ease);
    state.turn = mixAngle(state.turn, MOORING.turn, ease);
    state.speed = mix(state.speed, 0, ease);
  };

  return {
    state,
    isNear({ x, z }: Ground): boolean {
      return Math.hypot(x - DOCK.x, z - DOCK.to + 0.5) < BOARD_REACH;
    },
    board() {
      state.isAboard = true;
      state.isReturning = false;
    },
    returnToDock() {
      state.isReturning = true;
    },
    isMoored(): boolean {
      return Math.hypot(MOORING.x - state.x, MOORING.z - state.z) < 0.25;
    },
    update(input: BoatInput, time: number, delta: number) {
      state.boarding = Math.min(
        Math.max(
          state.boarding + (state.isAboard ? delta : -delta) / BOARD_SECONDS,
          0,
        ),
        1,
      );
      const gap = Math.hypot(MOORING.x - state.x, MOORING.z - state.z);
      if (!state.isAboard || (state.isReturning && gap < MOOR_REACH)) {
        moor(delta);
        return;
      }
      const heading = getHeading(input);
      state.speed = mix(
        state.speed,
        heading?.speed ?? 0,
        1 - Math.exp(-delta * (heading ? 1.4 : 0.8)),
      );
      const wanted = heading?.angle ?? state.turn;
      const reach = state.speed * delta + 0.2;
      const dodge = DODGES.find((angle) =>
        isOpen(
          state.x + Math.sin(wanted + angle) * reach,
          state.z + Math.cos(wanted + angle) * reach,
          time,
        ),
      );
      if (dodge === undefined) {
        state.speed = mix(state.speed, 0, 1 - Math.exp(-delta * 8));
        if (heading) {
          state.turn = mixAngle(state.turn, wanted, 1 - Math.exp(-delta * 2));
        }
        return;
      }
      const angle = wanted + dodge;
      if (heading) {
        state.turn = mixAngle(state.turn, angle, 1 - Math.exp(-delta * 2.4));
      }
      const pace = state.speed * delta * (1 - Math.abs(dodge) * 0.35);
      state.x += Math.sin(angle) * pace;
      state.z += Math.cos(angle) * pace;
    },
    getPose(): BoatPose {
      const { x, z, turn, speed } = state;
      return { x, z, turn, speed };
    },
  };
}

export type Boat = ReturnType<typeof createBoat>;
