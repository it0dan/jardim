/**
 * Adaptador de leitura: as notas como arquivos em conteudo/textos/. Fica fora do astro:content porque
 * os plugins de Markdown e os testes também precisam dele.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from 'astro/markdown';
import { publicada, type MapaDeNotas } from '../../nucleo/notas.ts';

/**
 * Pasta das notas, relativa à raiz do projeto. Os testes geram o site com JARDIM_NOTAS apontando para
 * tests/fixtures/ (ver tests/entrega/vazamento.spec.ts); no uso normal, nunca defina.
 */
export const PASTA_NOTAS = process.env.JARDIM_NOTAS ?? 'conteudo/textos';

/**
 * Frontmatter como YAML de verdade, com o mesmo parser do loader de conteúdo do Astro:
 * comentários, aspas e `#` são lidos igual nos dois lados.
 */
export function lerNota(arquivo: string): { frontmatter: Record<string, any>; content: string } {
  try {
    return parseFrontmatter(readFileSync(arquivo, 'utf8'));
  } catch (erro) {
    throw new Error(`[jardim] frontmatter inválido em ${arquivo}: ${erro instanceof Error ? erro.message : erro}`);
  }
}

/**
 * Lê o frontmatter das notas direto do disco (o plugin de Markdown roda fora do astro:content).
 * Só o necessário para resolver conexões: idioma, slug e se está publicada.
 */
export function mapaDeNotas(pasta: string = PASTA_NOTAS): MapaDeNotas {
  const mapa: MapaDeNotas = new Map();
  for (const idioma of readdirSync(pasta)) {
    for (const arquivo of readdirSync(join(pasta, idioma))) {
      if (!/\.mdx?$/.test(arquivo)) continue;
      const slug = arquivo.replace(/\.mdx?$/, '');
      const { frontmatter: fm } = lerNota(join(pasta, idioma, arquivo));
      mapa.set(`${idioma}/${slug}`, { idioma, slug, titulo: String(fm.titulo ?? slug), publicar: publicada(fm) });
    }
  }
  return mapa;
}
