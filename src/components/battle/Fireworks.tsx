import { useEffect, useRef } from "react";
import styles from "./Fireworks.module.css";

type Particle = {
  bornAt: number;
  life: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  gravity: number;
  drag: number;
  size: number;
  spin: number;
  color: string;
  isPaper: boolean;
};

const COLORS = ["#6ccbf2", "#ff9d94", "#ffcf56", "#8fd9ae", "#b9a8f5", "#ff8fb1"];
const BURSTS = [
  { at: 0.25, x: 0.24, y: 0.3 },
  { at: 0.75, x: 0.77, y: 0.24 },
  { at: 1.3, x: 0.5, y: 0.42 },
  { at: 1.9, x: 0.18, y: 0.5 },
  { at: 2.5, x: 0.82, y: 0.46 },
  { at: 3.1, x: 0.5, y: 0.26 },
];
const SPARK_COUNT = 46;
const PAPER_COUNT = 90;
const TOTAL_SECONDS = 6.5;

function pickColor(): string {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

function createSparks(width: number, height: number): Particle[] {
  return BURSTS.flatMap(({ at, x, y }) => {
    const colors = [pickColor(), pickColor()];
    return Array.from({ length: SPARK_COUNT }, (_, index) => {
      const angle = (index / SPARK_COUNT) * Math.PI * 2;
      const speed = (index % 2 === 0 ? 330 : 200) * (0.85 + Math.random() * 0.3);
      return {
        bornAt: at,
        life: 1.1 + Math.random() * 0.5,
        x: x * width,
        y: y * height,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        gravity: 90,
        drag: 2.4,
        size: 3 + Math.random() * 2.5,
        spin: 0,
        color: colors[index % 2],
        isPaper: false,
      };
    });
  });
}

function createPapers(width: number, height: number): Particle[] {
  return Array.from({ length: PAPER_COUNT }, (_, index) => {
    const isLeft = index % 2 === 0;
    return {
      bornAt: Math.random() * 0.7,
      life: 3.6 + Math.random() * 1.6,
      x: isLeft ? -10 : width + 10,
      y: height * (0.6 + Math.random() * 0.2),
      speedX: (isLeft ? 1 : -1) * width * (0.15 + Math.random() * 1.35),
      speedY: -height * (0.55 + Math.random() * 0.8),
      gravity: 230,
      drag: 1.5,
      size: 7 + Math.random() * 5,
      spin: 3 + Math.random() * 6,
      color: pickColor(),
      isPaper: true,
    };
  });
}

function draw(
  context: CanvasRenderingContext2D,
  particle: Particle,
  age: number,
) {
  const { drag, gravity, size, spin } = particle;
  const slowed = (1 - Math.exp(-drag * age)) / drag;
  const x = particle.x + particle.speedX * slowed;
  const y =
    particle.y + particle.speedY * slowed + (gravity * (age - slowed)) / drag;

  context.globalAlpha = Math.min((1 - age / particle.life) * 2.5, 1);
  context.fillStyle = particle.color;
  context.beginPath();
  if (particle.isPaper) {
    const width = size * Math.abs(Math.cos(age * spin)) + 1.5;
    context.save();
    context.translate(x, y);
    context.rotate(age * spin * 0.6);
    context.roundRect(-width / 2, -size * 0.7, width, size * 1.4, 1.5);
    context.restore();
  } else {
    context.arc(x, y, size, 0, Math.PI * 2);
  }
  context.fill();
}

export function Fireworks({ hasBursts }: { hasBursts: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (
      !canvas ||
      !context ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const { innerWidth: width, innerHeight: height } = window;
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.scale(ratio, ratio);

    const particles = [
      ...(hasBursts ? createSparks(width, height) : []),
      ...createPapers(width, height),
    ];
    const startedAt = performance.now();
    let frame = 0;

    const render = () => {
      const seconds = (performance.now() - startedAt) / 1000;
      context.clearRect(0, 0, width, height);
      particles.forEach((particle) => {
        const age = seconds - particle.bornAt;
        if (age >= 0 && age < particle.life) {
          draw(context, particle, age);
        }
      });
      if (seconds < TOTAL_SECONDS) {
        frame = requestAnimationFrame(render);
      }
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [hasBursts]);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
