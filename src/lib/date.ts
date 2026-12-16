const DAY_MS = 24 * 60 * 60 * 1000;

function parse(dateKey: string): [number, number, number] {
  const [year, month, day] = dateKey.split("-").map(Number);
  return [year, month, day];
}

export function toDateKey(date: Date): string {
  return date.toLocaleDateString("sv-SE");
}

export function addDays(dateKey: string, days: number): string {
  const [year, month, day] = parse(dateKey);
  return toDateKey(new Date(year, month - 1, day + days));
}

export function diffDays(from: string, to: string): number {
  const toUtc = (dateKey: string) => {
    const [year, month, day] = parse(dateKey);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

export function formatDate(dateKey: string): string {
  const [, month, day] = parse(dateKey);
  return `${month}월 ${day}일`;
}
