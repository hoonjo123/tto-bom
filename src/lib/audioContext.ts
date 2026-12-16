let context: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  return context;
}

export function openAudioContext(): AudioContext | null {
  if (!("AudioContext" in window)) {
    return null;
  }
  context ??= new AudioContext();
  void context.resume();
  return context;
}
