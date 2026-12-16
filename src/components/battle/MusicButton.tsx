import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import { musicSwitch, toggleMusic } from "@/lib/music";

export function MusicButton({ className }: { className: string }) {
  const isOn = useSyncExternalStore(
    musicSwitch.subscribe,
    musicSwitch.getIsOn,
    () => true,
  );

  return (
    <button
      className={className}
      onClick={toggleMusic}
      aria-label={isOn ? "배경음 끄기" : "배경음 켜기"}
    >
      <Icon name={isOn ? "music" : "musicOff"} />
    </button>
  );
}
