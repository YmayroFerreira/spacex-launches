/**
 * Lê o número da página que veio na URL (ex.: ?proximos=2).
 * A URL pode ser editada à mão, então qualquer coisa que não seja um inteiro >= 1 vira a página 1.
 */
export function readPageParam(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

/**
 * Lê a página digitada no campo "Ir para a página".
 * Fora do intervalo, vai para a ponta mais próxima (0 → 1; 999 → última);
 * vazio ou não numérico devolve null (não navega).
 */
export function parsePageInput(value: string, totalPages: number): number | null {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  return Math.min(Math.max(Number(text), 1), Math.max(totalPages, 1));
}
