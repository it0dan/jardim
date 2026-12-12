/**
 * Limite de uso por IP: balde de fichas em memória (uma instância basta, ADR 0008).
 * Cada requisição gasta uma ficha; o balde se enche a `porSegundo` até `capacidade`.
 *
 * A memória é limitada: no máximo `maxChaves` IPs; acima disso, sai o mais antigo.
 * Somado ao limite da borda (Cloudflare), não no lugar dele.
 */
export type Consumo = {
  ok: boolean;
  /** Fichas inteiras que sobraram. */
  restante: number;
  /** Segundos até o balde encher de novo (o `t` do cabeçalho RateLimit). */
  ateCheio: number;
  /** Segundos até a próxima ficha, quando recusado (o `Retry-After`). */
  tenteEm: number;
};

export type Limitador = {
  capacidade: number;
  janela: number;
  consome(chave: string): Consumo;
};

export function criaLimitador({ capacidade = 60, porSegundo = 1, maxChaves = 10_000, agora = () => Date.now() } = {}): Limitador {
  const baldes = new Map<string, { fichas: number; em: number }>();

  return {
    capacidade,
    /** Segundos para encher do zero: a janela anunciada em RateLimit-Policy. */
    janela: Math.ceil(capacidade / porSegundo),
    consome(chave) {
      const t = agora() / 1000;
      const atual = baldes.get(chave);
      let fichas = atual ? Math.min(capacidade, atual.fichas + (t - atual.em) * porSegundo) : capacidade;

      // Reinsere no fim: o Map fica em ordem de uso, e o primeiro é o mais antigo.
      baldes.delete(chave);
      if (baldes.size >= maxChaves) baldes.delete(baldes.keys().next().value!);

      const ok = fichas >= 1;
      if (ok) fichas -= 1;
      baldes.set(chave, { fichas, em: t });
      return {
        ok,
        restante: Math.floor(fichas),
        ateCheio: Math.ceil((capacidade - fichas) / porSegundo),
        tenteEm: ok ? 0 : Math.max(1, Math.ceil((1 - fichas) / porSegundo)),
      };
    },
  };
}
