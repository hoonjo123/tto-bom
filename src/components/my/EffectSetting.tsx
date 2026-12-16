"use client";

import { useSyncExternalStore } from "react";
import { effectSwitch, playCorrectSound } from "@/lib/effects";
import styles from "./EffectSetting.module.css";

export function EffectSetting() {
  const isOn = useSyncExternalStore(
    effectSwitch.subscribe,
    effectSwitch.getIsOn,
    () => true,
  );

  const toggle = () => {
    if (effectSwitch.toggle()) {
      playCorrectSound(1);
    }
  };

  return (
    <button
      className={styles.setting}
      role="switch"
      aria-checked={isOn}
      onClick={toggle}
    >
      효과음
      <span className={styles.track}>
        <span className={styles.knob} />
      </span>
    </button>
  );
}
