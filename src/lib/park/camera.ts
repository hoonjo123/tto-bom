import { clamp, mix, mixAngle, type Vec3 } from "./math";

const PITCH = { min: 0.03, max: 0.85 };
const FOLLOW_DELAY = 1.6;
const CLOSEST = 1.6;

export type Shot = {
  turn: number | null;
  distance: number;
  pitch: number;
  haste: number;
};

type IsBlocked = (x: number, z: number) => boolean;

export function createCameraman(
  start: { x: number; z: number; turn: number },
  isBlocked: IsBlocked,
) {
  const view = { yaw: start.turn, pitch: 0.2, distance: 5.6, idle: 9 };
  const focus = { x: start.x, y: 0, z: start.z };

  const getRoom = (wanted: number) => {
    let room = wanted;
    while (
      room > CLOSEST &&
      isBlocked(
        focus.x - Math.sin(view.yaw) * room,
        focus.z - Math.cos(view.yaw) * room,
      )
    ) {
      room -= 0.3;
    }
    return room;
  };

  return {
    view,
    rotate(dx: number, dy: number) {
      view.yaw -= dx * 0.0062;
      view.pitch = clamp(view.pitch + dy * 0.0042, PITCH.min, PITCH.max);
      view.idle = 0;
    },
    settle() {
      view.idle = FOLLOW_DELAY;
    },
    update([x, y, z]: Vec3, shot: Shot, delta: number) {
      view.idle += delta;
      if (view.idle > FOLLOW_DELAY && shot.turn !== null) {
        view.yaw = mixAngle(
          view.yaw,
          shot.turn,
          1 - Math.exp(-delta * shot.haste),
        );
        view.pitch = mix(view.pitch, shot.pitch, 1 - Math.exp(-delta * 0.6));
      }
      const room = getRoom(shot.distance);
      view.distance = mix(
        view.distance,
        room,
        1 - Math.exp(-delta * (room < view.distance ? 8 : 1.5)),
      );
      const follow = 1 - Math.exp(-delta * 7);
      focus.x = mix(focus.x, x, follow);
      focus.y = mix(focus.y, y, follow);
      focus.z = mix(focus.z, z, follow);
    },
    getShot(): { eye: Vec3; target: Vec3 } {
      const flat = Math.cos(view.pitch) * view.distance;
      const target: Vec3 = [focus.x, focus.y + 1.62, focus.z];
      return {
        target,
        eye: [
          target[0] - Math.sin(view.yaw) * flat,
          Math.max(target[1] + Math.sin(view.pitch) * view.distance, 0.5),
          target[2] - Math.cos(view.yaw) * flat,
        ],
      };
    },
  };
}
