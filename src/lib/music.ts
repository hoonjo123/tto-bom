import { getAudioContext, openAudioContext } from "./audioContext";
import { createSwitch } from "./switch";

const BATTLE_MUSIC_URL = "/sounds/battle-calm.mp3";
const VICTORY_SOUND_URL = "/sounds/victory.mp3";
const LOOP_START = 0.15;
const LOOP_SECONDS = (16 * 4 * 60) / 96;
const VOLUME = 0.2;
const DUCKED_VOLUME = 0.05;
const VICTORY_VOLUME = 0.5;
const FADE_SECONDS = 0.25;

const buffers = new Map<string, Promise<AudioBuffer>>();
let isWanted = false;
let isDucked = false;
let gain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;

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

function getTargetVolume(): number {
  if (!isWanted || !musicSwitch.getIsOn()) {
    return 0;
  }
  return isDucked ? DUCKED_VOLUME : VOLUME;
}

function fadeToTarget() {
  const context = getAudioContext();
  if (context && gain) {
    gain.gain.setTargetAtTime(
      getTargetVolume(),
      context.currentTime,
      FADE_SECONDS / 3,
    );
  }
}

function stopSource() {
  const context = getAudioContext();
  if (context && source) {
    source.stop(context.currentTime + FADE_SECONDS * 2);
    source = null;
  }
}

async function play() {
  if (!isWanted || !musicSwitch.getIsOn()) {
    return;
  }
  const target = openAudioContext();
  if (!target) {
    return;
  }
  if (!gain) {
    gain = target.createGain();
    gain.gain.value = 0;
    gain.connect(target.destination);
  }
  void loadBuffer(target, VICTORY_SOUND_URL);
  const music = await loadBuffer(target, BATTLE_MUSIC_URL);
  if (music && !source && isWanted && musicSwitch.getIsOn()) {
    source = target.createBufferSource();
    source.buffer = music;
    source.loop = true;
    source.loopStart = LOOP_START;
    source.loopEnd = LOOP_START + LOOP_SECONDS;
    source.connect(gain);
    source.start(0, LOOP_START);
  }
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

export function startBattleMusic() {
  isWanted = true;
  void play();
  document.addEventListener("visibilitychange", pauseWhenHidden);
  return () => {
    isWanted = false;
    fadeToTarget();
    stopSource();
    document.removeEventListener("visibilitychange", pauseWhenHidden);
  };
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
    fadeToTarget();
    stopSource();
  }
}

export function duckMusic(next: boolean) {
  isDucked = next;
  fadeToTarget();
}
