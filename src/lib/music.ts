import { getAudioContext, openAudioContext } from "./audioContext";
import { createSwitch } from "./switch";

type Track = {
  url: string;
  seconds: number;
  volume: number;
  duckedVolume: number;
};

type Player = {
  track: Track;
  gain: GainNode;
  source: AudioBufferSourceNode;
};

const BATTLE_TRACK: Track = {
  url: "/sounds/battle-calm.mp3",
  seconds: (16 * 4 * 60) / 96,
  volume: 0.2,
  duckedVolume: 0.05,
};

const PARK_VOLUME = { volume: 0.32, duckedVolume: 0.1 };

const PARK_TRACKS = {
  spring: {
    url: "/sounds/park.mp3",
    seconds: (24 * 4 * 60) / 66,
    ...PARK_VOLUME,
  },
  waltz: {
    url: "/sounds/park-waltz.mp3",
    seconds: (32 * 3 * 60) / 88,
    ...PARK_VOLUME,
  },
  bossa: {
    url: "/sounds/park-bossa.mp3",
    seconds: (32 * 4 * 60) / 116,
    ...PARK_VOLUME,
  },
  lullaby: {
    url: "/sounds/park-lullaby.mp3",
    seconds: (16 * 4 * 60) / 58,
    ...PARK_VOLUME,
  },
  breeze: {
    url: "/sounds/park-breeze.mp3",
    seconds: 72,
    ...PARK_VOLUME,
  },
} satisfies Record<string, Track>;

export type ParkSong = keyof typeof PARK_TRACKS;

export const PARK_SONGS: { id: ParkSong; label: string }[] = [
  { id: "spring", label: "봄 산책" },
  { id: "waltz", label: "벚꽃 왈츠" },
  { id: "bossa", label: "카페 보사노바" },
  { id: "lullaby", label: "별밤 자장가" },
  { id: "breeze", label: "바람과 새소리" },
];

const SONG_KEY = "ttobom:park-song";

const VICTORY_SOUND_URL = "/sounds/victory.mp3";
const LOOP_START = 0.15;
const VICTORY_VOLUME = 0.5;
const FADE_SECONDS = 0.25;

const buffers = new Map<string, Promise<AudioBuffer>>();
let wanted: Track | null = null;
let isDucked = false;
let player: Player | null = null;
let song: ParkSong | null = null;
const songListeners = new Set<() => void>();

export const musicSwitch = createSwitch("ttobom:music");

async function fetchBuffer(
  target: AudioContext,
  url: string,
): Promise<AudioBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("소리를 불러오지 못했습니다.");
  }
  return target.decodeAudioData(await response.arrayBuffer());
}

async function loadBuffer(
  target: AudioContext,
  url: string,
): Promise<AudioBuffer | null> {
  const loading = buffers.get(url) ?? fetchBuffer(target, url);
  buffers.set(url, loading);
  try {
    return await loading;
  } catch {
    buffers.delete(url);
    return null;
  }
}

function fadeTo(gain: GainNode, volume: number) {
  const context = getAudioContext();
  if (context) {
    gain.gain.setTargetAtTime(volume, context.currentTime, FADE_SECONDS / 3);
  }
}

function fadeToTarget() {
  if (player) {
    const { track, gain } = player;
    fadeTo(gain, isDucked ? track.duckedVolume : track.volume);
  }
}

function stopPlayer() {
  const context = getAudioContext();
  if (context && player) {
    fadeTo(player.gain, 0);
    player.source.stop(context.currentTime + FADE_SECONDS * 2);
    player = null;
  }
}

async function play() {
  const track = wanted;
  if (!track || !musicSwitch.getIsOn()) {
    return;
  }
  const target = openAudioContext();
  if (!target) {
    return;
  }
  if (track === BATTLE_TRACK) {
    void loadBuffer(target, VICTORY_SOUND_URL);
  }
  const music = await loadBuffer(target, track.url);
  if (!music || player || wanted !== track || !musicSwitch.getIsOn()) {
    return;
  }
  const gain = target.createGain();
  gain.gain.value = 0;
  gain.connect(target.destination);
  const source = target.createBufferSource();
  source.buffer = music;
  source.loop = true;
  source.loopStart = LOOP_START;
  source.loopEnd = LOOP_START + track.seconds;
  source.connect(gain);
  source.start(0, LOOP_START);
  player = { track, gain, source };
  fadeToTarget();
}

function pauseWhenHidden() {
  const context = getAudioContext();
  if (document.visibilityState === "hidden") {
    void context?.suspend();
  } else {
    void context?.resume();
  }
}

function startTrack(track: Track) {
  wanted = track;
  void play();
  document.addEventListener("visibilitychange", pauseWhenHidden);
  return () => {
    wanted = null;
    stopPlayer();
    document.removeEventListener("visibilitychange", pauseWhenHidden);
  };
}

export function startBattleMusic() {
  return startTrack(BATTLE_TRACK);
}

function readParkSong(): ParkSong {
  try {
    const saved = window.localStorage.getItem(SONG_KEY);
    return PARK_SONGS.find(({ id }) => id === saved)?.id ?? "spring";
  } catch {
    return "spring";
  }
}

export function getParkSong(): ParkSong {
  song ??= readParkSong();
  return song;
}

export function subscribeParkSong(listener: () => void) {
  songListeners.add(listener);
  return () => {
    songListeners.delete(listener);
  };
}

export function startParkMusic() {
  return startTrack(PARK_TRACKS[getParkSong()]);
}

function saveParkSong(next: ParkSong) {
  try {
    window.localStorage.setItem(SONG_KEY, next);
  } catch {
    return;
  }
}

export function chooseParkSong(next: ParkSong) {
  song = next;
  songListeners.forEach((listener) => listener());
  saveParkSong(next);
  const track = PARK_TRACKS[next];
  if (player?.track !== track) {
    stopPlayer();
  }
  wanted = track;
  if (musicSwitch.getIsOn()) {
    void play();
  } else {
    toggleMusic();
  }
}

export function wakeMusic() {
  const context = getAudioContext();
  if (context?.state === "suspended") {
    void context.resume();
  }
}

export function playVictorySound() {
  const target = musicSwitch.getIsOn() ? openAudioContext() : null;
  if (!target) {
    return;
  }
  const volume = target.createGain();
  volume.gain.value = VICTORY_VOLUME;
  volume.connect(target.destination);
  let isStopped = false;
  let cheer: AudioBufferSourceNode | null = null;

  void loadBuffer(target, VICTORY_SOUND_URL).then((sound) => {
    if (sound && !isStopped) {
      cheer = target.createBufferSource();
      cheer.buffer = sound;
      cheer.connect(volume);
      cheer.start();
    }
  });
  return () => {
    isStopped = true;
    volume.gain.setTargetAtTime(0, target.currentTime, FADE_SECONDS / 3);
    cheer?.stop(target.currentTime + FADE_SECONDS * 2);
  };
}

export function toggleMusic() {
  if (musicSwitch.toggle()) {
    void play();
  } else {
    stopPlayer();
  }
}

export function duckMusic(next: boolean) {
  isDucked = next;
  fadeToTarget();
}
