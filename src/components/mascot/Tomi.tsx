"use client";

import { useGrowth } from "@/components/study/StudyProvider";
import { Rabbit, type RabbitPose } from "./Rabbit";

type Props = {
  pose: RabbitPose;
  width: number;
  className?: string;
};

export function Tomi(props: Props) {
  const { current } = useGrowth();

  return <Rabbit {...props} stage={current.id} />;
}
