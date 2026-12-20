/**
 * A trava do log (ADR 0027): mudança em texto que já está no jardim precisa de uma linha nova no `historico`.
 * Compara a versão de antes com a de depois e devolve o que falta, em português, para quem vai corrigir.
 * Função pura: quem lê o git é `scripts/registro.mjs`.
 */
import type { Mudanca } from './notas.ts';

export type Versao = {
  titulo: string;
  descricao: string;
  estagio: string;
  plantado: Date;
  historico?: Mudanca[];
  corpo: string;
};

/** Espaço no fim da linha e linha em branco sobrando não são mudança de texto. */
const limpo = (corpo: string) => corpo.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();

const igual = (a: Mudanca, b: Mudanca | undefined) =>
  !!b && a.data.valueOf() === b.data.valueOf() && a.gesto === b.gesto && a.resumo === b.resumo;

export function faltaNoLog(antes: Versao, depois: Versao): string[] {
  const falta: string[] = [];
  const velho = antes.historico ?? [];
  const novo = depois.historico ?? [];

  if (antes.plantado.valueOf() !== depois.plantado.valueOf()) falta.push('"plantado" mudou, e ele nunca muda.');

  // O log só cresce: a linha que já saiu não é reescrita nem apagada.
  if (!velho.every((linha, i) => igual(linha, novo[i]))) {
    falta.push('uma linha antiga do "historico" foi mudada, apagada ou trocada de lugar. Acrescente no fim.');
    return falta;
  }
  const linhas = novo.slice(velho.length);

  const mudou = [
    antes.titulo !== depois.titulo && 'título',
    antes.descricao !== depois.descricao && 'descrição',
    limpo(antes.corpo) !== limpo(depois.corpo) && 'texto',
  ].filter(Boolean);
  if (mudou.length && !linhas.length) {
    falta.push(`mudou ${mudou.join(', ')} sem linha nova no "historico" (regou, podou, merge ou fix).`);
  }
  // Mudar de estágio é dizer que o texto amadureceu: um conserto de vírgula não basta.
  if (antes.estagio !== depois.estagio && !linhas.some((l) => l.gesto !== 'fix')) {
    falta.push(`foi de ${antes.estagio} para ${depois.estagio} sem regou, podou ou merge no "historico".`);
  }
  return falta;
}
