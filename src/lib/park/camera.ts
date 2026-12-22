import { clamp, mix, mixAngle, type Vec3 } from "./math";

const PITCH = { min: -1.1, max: 0.85 };
const FOLLOW_DELAY = 1.6;
const SETTLED = 99;
const LOW_EYE = 0.45;
const CLOSEST = 1.6;

export type Zoom = "near" | "middle" | "far";

const ZOOMS: Record<Zoom, { scale: number; tilt: number; haste: number }> = {
  near: { scale: 0.62, tilt: 0, haste: 3 },
  middle: { scale: 1, tilt: 0, haste: 3 },
  far: { scale: 2.1, tilt: 0.1, haste: 3 },
};

export type Shot = {
  turn: number | null;
  distance: number;
  pitch: number;
  haste: number;
  patience?: number;
  wide?: number;
  isFree?: boolean;
};

type IsBlocked = (x: number, z: number) => boolean;

export function createCameraman(
  start: { x: number; z: number; turn: number },
  isBlocked: IsBlocked,
) {
  const view = { yaw: start.turn, pitch: 0.2, distance: 5.6, idle: SETTLED };
  let zoom = ZOOMS.middle;
  let zooming = 0;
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
    setZoom(next: Zoom) {
      zoom = ZOOMS[next];
      zooming = 1.2;
    },
    settle() {
      view.idle = SETTLED;
    },
    update([x, y, z]: Vec3, shot: Shot, delta: number) {
      view.idle += delta;
      if (view.idle > (shot.patience ?? FOLLOW_DELAY) && shot.turn !== null) {
        view.yaw = mixAngle(
          view.yaw,
          shot.turn,
          1 - Math.exp(-delta * shot.haste),
        );
        view.pitch = mix(
          view.pitch,
          shot.pitch + zoom.tilt,
          1 - Math.exp(-delta * 0.6),
        );
      }
      zooming = Math.max(zooming - delta, 0);
      const wide = zoom === ZOOMS.far ? (shot.wide ?? 1) : 1;
      const wanted = shot.distance * zoom.scale * wide;
      const room = shot.isFree ? wanted : getRoom(wanted);
      view.distance = mix(
        view.distance,
        room,
        1 -
          Math.exp(
            -delta *
              (zooming > 0 ? zoom.haste : room < view.distance ? 8 : 1.5),
          ),
      );
      const follow = 1 - Math.exp(-delta * 7);
      focus.x = mix(focus.x, x, follow);
      focus.y = mix(focus.y, y, follow);
      focus.z = mix(focus.z, z, follow);
    },
    getShot(): { eye: Vec3; target: Vec3 } {
      const { yaw, pitch, distance } = view;
      const lift = Math.max(pitch, -0.12);
      const flat = Math.cos(lift) * distance;
      const eye: Vec3 = [
        focus.x - Math.sin(yaw) * flat,
        focus.y + Math.max(1.62 + Math.sin(lift) * distance, LOW_EYE),
        focus.z - Math.cos(yaw) * flat,
      ];
      const ahead = Math.cos(pitch) * distance;
      return {
        eye,
        target: [
          eye[0] + Math.sin(yaw) * ahead,
          eye[1] - Math.sin(pitch) * distance,
          eye[2] + Math.cos(yaw) * ahead,
        ],
      };
    },
  };
}
