import { getCollection } from 'astro:content';

/** Palestras da mais recente para a mais antiga; com `limite`, só as primeiras. */
export async function palestrasRecentes(limite?: number) {
  const todas = (await getCollection('palestras')).sort((a, b) => b.data.data.valueOf() - a.data.data.valueOf());
  return limite ? todas.slice(0, limite) : todas;
}
