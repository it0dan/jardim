/**
 * Carrega o índice público gerado no build e confere que ele é o que diz ser: esquema
 * estrito (o mesmo do build) e hash do conteúdo. Índice inválido não sobe o servidor.
 */
import { readFileSync } from 'node:fs';
import { hashDoIndice, IndicePublico } from '../src/lib/jardim/esquema-indice.ts';

export function carregaIndice(caminho: string): IndicePublico {
  const indice = IndicePublico.parse(JSON.parse(readFileSync(caminho, 'utf8')));
  if (hashDoIndice(indice) !== indice.hash) throw new Error('hash do índice não confere com o conteúdo');
  return indice;
}
