let shouldWalk = false;

export function requestWalk() {
  shouldWalk = true;
}

export function consumeWalk(): boolean {
  const result = shouldWalk;
  shouldWalk = false;
  return result;
}
