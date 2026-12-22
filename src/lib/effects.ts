import { openAudioContext } from "./audioContext";
import { createSwitch } from "./switch";

type Note = {
  frequency: number;
  at: number;
  seconds: number;
  volume: number;
};

const BELL_PARTIALS = [
  { ratio: 1, volume: 1 },
  { ratio: 2, volume: 0.32 },
  { ratio: 3.01, volume: 0.12 },
];
const SOFT_PARTIALS = [
  { ratio: 1, volume: 1 },
  { ratio: 2, volume: 0.12 },
];
const STREAK_SEMITONES = [0, 2, 4, 5, 7];

export const effectSwitch = createSwitch("ttobom:effects");

function playNotes(notes: Note[], partials: typeof BELL_PARTIALS) {
  const context = effectSwitch.getIsOn() ? openAudioContext() : null;
  if (!context) {
    return;
  }
  const now = context.currentTime + 0.01;
  notes.forEach(({ frequency, at, seconds, volume }) => {
    partials.forEach((partial) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startAt = now + at;
      const endAt = startAt + seconds / Math.sqrt(partial.ratio);
      oscillator.frequency.value = frequency * partial.ratio;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(
        volume * partial.volume,
        startAt + 0.008,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(startAt);
      oscillator.stop(endAt);
    });
  });
}

function playRustle(seconds: number, volume: number) {
  const context = effectSwitch.getIsOn() ? openAudioContext() : null;
  if (!context) {
    return;
  }
  const length = Math.round(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const startAt = context.currentTime + 0.01;
  const endAt = startAt + seconds;
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(900, startAt);
  filter.frequency.exponentialRampToValueAtTime(5200, startAt + seconds * 0.45);
  filter.frequency.exponentialRampToValueAtTime(2200, endAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + seconds * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(startAt);
}

export function playCorrectSound(streak: number) {
  const step = Math.min(streak, STREAK_SEMITONES.length) - 1;
  const pitch = 2 ** (STREAK_SEMITONES[Math.max(step, 0)] / 12);
  playNotes(
    [
      { frequency: 987.77 * pitch, at: 0, seconds: 0.35, volume: 0.2 },
      { frequency: 1318.51 * pitch, at: 0.09, seconds: 0.75, volume: 0.24 },
    ],
    BELL_PARTIALS,
  );
}

export function playWrongSound() {
  playNotes(
    [
      { frequency: 311.13, at: 0, seconds: 0.22, volume: 0.26 },
      { frequency: 233.08, at: 0.13, seconds: 0.38, volume: 0.26 },
    ],
    SOFT_PARTIALS,
  );
}

export function playMatchSound() {
  playNotes(
    [{ frequency: 1318.51, at: 0, seconds: 0.4, volume: 0.14 }],
    BELL_PARTIALS,
  );
}

export function playFinishSound() {
  playNotes(
    [
      { frequency: 523.25, at: 0, seconds: 0.4, volume: 0.18 },
      { frequency: 659.26, at: 0.11, seconds: 0.4, volume: 0.18 },
      { frequency: 783.99, at: 0.22, seconds: 0.4, volume: 0.18 },
      { frequency: 1046.5, at: 0.33, seconds: 1.3, volume: 0.2 },
      { frequency: 1318.51, at: 0.33, seconds: 1.3, volume: 0.12 },
      { frequency: 783.99, at: 0.33, seconds: 1.3, volume: 0.12 },
    ],
    BELL_PARTIALS,
  );
}

export function playJumpSound() {
  playNotes(
    [
      { frequency: 392, at: 0, seconds: 0.12, volume: 0.07 },
      { frequency: 587.33, at: 0.06, seconds: 0.2, volume: 0.07 },
    ],
    SOFT_PARTIALS,
  );
}

export function playCoinSound() {
  playNotes(
    [
      { frequency: 1975.53, at: 0, seconds: 0.12, volume: 0.08 },
      { frequency: 2637.02, at: 0.08, seconds: 0.5, volume: 0.09 },
    ],
    BELL_PARTIALS,
  );
}

export function playCarrotSound() {
  playNotes(
    [1174.66, 1567.98, 2349.32].map((frequency, index) => ({
      frequency,
      at: index * 0.07,
      seconds: 0.45,
      volume: 0.08,
    })),
    BELL_PARTIALS,
  );
}

export function playSplashSound() {
  playNotes(
    [
      { frequency: 440, at: 0, seconds: 0.1, volume: 0.16 },
      { frequency: 659.26, at: 0.07, seconds: 0.14, volume: 0.12 },
    ],
    SOFT_PARTIALS,
  );
  playNotes(
    [1046.5, 1318.51, 1567.98, 2093].map((frequency, index) => ({
      frequency,
      at: 0.4 + index * 0.13,
      seconds: 0.9,
      volume: 0.07,
    })),
    BELL_PARTIALS,
  );
}

export function playCupSound() {
  playNotes(
    [
      { frequency: 2349.32, at: 0, seconds: 0.25, volume: 0.05 },
      { frequency: 2793.83, at: 0.09, seconds: 0.35, volume: 0.04 },
    ],
    BELL_PARTIALS,
  );
}

export function playBellSound() {
  playNotes(
    [0, 0.09, 0.18, 0.42, 0.51, 0.6].map((at, index) => ({
      frequency: index % 2 === 0 ? 2217.46 : 2489.02,
      at,
      seconds: 0.5,
      volume: 0.055,
    })),
    BELL_PARTIALS,
  );
}

export function playWingSound() {
  playRustle(1.5, 0.11);
  playNotes(
    [
      523.25, 587.33, 659.26, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98,
      1760, 2093, 2349.32,
    ].map((frequency, index) => ({
      frequency,
      at: 0.1 + index * 0.075,
      seconds: 1.6,
      volume: 0.04 + index * 0.002,
    })),
    SOFT_PARTIALS,
  );
}

export function playLiftSound() {
  playNotes(
    [523.25, 659.26, 783.99, 1046.5, 1318.51].map((frequency, index) => ({
      frequency,
      at: index * 0.16,
      seconds: 1,
      volume: 0.07,
    })),
    SOFT_PARTIALS,
  );
}
