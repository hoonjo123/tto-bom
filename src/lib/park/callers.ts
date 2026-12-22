import type { Resident } from "./family";
import type { Ground } from "./layout";
import type { LookName } from "./looks";
import type { Vec3 } from "./math";

const CALLER_LIMIT = 3;
const CALLER_GAP = 9;
const NEAREST_CALL = 7;
const TALK_REACH = 3.4;
const REST_SECONDS = 4;
const RECENT_COUNT = 8;

export type Talker = Exclude<LookName, "tomi">;

export type Caller = {
  id: number;
  position: Vec3;
  distance: number;
};

function getHeadTop({ motion }: Resident): Vec3 {
  const { position, scale = 1, sitting = 0, lift = 0 } = motion;
  const [x, y, z] = position;
  return [x, y + sitting * lift + 1.85 * scale + 0.3, z];
}

export function createCallers() {
  let wordCount = 0;
  let callers: number[] = [];
  let recent: number[] = [];
  let rest = 0;

  const getGap = (resident: Resident, to: Ground) =>
    Math.hypot(
      resident.motion.position[0] - to.x,
      resident.motion.position[2] - to.z,
    );

  const pick = (residents: Resident[], guest: Ground): number | undefined => {
    const places = callers.map((id) => {
      const [x, , z] = residents[id].motion.position;
      return { x, z };
    });
    return residents
      .map((resident, id) => ({ resident, id, gap: getGap(resident, guest) }))
      .filter(
        ({ resident, id, gap }) =>
          resident.canTalk &&
          gap > NEAREST_CALL &&
          !recent.includes(id) &&
          places.every((place) => getGap(resident, place) > CALLER_GAP),
      )
      .sort((a, b) => a.gap - b.gap)
      .at(0)?.id;
  };

  return {
    setWordCount(count: number) {
      wordCount = count;
    },
    update(residents: Resident[], guest: Ground, delta: number) {
      callers = callers.slice(0, wordCount);
      rest = Math.max(rest - delta, 0);
      if (rest > 0 || callers.length >= Math.min(wordCount, CALLER_LIMIT)) {
        return;
      }
      const id = pick(residents, guest);
      if (id === undefined) {
        recent = recent.slice(1);
      } else {
        callers = [...callers, id];
      }
    },
    getCallers(residents: Resident[], guest: Ground): Caller[] {
      return callers.map((id) => ({
        id,
        position: getHeadTop(residents[id]),
        distance: getGap(residents[id], guest),
      }));
    },
    getNear(residents: Resident[], guest: Ground): number | null {
      return (
        callers.find((id) => getGap(residents[id], guest) < TALK_REACH) ?? null
      );
    },
    finish(id: number) {
      callers = callers.filter((caller) => caller !== id);
      recent = [...recent, id].slice(-RECENT_COUNT);
      rest = REST_SECONDS;
    },
  };
}
