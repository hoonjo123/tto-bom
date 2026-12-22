import Image from "next/image";
import type { GrowthStage } from "@/lib/growth";

export const RABBIT_POSES = [
  "hello",
  "walk",
  "read",
  "happy",
  "comfort",
  "faint",
] as const;

export type RabbitPose = (typeof RABBIT_POSES)[number];

type Props = {
  pose: RabbitPose;
  size: number;
  stage?: GrowthStage;
  className?: string;
};

const IMAGE_WIDTH = 278;
const IMAGE_HEIGHTS: Record<GrowthStage, number> = {
  baby: 326,
  kid: 408,
  teen: 470,
  adult: 499,
  master: 499,
};

export function getRabbitImage(stage: GrowthStage, pose: RabbitPose): string {
  return `/tomi/${stage}-${pose}.webp`;
}

export function Rabbit({ pose, size, stage = "teen", className }: Props) {
  const scale = size / IMAGE_HEIGHTS.adult;

  return (
    <Image
      className={className}
      src={getRabbitImage(stage, pose)}
      width={Math.round(IMAGE_WIDTH * scale)}
      height={Math.round(IMAGE_HEIGHTS[stage] * scale)}
      alt=""
      unoptimized
      loading="eager"
      draggable={false}
    />
  );
}
