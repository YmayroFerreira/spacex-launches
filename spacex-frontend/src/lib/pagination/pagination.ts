export function readPageParam(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

export function parsePageInput(value: string, totalPages: number): number | null {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  return Math.min(Math.max(Number(text), 1), Math.max(totalPages, 1));
}
