const PATHS = {
  trail: "M7 20c0-5 10-5 10-9s-8-3-8-7",
  book: "M5 5h11a3 3 0 0 1 3 3v11H8a3 3 0 0 1-3-3zM9 10h6",
  note: "M6 4h12v16H6zM9.5 9l5 5M14.5 9l-5 5",
  blossom:
    "M12 21v-8M5 21h14M12 4a4.5 4.5 0 0 1 4.4 3.6a3.4 3.4 0 0 1-1 6.4H8.6a3.4 3.4 0 0 1-1-6.4A4.5 4.5 0 0 1 12 4z",
  person:
    "M12 4.5a3.8 3.8 0 1 1 0 7.6a3.8 3.8 0 0 1 0-7.6M5 20c1-5 4-6 7-6s6 1 7 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  review: "M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5",
  jump: "M12 19V6M6 11.5L12 5.5l6 6",
  down: "M12 5v13M6 12.5l6 6 6-6",
  bike: "M6 13.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M18 13.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M6 17l3.5-7h6.5l-4 7zM9.5 10L8.5 7H6.5M18 17l-3-11h3",
  wings:
    "M11 19c-.6-6.6-3.6-11-9-13.5c0 3.2.7 5.4 2.3 7c-.6.1-1.2 0-1.7-.2c.7 2.2 2.2 3.5 4.3 3.8c-.4.4-1 .5-1.6.5c1.3 1.5 3.3 2.3 5.7 2.4zM13 19c.6-6.6 3.6-11 9-13.5c0 3.2-.7 5.4-2.3 7c.6.1 1.2 0 1.7-.2c-.7 2.2-2.2 3.5-4.3 3.8c.4.4 1 .5 1.6.5c-1.3 1.5-3.3 2.3-5.7 2.4z",
  close: "M5 5l14 14M19 5L5 19",
  previous: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  sound:
    "M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  music:
    "M9 18V6l10-2v12M9 18a2.6 2.2 0 1 1-5.2 0a2.6 2.2 0 0 1 5.2 0M19 16a2.6 2.2 0 1 1-5.2 0a2.6 2.2 0 0 1 5.2 0",
  musicOff:
    "M9 18V6l10-2v12M9 18a2.6 2.2 0 1 1-5.2 0a2.6 2.2 0 0 1 5.2 0M19 16a2.6 2.2 0 1 1-5.2 0a2.6 2.2 0 0 1 5.2 0M3 3l18 18",
} as const;

type Props = {
  name: keyof typeof PATHS;
  size?: number;
};

export function Icon({ name, size = 24 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
