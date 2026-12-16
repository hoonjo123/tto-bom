import { ACCENTS, getAccentChoice, type Accent } from "./accent";
import { duckMusic } from "./music";

let current: SpeechSynthesisUtterance | null = null;
let lastMixed: { text: string; accent: Accent } | null = null;

export function canSpeak(): boolean {
  return "speechSynthesis" in window;
}

function findVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis
    .getVoices()
    .filter(({ lang }) => lang.replace("_", "-") === accent);
  return voices.find((voice) => voice.default) ?? voices[0];
}

export function getAvailableAccents(): Accent[] {
  return canSpeak()
    ? ACCENTS.map(({ id }) => id).filter((id) => findVoice(id))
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

function pickMixedAccent(text: string): Accent {
  if (lastMixed?.text === text) {
    return lastMixed.accent;
  }
  const accents = getAvailableAccents();
  const accent = accents[Math.floor(Math.random() * accents.length)] ?? "en-US";
  lastMixed = { text, accent };
  return accent;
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
  const choice = getAccentChoice();
  const accent = choice === "mixed" ? pickMixedAccent(text) : choice;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  utterance.voice = findVoice(accent) ?? null;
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
