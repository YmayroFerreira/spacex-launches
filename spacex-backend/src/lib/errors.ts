/**
 * Erros da aplicação com o status HTTP que devem gerar.
 * O tratador global de erros (app.ts) converte cada um na resposta adequada.
 */

/** A fonte externa (Launch Library 2) falhou, demorou demais ou respondeu algo inesperado. */
export class UpstreamError extends Error {
  /** Status que a NOSSA API devolve: 502 (Bad Gateway) por padrão, 503 quando a LL2 limita o uso. */
  readonly statusCode: number;
  /** Status que a LL2 devolveu, quando houve resposta. */
  readonly upstreamStatus: number | undefined;

  constructor(message: string, options: { statusCode?: number; upstreamStatus?: number; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = 'UpstreamError';
    this.statusCode = options.statusCode ?? 502;
    this.upstreamStatus = options.upstreamStatus;
  }
}

/** O recurso pedido não existe (ex.: nenhum lançamento futuro cadastrado). */
export class NotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}
