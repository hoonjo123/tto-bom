const MALE_NAMES =
  /\b(male|david|mark|guy|andrew|brian|christopher|eric|roger|steffan|ryan|thomas|george|william|james|aaron|arthur|daniel|gordon|evan|nathan|tom|oliver|lee|alex)/i;

function isMaleVoice({ name }: Pick<SpeechSynthesisVoice, "name">): boolean {
  return MALE_NAMES.test(name);
}

function pickDefault(voices: SpeechSynthesisVoice[]) {
  return voices.find((voice) => voice.default) ?? voices[0];
}

export function pickRandomVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  const male = voices.filter(isMaleVoice);
  const female = voices.filter((voice) => !isMaleVoice(voice));
  if (male.length === 0 || female.length === 0) {
    return pickDefault(voices);
  }
  return pickDefault(Math.random() < 0.5 ? male : female);
}
