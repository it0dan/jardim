import type { Idioma } from './config';
import type { ChaveRota } from './rotas';

/**
 * Textos de interface. Comandos ficam em inglês nos dois idiomas
 * ("em português no texto, em inglês no comando" — guia arq).
 * Espanhol neutro latino-americano: "ustedes", sem "vosotros".
 */
const pt = {
  'site.descricao': 'Arquitetura, agentes e o que brota no caminho. Textos e palestras de Danilo Amaral.',
  'nav.rotulo': 'Navegação principal',
  'nav.inferior': 'Navegação rápida',
  'nav.pular': 'Pular para o conteúdo',
  'idioma.rotulo': 'Idioma',
  'idioma.trocar': 'Ler em português',
  'tema.rotulo': 'Tema',
  'tema.auto': 'Tema: automático',
  'tema.escuro': 'Tema: escuro',
  'tema.claro': 'Tema: claro',
  'menu.abrir': 'Menu',
  'menu.fechar': 'Fechar menu',
  'menu.titulo': 'Mapa do site',
  'menu.atalhos': 'Atalhos',
  'busca.abrir': 'Buscar',
  'busca.titulo': 'Terminal de busca',
  'busca.placeholder': 'busque ou digite help',
  'busca.vazio': 'nenhuma folha encontrada.',
  'busca.carregando': 'baixando sementes…',
  'busca.paginas': 'dirs/',
  'busca.textos': '*.md',
  'busca.comandos': '/usr/bin',
  'busca.dica': '↑↓ navegar · enter abrir · esc fechar',
  'busca.resultados': 'resultados',
  'busca.help.cd': 'ir para uma página (cd textos, cd ..)',
  'busca.help.cat': 'buscar nos textos (cat agentes)',
  'busca.help.lang': 'trocar idioma (lang es)',
  'busca.help.theme': 'trocar tema (theme claro)',
  'busca.help.tree': 'ver o mapa do site',
  'app.instalar': 'Instalar o app',
  'texto.indiceCmd': 'grep "^#"',
  'textos.pilaresCmd': 'tree textos/',
  'rodape.feito': 'compilado com Astro',
  'rodape.topo': 'Voltar ao topo',
  'inicio.titulo': 'Toda arquitetura é uma decisão sobre quem decide',
  'inicio.lead': 'Escrevo e falo sobre arquitetura de software, agentes de IA e o que a tecnologia faz com a gente. Pra quem está começando e pra quem lidera.',
  'inicio.cta': 'Ler os textos',
  'inicio.cta2': 'Quem sou',
  'inicio.mapa': 'Mapa do site',
  'inicio.recentes': 'Regados por último',
  'inicio.profissao': 'arquiteto de soluções · APIs · integrações · agentes de IA',
  'inicio.todos': 'Ver todos os textos',
  'inicio.galhos': 'Uma árvore, três partes',
  'galho.raiz': 'Fundamentos: o que sustenta tudo.',
  'galho.tronco': 'Prática: o que leva a raiz até o galho.',
  'galho.broto': 'Vida: o que nasce daqui.',
  'sobre.titulo': 'Quem planta a árvore',
  'textos.titulo': 'Textos',
  'textos.lead': 'Ensaios, manuais e pensamentos curtos, organizados como uma árvore.',
  'textos.vazio': 'nenhuma folha aqui ainda.',
  'textos.voltar': 'Voltar para os textos',
  'textos.semTraducao': 'Este texto ainda não tem versão em espanhol.',
  'textos.traducao': 'Leia em espanhol',
  'textos.pilares': 'Pilares',
  'textos.todos': 'todos',
  'nota.citadoPor': 'Citado por',
  'estagios.titulo': 'Estágios das notas',
  'nota.plantado': 'plantado',
  'nota.regado': 'regado',
  'nota.naoPublicada': 'não publicado',
  /** Texto de um [[slug]] (sem texto próprio) que aponta para nota não publicada. */
  'conexao.naoPublicada': 'nota ainda não publicada',
  'textos.leitura': 'min',
  'texto.indice': 'Neste texto',
  'texto.anterior': 'Anterior',
  'texto.proximo': 'Próximo',
  'texto.progresso': 'Progresso de leitura',
  'palestras.titulo': 'Palestras',
  'palestras.lead': 'Onde já falei e o que levei na mochila.',
  'contato.titulo': 'Vamos conversar',
  'contato.lead': 'Convites para palestra, conversas sobre arquitetura ou só um oi.',
  'offline.titulo': 'Sem conexão',
  'offline.lead': 'nenhuma folha aqui ainda. Os textos que você já abriu continuam disponíveis.',
} as const;

type Chave = keyof typeof pt;

const es: Record<Chave, string> = {
  'site.descricao': 'Arquitectura, agentes y lo que brota en el camino. Textos y charlas de Danilo Amaral.',
  'nav.rotulo': 'Navegación principal',
  'nav.inferior': 'Navegación rápida',
  'nav.pular': 'Saltar al contenido',
  'idioma.rotulo': 'Idioma',
  'idioma.trocar': 'Leer en español',
  'tema.rotulo': 'Tema',
  'tema.auto': 'Tema: automático',
  'tema.escuro': 'Tema: oscuro',
  'tema.claro': 'Tema: claro',
  'menu.abrir': 'Menú',
  'menu.fechar': 'Cerrar menú',
  'menu.titulo': 'Mapa del sitio',
  'menu.atalhos': 'Atajos',
  'busca.abrir': 'Buscar',
  'busca.titulo': 'Terminal de búsqueda',
  'busca.placeholder': 'busca o escribe help',
  'busca.vazio': 'no se encontró ninguna hoja.',
  'busca.carregando': 'descargando semillas…',
  'busca.paginas': 'dirs/',
  'busca.textos': '*.md',
  'busca.comandos': '/usr/bin',
  'busca.dica': '↑↓ navegar · enter abrir · esc cerrar',
  'busca.resultados': 'resultados',
  'busca.help.cd': 'ir a una página (cd textos, cd ..)',
  'busca.help.cat': 'buscar en los textos (cat agentes)',
  'busca.help.lang': 'cambiar idioma (lang pt)',
  'busca.help.theme': 'cambiar tema (theme claro)',
  'busca.help.tree': 'ver el mapa del sitio',
  'app.instalar': 'Instalar la app',
  'texto.indiceCmd': 'grep "^#"',
  'textos.pilaresCmd': 'tree textos/',
  'rodape.feito': 'compilado con Astro',
  'rodape.topo': 'Volver arriba',
  'inicio.titulo': 'Toda arquitectura es una decisión sobre quién decide',
  'inicio.lead': 'Escribo y hablo sobre arquitectura de software, agentes de IA y lo que la tecnología hace con nosotros. Para quien está empezando y para quien lidera.',
  'inicio.cta': 'Leer los textos',
  'inicio.cta2': 'Quién soy',
  'inicio.mapa': 'Mapa del sitio',
  'inicio.recentes': 'Regados por último',
  'inicio.profissao': 'arquitecto de soluciones · APIs · integraciones · agentes de IA',
  'inicio.todos': 'Ver todos los textos',
  'inicio.galhos': 'Un árbol, tres partes',
  'galho.raiz': 'Fundamentos: lo que sostiene todo.',
  'galho.tronco': 'Práctica: lo que lleva la raíz hasta la rama.',
  'galho.broto': 'Vida: lo que nace de aquí.',
  'sobre.titulo': 'Quién planta el árbol',
  'textos.titulo': 'Textos',
  'textos.lead': 'Ensayos, manuales y pensamientos cortos, organizados como un árbol.',
  'textos.vazio': 'todavía no hay ninguna hoja aquí.',
  'textos.voltar': 'Volver a los textos',
  'textos.semTraducao': 'Este texto todavía no tiene versión en portugués.',
  'textos.traducao': 'Leer en portugués',
  'textos.pilares': 'Pilares',
  'textos.todos': 'todos',
  'nota.citadoPor': 'Citado por',
  'estagios.titulo': 'Etapas de las notas',
  'nota.plantado': 'plantado',
  'nota.regado': 'regado',
  'nota.naoPublicada': 'no publicado',
  'conexao.naoPublicada': 'nota todavía no publicada',
  'textos.leitura': 'min',
  'texto.indice': 'En este texto',
  'texto.anterior': 'Anterior',
  'texto.proximo': 'Siguiente',
  'texto.progresso': 'Progreso de lectura',
  'palestras.titulo': 'Charlas',
  'palestras.lead': 'Dónde ya hablé y qué llevé en la mochila.',
  'contato.titulo': 'Conversemos',
  'contato.lead': 'Invitaciones a charlas, conversaciones sobre arquitectura o solo un hola.',
  'offline.titulo': 'Sin conexión',
  'offline.lead': 'todavía no hay ninguna hoja aquí. Los textos que ya abriste siguen disponibles.',
};

const dicionarios: Record<Idioma, Record<Chave, string>> = { pt, es };

export type ChaveUi = Chave;

export function useTraducoes(idioma: Idioma) {
  return (chave: Chave) => dicionarios[idioma][chave];
}

/** Nome de cada página no menu (rótulo humano) e na árvore (nome de pasta). */
export const nomesRotas: Record<ChaveRota, Record<Idioma, { menu: string; pasta: string; nota: string; cmd: string }>> = {
  inicio: {
    pt: { menu: 'Início', pasta: '~', nota: 'você está aqui', cmd: 'cd ~' },
    es: { menu: 'Inicio', pasta: '~', nota: 'estás aquí', cmd: 'cd ~' },
  },
  sobre: {
    pt: { menu: 'Sobre', pasta: 'sobre', nota: 'whoami', cmd: 'whoami' },
    es: { menu: 'Sobre mí', pasta: 'sobre-mi', nota: 'whoami', cmd: 'whoami' },
  },
  textos: {
    pt: { menu: 'Textos', pasta: 'textos', nota: 'ensaios, manuais, pensamentos', cmd: 'ls' },
    es: { menu: 'Textos', pasta: 'textos', nota: 'ensayos, manuales, pensamientos', cmd: 'ls' },
  },
  palestras: {
    pt: { menu: 'Palestras', pasta: 'palestras', nota: 'eventos e slides', cmd: 'git log' },
    es: { menu: 'Charlas', pasta: 'charlas', nota: 'eventos y diapositivas', cmd: 'git log' },
  },
  contato: {
    pt: { menu: 'Contato', pasta: 'contato', nota: 'ping', cmd: 'ping' },
    es: { menu: 'Contacto', pasta: 'contacto', nota: 'ping', cmd: 'ping' },
  },
};

export const galhos = ['raiz', 'tronco', 'broto'] as const;
export type Galho = (typeof galhos)[number];

/** Pilares da marca: nome de pasta (igual nos dois idiomas) e nome legível. */
export const pilares = {
  arquitetura: { pt: 'Arquitetura', es: 'Arquitectura', galho: 'raiz' },
  agentes: { pt: 'Agentes', es: 'Agentes', galho: 'raiz' },
  engenharia: { pt: 'Engenharia', es: 'Ingeniería', galho: 'raiz' },
  filosofia: { pt: 'Filosofia', es: 'Filosofía', galho: 'raiz' },
  carreira: { pt: 'Carreira', es: 'Carrera', galho: 'tronco' },
  lideranca: { pt: 'Liderança', es: 'Liderazgo', galho: 'tronco' },
  tendencias: { pt: 'Tendências', es: 'Tendencias', galho: 'tronco' },
  leitura: { pt: 'Leitura', es: 'Lectura', galho: 'broto' },
  financas: { pt: 'Finanças', es: 'Finanzas', galho: 'broto' },
  musica: { pt: 'Música', es: 'Música', galho: 'broto' },
  poesia: { pt: 'Poesia', es: 'Poesía', galho: 'broto' },
} as const satisfies Record<string, { pt: string; es: string; galho: Galho }>;

export type Pilar = keyof typeof pilares;

/**
 * Estágios de uma nota do jardim (do mais cru ao mais maduro).
 * "broto" não é estágio: é uma pasta da árvore.
 */
export const estagios = {
  semente: { pt: 'semente', es: 'semilla', legenda: { pt: 'ideia bruta, pode mudar muito', es: 'idea en bruto, puede cambiar mucho' } },
  muda: { pt: 'muda', es: 'plántula', legenda: { pt: 'já tem forma, ainda em revisão', es: 'ya tiene forma, todavía en revisión' } },
  perene: { pt: 'perene', es: 'perenne', legenda: { pt: 'madura, revisada quando preciso', es: 'madura, revisada cuando hace falta' } },
} as const satisfies Record<string, { pt: string; es: string; legenda: Record<Idioma, string> }>;

export type Estagio = keyof typeof estagios;

export function pilaresDo(galho: Galho): Pilar[] {
  return (Object.keys(pilares) as Pilar[]).filter((p) => pilares[p].galho === galho);
}

/** Data curta das notas: dd/mm, com o ano só quando não é o ano atual (do build). */
export function formatarDataNota(data: Date, hoje = new Date()): string {
  const dia = String(data.getUTCDate()).padStart(2, '0');
  const mes = String(data.getUTCMonth() + 1).padStart(2, '0');
  const ano = data.getUTCFullYear();
  return ano === hoje.getUTCFullYear() ? `${dia}/${mes}` : `${dia}/${mes}/${ano}`;
}

export function formatarData(data: Date, idioma: Idioma, curta = false): string {
  return new Intl.DateTimeFormat(idioma === 'pt' ? 'pt-BR' : 'es-419', {
    day: 'numeric',
    month: curta ? 'short' : 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(data);
}
