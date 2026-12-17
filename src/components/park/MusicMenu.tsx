import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  chooseParkSong,
  getParkSong,
  musicSwitch,
  PARK_SONGS,
  subscribeParkSong,
  toggleMusic,
} from "@/lib/music";
import styles from "./MusicMenu.module.css";

type Props = {
  isOpen: boolean;
  onToggle: () => void;
};

export function MusicMenu({ isOpen, onToggle }: Props) {
  const isOn = useSyncExternalStore(
    musicSwitch.subscribe,
    musicSwitch.getIsOn,
    () => true,
  );
  const song = useSyncExternalStore(
    subscribeParkSong,
    getParkSong,
    () => "spring" as const,
  );

  const turnOff = () => {
    if (isOn) {
      toggleMusic();
    }
  };

  return (
    <div className={styles.menu}>
      <button
        className={styles.button}
        aria-label="음악 고르기"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <Icon name={isOn ? "music" : "musicOff"} />
      </button>
      {isOpen && (
        <div className={styles.list} role="group" aria-label="음악">
          {PARK_SONGS.map(({ id, label }) => (
            <button
              key={id}
              className={styles.song}
              aria-pressed={isOn && song === id}
              onClick={() => chooseParkSong(id)}
            >
              {label}
            </button>
          ))}
          <button
            className={styles.song}
            aria-pressed={!isOn}
            onClick={turnOff}
          >
            끄기
          </button>
        </div>
      )}
    </div>
  );
}
