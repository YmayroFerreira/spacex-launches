/**
 * Cache em memória com tempo de vida (TTL).
 *
 * Três comportamentos importantes:
 * 1. Dado fresco: devolvido direto, sem chamar a fonte.
 * 2. Chamadas simultâneas para a mesma chave: só UMA vai à fonte, as outras esperam a mesma promessa.
 *    Sem isso, 10 usuários chegando juntos com o cache vazio gastariam 10 requisições da LL2.
 * 3. Dado vencido + fonte falhando: devolve o dado vencido ("stale-if-error")
 *    em vez de propagar o erro. Para lançamentos, um dado de minutos atrás é melhor que uma tela de erro.
 */

export interface TtlCacheOptions {
  /** Por quanto tempo um valor é considerado fresco, em milissegundos. */
  ttlMs: number;
  /** Máximo de chaves guardadas; ao passar disso, a mais antiga é descartada. */
  maxEntries?: number;
  /** Relógio injetável, para os testes controlarem o tempo. */
  now?: () => number;
  /** Chamado quando um valor vencido é devolvido porque a fonte falhou. */
  onStaleServed?: (key: string, error: unknown) => void;
}

interface Entry<T> {
  value: T;
  expiresAt: number;
}

export class TtlCache<T> {
  private readonly entries = new Map<string, Entry<T>>();
  private readonly inFlight = new Map<string, Promise<T>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;
  private readonly onStaleServed: ((key: string, error: unknown) => void) | undefined;

  constructor(options: TtlCacheOptions) {
    this.ttlMs = options.ttlMs;
    this.maxEntries = options.maxEntries ?? 200;
    this.now = options.now ?? Date.now;
    this.onStaleServed = options.onStaleServed;
  }

  /** Devolve o valor da chave; se não houver valor fresco, usa `loader` para buscá-lo. */
  getOrLoad(key: string, loader: () => Promise<T>): Promise<T> {
    const entry = this.entries.get(key);
    if (entry && entry.expiresAt > this.now()) {
      return Promise.resolve(entry.value);
    }

    const pending = this.inFlight.get(key);
    if (pending) {
      return pending;
    }

    // Promise.resolve().then(loader) garante que o loader rode de forma assíncrona,
    // então a promessa já está registrada em `inFlight` antes de qualquer resultado.
    const promise = Promise.resolve()
      .then(loader)
      .then(
        (value) => {
          this.set(key, value);
          return value;
        },
        (error: unknown) => {
          if (entry) {
            this.onStaleServed?.(key, error);
            return entry.value;
          }
          throw error;
        },
      )
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  get size(): number {
    return this.entries.size;
  }

  /**
   * Grava um valor direto no cache, sem passar pelo loader. Usado para "pré-aquecer" o cache:
   * ao buscar uma página, o service já guarda cada lançamento dela pelo id.
   */
  set(key: string, value: T): void {
    // Apaga antes de inserir para a chave ir para o fim da ordem de inserção do Map.
    this.entries.delete(key);
    this.entries.set(key, { value, expiresAt: this.now() + this.ttlMs });

    // Map mantém a ordem de inserção: a primeira chave é a mais antiga.
    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
  }
}
