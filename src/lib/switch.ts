export type Switch = {
  getIsOn: () => boolean;
  subscribe: (listener: () => void) => () => void;
  toggle: () => boolean;
};

function readIsOn(storageKey: string): boolean {
  try {
    return window.localStorage.getItem(storageKey) !== "off";
  } catch {
    return true;
  }
}

function saveIsOn(storageKey: string, isOn: boolean) {
  try {
    window.localStorage.setItem(storageKey, isOn ? "on" : "off");
  } catch {
    return;
  }
}

export function createSwitch(storageKey: string): Switch {
  const listeners = new Set<() => void>();
  let isOn: boolean | null = null;

  const getIsOn = () => {
    isOn ??= readIsOn(storageKey);
    return isOn;
  };

  return {
    getIsOn,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    toggle: () => {
      const next = !getIsOn();
      isOn = next;
      saveIsOn(storageKey, next);
      listeners.forEach((listener) => listener());
      return next;
    },
  };
}
