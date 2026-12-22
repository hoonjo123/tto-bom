import { getDeckSpot } from "./balloon";
import { getBoatHeight, type BoatPose } from "./floaters";
import {
  BALL_GAME,
  BENCHES,
  BUBBLE_PLAY,
  CAFE,
  DUCK_FEEDING,
  getBenchTurn,
  PICNIC,
  PLAZA_PLAY,
  TABLES,
  toGround,
  type Ground,
  type MapPoint,
} from "./layout";
import type { LookName } from "./looks";
import { clamp, type Vec3 } from "./math";
import type { RabbitMotion } from "./rabbit";

const CHILD = 0.62;
const STROLL_PACE = 1.05;
const HEART_SECONDS = 3.4;
const BUBBLE_COUNT = 14;

export type Resident = {
  look: LookName;
  motion: RabbitMotion;
  isWalking: boolean;
  canTalk: boolean;
};

export type Sprite = [number, number, number, number];

export type FamilyScene = {
  residents: Resident[];
  hearts: Sprite[];
  bubbles: Sprite[];
  ball: Vec3;
  balloon: Vec3;
};

type Moment = {
  time: number;
  guest: Ground;
};

const wave = (time: number, speed: number, shift = 0) =>
  Math.sin(time * speed + shift) * 0.5 + 0.5;

const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

function face(from: Ground, to: Ground): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

function greet(
  { x, z }: Ground,
  turn: number,
  { time, guest }: Moment,
): Pick<RabbitMotion, "headTurn" | "right"> {
  const distance = Math.hypot(guest.x - x, guest.z - z);
  const raw = face({ x, z }, guest) - turn;
  const angle = Math.atan2(Math.sin(raw), Math.cos(raw));
  const care = smooth(7.5, 4.5, distance) * smooth(2.5, 1.8, Math.abs(angle));
  return {
    headTurn: clamp(angle, -1.15, 1.15) * care,
    right: { up: care * (0.86 + Math.sin(time * 9) * 0.12) },
  };
}

function createSeated(
  look: LookName,
  at: Ground,
  turn: number,
  lift: number,
  moment: Moment,
  motion: Partial<RabbitMotion> = {},
): Resident {
  const hello = greet(at, turn, moment);
  const isGreeting = (hello.right?.up ?? 0) > 0.25;
  return {
    look,
    isWalking: false,
    canTalk: true,
    motion: {
      time: moment.time + at.x,
      position: [at.x, 0, at.z],
      turn,
      sitting: 1,
      lift,
      ...motion,
      headTurn: (motion.headTurn ?? 0) + (hello.headTurn ?? 0),
      right: isGreeting ? hello.right : motion.right,
    },
  };
}

function createStanding(
  look: LookName,
  at: Ground,
  turn: number,
  moment: Moment,
  motion: Partial<RabbitMotion> = {},
  height = 0,
): Resident {
  const resident = createSeated(look, at, turn, 0, moment, motion);
  return {
    ...resident,
    isWalking: true,
    motion: {
      ...resident.motion,
      position: [at.x, height, at.z],
      sitting: 0,
    },
  };
}

function createRunner(
  look: LookName,
  center: Ground,
  radius: number,
  pace: number,
  moment: Moment,
  shift = 0,
): Resident {
  const angle = shift + (moment.time * pace) / radius;
  const at = {
    x: center.x + Math.sin(angle) * radius,
    z: center.z + Math.cos(angle) * radius,
  };
  return {
    look,
    isWalking: true,
    canTalk: false,
    motion: {
      time: moment.time,
      position: [at.x, 0, at.z],
      turn: angle + (Math.PI / 2) * Math.sign(pace),
      scale: CHILD,
      stride: (moment.time * Math.abs(pace)) / 0.17,
      speed: 0.9,
      left: { up: 0.55 },
      right: { up: 0.55 },
    },
  };
}

function createPicnic(moment: Moment): Resident[] {
  const center = toGround(PICNIC);
  const sit = (
    look: LookName,
    x: number,
    z: number,
    motion: Partial<RabbitMotion>,
  ) => {
    const at = { x: center.x + x, z: center.z + z };
    const scale = motion.scale ?? 1;
    return createSeated(
      look,
      at,
      face(at, center),
      0.03 - 0.1 * scale,
      moment,
      motion,
    );
  };
  const { time } = moment;
  return [
    sit("dad", -1.15, 0.1, {
      right: { front: 0.4 + wave(time, 0.9) * 0.5 },
      nod: wave(time, 1.8) * 0.12,
    }),
    sit("mom", 1.1, 0.25, {
      left: { front: 0.35 + wave(time, 0.7, 2) * 0.45 },
      right: { front: 0.4 },
    }),
    sit("girl", 0.05, -0.95, {
      scale: CHILD,
      left: { up: 0.35 + wave(time, 3.2) * 0.5 },
      right: { up: 0.35 + wave(time, 3.2, 0.6) * 0.5 },
      nod: -0.12,
    }),
    createRunner("boy", center, 2.5, 1.75, moment),
  ];
}

function createCafeGuests(moment: Moment): Resident[] {
  const { time } = moment;
  const sit = (
    table: number,
    seat: number,
    look: LookName,
    motion: Partial<RabbitMotion>,
  ) => {
    const center = toGround(TABLES[table]);
    const angle = table + (seat / 3) * Math.PI * 2;
    const at = {
      x: center.x + Math.sin(angle) * 0.92,
      z: center.z + Math.cos(angle) * 0.92,
    };
    const scale = motion.scale ?? 1;
    return createSeated(
      look,
      at,
      angle + Math.PI,
      0.52 - 0.12 * scale,
      moment,
      motion,
    );
  };
  const cafe = toGround(CAFE);
  const counter = { x: cafe.x - 3, z: cafe.z - 0.35 };
  return [
    sit(1, 0, "lilacLady", {
      right: { front: 0.45 + wave(time, 0.8) * 0.5 },
    }),
    sit(1, 1, "grayMan", {
      left: { front: 0.5 },
      nod: wave(time, 1.4) * 0.1,
    }),
    sit(2, 0, "hatLady", { right: { front: 0.6 }, left: { front: 0.3 } }),
    sit(2, 2, "skyGirl", {
      scale: 0.7,
      left: { up: wave(time, 2.6) * 0.5 },
      nod: wave(time, 2.6) * 0.1,
    }),
    {
      ...createStanding(
        "barista",
        counter,
        -Math.PI / 2,
        moment,
        { scale: 0.8, left: { front: 0.5 + wave(time, 2.2) * 0.3 } },
        1.22,
      ),
      isWalking: false,
    },
  ];
}

function createBenchPair(
  bench: number,
  looks: [LookName, LookName],
  moment: Moment,
): Resident[] {
  const { at, facing } = BENCHES[bench];
  const center = toGround(at);
  const turn = getBenchTurn({ at, facing });
  return looks.map((look, index) => {
    const side = index === 0 ? 1 : -1;
    const lean = side * (0.07 + Math.sin(moment.time * 0.7) * 0.025);
    const place = {
      x: center.x + Math.cos(turn) * side * 0.44 + Math.sin(turn) * 0.16,
      z: center.z - Math.sin(turn) * side * 0.44 + Math.cos(turn) * 0.16,
    };
    return createSeated(look, place, turn, 0.36, moment, {
      lean,
      headTurn: side * -0.22 * wave(moment.time, 0.35, index),
    });
  });
}

function createBallGame(moment: Moment): {
  residents: Resident[];
  ball: Vec3;
} {
  const center = toGround(BALL_GAME);
  const beat = (moment.time / 1.5) % 2;
  const isBack = beat >= 1;
  const t = beat % 1;
  const reach = 1.75;
  const x = (isBack ? 1 - t * 2 : t * 2 - 1) * (reach - 0.45);
  const child = (look: LookName, side: number) => {
    const isCatcher = isBack === side < 0;
    const near = isCatcher ? smooth(0.6, 0.95, t) : smooth(0.4, 0.05, t);
    const at = { x: center.x + side * reach, z: center.z };
    return createStanding(
      look,
      at,
      face(at, center),
      moment,
      {
        scale: 0.72,
        left: { front: near },
        right: { front: near },
        nod: -0.1,
      },
      isCatcher ? 0 : Math.abs(Math.sin(moment.time * 5)) * 0.07,
    );
  };
  return {
    residents: [child("tealBoy", -1), child("skyGirl", 1)],
    ball: [center.x + x, 0.72 + Math.sin(t * Math.PI) * 1.35, center.z],
  };
}

function createBubblePlay(moment: Moment): {
  residents: Resident[];
  bubbles: Sprite[];
} {
  const { time } = moment;
  const center = toGround(BUBBLE_PLAY);
  const parent = { x: center.x - 1.5, z: center.z };
  const jump = (
    look: LookName,
    x: number,
    z: number,
    shift: number,
  ): Resident => {
    const at = { x: center.x + x, z: center.z + z };
    const height = Math.max(Math.sin(time * 4.2 + shift), 0) * 0.3;
    return createStanding(
      look,
      at,
      face(at, parent) + Math.sin(time * 0.8 + shift) * 0.5,
      moment,
      {
        scale: CHILD,
        left: { up: 0.5 + height * 1.5 },
        right: { up: 0.5 + height * 1.5 },
        nod: -0.25,
      },
      height,
    );
  };
  return {
    residents: [
      createStanding("grayMan", parent, Math.PI / 2, moment, {
        left: { front: 0.95 },
        nod: -0.05,
      }),
      jump("girl", 0.75, 0.75, 0),
      jump("boy", 0.9, -0.8, 2.1),
    ],
    bubbles: Array.from({ length: BUBBLE_COUNT }, (_, index): Sprite => {
      const t = (time * 0.16 + index / BUBBLE_COUNT) % 1;
      const drift = index * 2.4;
      return [
        parent.x + 0.65 + t * 2.7 + Math.sin(time * 0.9 + drift) * 0.18,
        1 + t * 1.9 + Math.sin(time * 1.3 + drift) * 0.1,
        parent.z + Math.sin(drift) * (0.25 + t * 1.1),
        (0.07 + ((index * 7) % 5) * 0.022) * smooth(1, 0.94, t),
      ];
    }),
  };
}

function createPlazaPlay(moment: Moment): {
  residents: Resident[];
  balloon: Vec3;
} {
  const { time } = moment;
  const center = toGround(PLAZA_PLAY);
  const child = createRunner("girl", center, 1.75, 1.35, moment, 1);
  child.motion.right = { up: 0.95 };
  const [x, , z] = child.motion.position;
  return {
    residents: [
      createStanding("lilacLady", center, Math.PI, moment, {
        left: { front: wave(time, 1.1) * 0.5 },
        headTurn: Math.sin(time * 0.77) * 0.7,
      }),
      child,
    ],
    balloon: [
      x + Math.sin(time * 1.1) * 0.12,
      1.62 + Math.sin(time * 1.7) * 0.07,
      z + Math.cos(time * 0.9) * 0.12,
    ],
  };
}

function createDuckFeeding(moment: Moment): Resident[] {
  const center = toGround(DUCK_FEEDING);
  const throwing = smooth(0.55, 1, wave(moment.time, 1.5));
  return [
    createStanding(
      "tealBoy",
      { x: center.x - 0.55, z: center.z },
      Math.PI,
      moment,
      { scale: 0.7, right: { up: throwing * 0.75 }, nod: 0.12 },
    ),
    createStanding(
      "mom",
      { x: center.x + 0.55, z: center.z + 0.1 },
      Math.PI,
      moment,
      { left: { front: 0.35 }, nod: 0.12, headTurn: 0.25 },
    ),
  ];
}

function createStroll(
  route: Ground[],
  looks: [LookName, number, number][],
  shift: number,
  moment: Moment,
): Resident[] {
  const length = route.length;
  const at = length * shift - moment.time * STROLL_PACE;
  const place = ((at % length) + length) % length;
  const pick = (offset: number) =>
    route[(Math.floor(place + offset) + length * 2) % length];
  const here = pick(0);
  const next = pick(1);
  const t = place % 1;
  const x = here.x + (next.x - here.x) * t;
  const z = here.z + (next.z - here.z) * t;
  const before = pick(3);
  const after = pick(-3);
  const turnAt = (from: Ground, to: Ground) => face(from, to);
  const early = turnAt(pick(3), pick(-3));
  const late = turnAt(pick(4), pick(-2));
  const raw = late - early;
  const turn =
    (before === after ? 0 : early) +
    Math.atan2(Math.sin(raw), Math.cos(raw)) * t;
  return looks.map(([look, side, scale], index) => {
    const spot = {
      x: x - Math.cos(turn) * side,
      z: z + Math.sin(turn) * side,
    };
    const hello = greet(spot, turn, moment);
    const isFirst = index === 0;
    const isLast = index === looks.length - 1;
    const hand = { up: 0.12 + Math.sin(moment.time * 1.6) * 0.05 };
    return {
      look,
      isWalking: true,
      canTalk: false,
      motion: {
        time: moment.time + index,
        position: [spot.x, 0, spot.z],
        turn,
        scale,
        stride: (moment.time * STROLL_PACE) / (0.27 * scale) + index,
        speed: 0.5,
        headTurn: hello.headTurn,
        left: isFirst ? undefined : hand,
        right: isLast || (hello.right?.up ?? 0) > 0.3 ? hello.right : hand,
      },
    };
  });
}

function createPassengers(
  boat: BoatPose,
  index: number,
  looks: [LookName, number][],
  moment: Moment,
): Resident[] {
  return looks.map(([look, scale], seat) => {
    const { position } = getSeat(
      boat,
      getBoatHeight(moment.time, index),
      seat === 0 ? 1 : -1,
    );
    const at = { x: position[0], z: position[2] };
    const resident = createSeated(look, at, boat.turn, 0, moment, {
      scale,
      left: { front: 0.35 + wave(moment.time, 2) * 0.2 },
    });
    resident.motion.position = [at.x, position[1] + (1 - scale) * 0.35, at.z];
    return { ...resident, canTalk: false };
  });
}

export function getSeat(
  { x, z, turn }: BoatPose,
  height: number,
  side: number,
): { position: Vec3 } {
  const across = side * 0.46;
  const along = -0.1;
  return {
    position: [
      x + Math.cos(turn) * across + Math.sin(turn) * along,
      height + 0.82,
      z - Math.sin(turn) * across + Math.cos(turn) * along,
    ],
  };
}

function createBalloonGuests(base: Vec3, moment: Moment): Resident[] {
  const guests: [LookName, number, number][] = [
    ["skyGirl", 2.2, 0.7],
    ["tealBoy", 2.62, 0.7],
  ];
  return guests.map(([look, angle, scale]) => {
    const edge = {
      x: base[0] + Math.sin(angle) * 1.72,
      z: base[2] + Math.cos(angle) * 1.72,
    };
    const gap = Math.hypot(edge.x - moment.guest.x, edge.z - moment.guest.z);
    const reach = 1.72 - smooth(1.5, 0.7, gap) * 0.85;
    const spot = { x: Math.sin(angle) * reach, z: Math.cos(angle) * reach };
    const [x, y, z] = getDeckSpot(base, spot);
    const resident = createStanding(look, { x, z }, angle, moment, {
      scale,
      left: { up: scale < 1 ? wave(moment.time, 2.1, angle) * 0.7 : 0.1 },
      headTurn: Math.sin(moment.time * 0.4 + angle) * 0.4,
    });
    resident.motion.position = [x, y, z];
    return { ...resident, isWalking: false, canTalk: false };
  });
}

export function createHearts(
  spots: { at: Ground; height: number }[],
  time: number,
): Sprite[] {
  return spots.flatMap(({ at, height }, spot) =>
    [0, 1, 2].map((index): Sprite => {
      const t = (time / HEART_SECONDS + index / 3 + spot * 0.21) % 1;
      return [
        at.x + Math.sin(index * 2.1 + t * 3 + spot) * 0.28,
        height + t * 1.15,
        at.z + Math.cos(index * 2.1 + t * 2) * 0.28,
        0.13 * smooth(0, 0.2, t) * smooth(1, 0.6, t),
      ];
    }),
  );
}

const point = (at: MapPoint) => toGround(at);

export function createFamily(route: Ground[]) {
  return (
    time: number,
    guest: Ground,
    boats: BoatPose[],
    balloon: Vec3,
  ): FamilyScene => {
    const moment = { time, guest };
    const ballGame = createBallGame(moment);
    const bubblePlay = createBubblePlay(moment);
    const plazaPlay = createPlazaPlay(moment);
    return {
      residents: [
        ...createPicnic(moment),
        ...createCafeGuests(moment),
        ...createBenchPair(3, ["lilacLady", "grayMan"], moment),
        ...createBenchPair(8, ["grandpa", "grandma"], moment),
        ...ballGame.residents,
        ...bubblePlay.residents,
        ...plazaPlay.residents,
        ...createDuckFeeding(moment),
        ...createBalloonGuests(balloon, moment),
        ...createStroll(
          route,
          [
            ["dad", 0.55, 1],
            ["skyGirl", 1.3, CHILD],
            ["hatLady", 2.05, 1],
          ],
          0.62,
          moment,
        ),
        ...createStroll(
          route,
          [
            ["grandma", 0.8, 1],
            ["grandpa", 1.7, 1],
          ],
          0.2,
          moment,
        ),
        ...createPassengers(
          boats[0],
          0,
          [
            ["lilacLady", 1],
            ["tealBoy", 1],
          ],
          moment,
        ),
        ...createPassengers(
          boats[1],
          1,
          [
            ["dad", 1],
            ["girl", 0.7],
          ],
          moment,
        ),
      ],
      hearts: createHearts(
        [
          { at: point(BENCHES[3].at), height: 2.2 },
          { at: point(BENCHES[8].at), height: 2.2 },
          { at: point(PICNIC), height: 1.7 },
          { at: boats[0], height: 2.7 },
        ],
        time,
      ),
      bubbles: bubblePlay.bubbles,
      ball: ballGame.ball,
      balloon: plazaPlay.balloon,
    };
  };
}

export type Family = ReturnType<typeof createFamily>;
