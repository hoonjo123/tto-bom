"use client";

import { useEffect } from "react";
import { useGrowth } from "@/components/study/StudyProvider";
import { getRabbitImage, RABBIT_POSES } from "./Rabbit";

export function TomiPreload() {
  const { current } = useGrowth();

  useEffect(() => {
    RABBIT_POSES.forEach((pose) => {
      new Image().src = getRabbitImage(current.id, pose);
    });
  }, [current.id]);

  return null;
}
