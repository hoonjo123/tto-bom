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

const PARK_TRACK: Track = {
  url: "/sounds/forest-sparrow.mp3",
  seconds: 60,
  volume: 0.12,
  duckedVolume: 0.04,
};

const VICTORY_SOUND_URL = "/sounds/victory.mp3";
const LOOP_START = 0.15;
const VICTORY_VOLUME = 0.5;
const FADE_SECONDS = 0.25;

const buffers = new Map<string, Promise<AudioBuffer>>();
let wanted: Track | null = null;
let isDucked = false;
let player: Player | null = null;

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

export function startParkSound() {
  return startTrack(PARK_TRACK);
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
