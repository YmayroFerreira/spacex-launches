import { describe, expect, it } from 'vitest';
import { parseTagId } from './env';

describe('parseTagId (VITE_CONTENTSQUARE_TAG_ID)', () => {
  it('aceita um ID de letras e números, sem espaços em volta', () => {
    expect(parseTagId('90d53f69593a0')).toBe('90d53f69593a0');
    expect(parseTagId(' 90d53f69593a0 ')).toBe('90d53f69593a0');
  });

  it('trata vazio ou inválido como "não configurado"', () => {
    for (const value of [undefined, '', '   ', 'abc/def', 'abc def', 'x.js?y=1', '<script>']) {
      expect(parseTagId(value)).toBeUndefined();
    }
  });
});
