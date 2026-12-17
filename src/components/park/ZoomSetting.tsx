import type { Zoom } from "@/lib/park/camera";
import styles from "./ZoomSetting.module.css";

const ZOOMS: { id: Zoom; label: string }[] = [
  { id: "near", label: "가까이" },
  { id: "middle", label: "중간" },
  { id: "far", label: "멀리" },
];

type Props = {
  zoom: Zoom;
  onChange: (zoom: Zoom) => void;
};

export function ZoomSetting({ zoom, onChange }: Props) {
  return (
    <div className={styles.group} role="group" aria-label="카메라 거리">
      {ZOOMS.map(({ id, label }) => (
        <button
          key={id}
          className={styles.option}
          aria-pressed={zoom === id}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
