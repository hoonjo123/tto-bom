import {
  ACCENTS,
  getAccentChoice,
  type Accent,
  type AccentChoice,
} from "./accent";
import { duckMusic } from "./music";
import { pickRandomVoice } from "./voice";

let current: SpeechSynthesisUtterance | null = null;
let last: {
  text: string;
  choice: AccentChoice;
  accent: Accent;
  voice: SpeechSynthesisVoice | null;
} | null = null;

export function canSpeak(): boolean {
  return "speechSynthesis" in window;
}

function getVoices(accent: Accent): SpeechSynthesisVoice[] {
  return window.speechSynthesis
    .getVoices()
    .filter(({ lang }) => lang.replace("_", "-") === accent);
}

export function getAvailableAccents(): Accent[] {
  return canSpeak()
    ? ACCENTS.map(({ id }) => id).filter((id) => getVoices(id).length > 0)
    : [];
}

export function subscribeVoices(listener: () => void) {
  if (!canSpeak()) {
    return () => {};
  }
  window.speechSynthesis.addEventListener("voiceschanged", listener);
  return () =>
    window.speechSynthesis.removeEventListener("voiceschanged", listener);
}

function pickMixedAccent(): Accent {
  const accents = getAvailableAccents();
  return accents[Math.floor(Math.random() * accents.length)] ?? "en-US";
}

function getSpeaker(text: string) {
  const choice = getAccentChoice();
  if (last?.text === text && last.choice === choice && last.voice) {
    return last;
  }
  const accent = choice === "mixed" ? pickMixedAccent() : choice;
  const voice = pickRandomVoice(getVoices(accent)) ?? null;
  last = { text, choice, accent, voice };
  return last;
}

export function stopSpeaking() {
  if (!canSpeak()) {
    return;
  }
  current = null;
  window.speechSynthesis.cancel();
  duckMusic(false);
}

export function speak(text: string) {
  if (!canSpeak()) {
    return;
  }
  const { accent, voice } = getSpeaker(text);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  utterance.voice = voice;
  utterance.rate = 0.95;
  const finish = () => {
    if (current === utterance) {
      duckMusic(false);
    }
  };
  utterance.onstart = () => duckMusic(true);
  utterance.onend = finish;
  utterance.onerror = finish;
  current = utterance;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
