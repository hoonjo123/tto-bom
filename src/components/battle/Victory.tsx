import { useEffect } from "react";
import { playVictorySound } from "@/lib/music";
import { Fireworks } from "./Fireworks";

export function Victory() {
  useEffect(() => playVictorySound(), []);

  return <Fireworks hasBursts />;
}
