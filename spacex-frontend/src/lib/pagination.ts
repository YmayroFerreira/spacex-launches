/**
 * Lê o número da página que veio na URL (ex.: ?proximos=2).
 * A URL pode ser editada à mão, então qualquer coisa que não seja um inteiro >= 1 vira a página 1.
 */
export function readPageParam(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}
