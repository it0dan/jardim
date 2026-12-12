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
  'rodape.politicas': 'Políticas do site',
  'inicio.titulo': 'Arquitetura, inteligência artificial, liderança técnica e filosofia',
  'inicio.lead': 'Cultivando reflexões e aprendizados no meu jardim digital.',
  'inicio.cta': 'Ler os textos',
  'inicio.cta2': 'Quem sou',
  'inicio.mapa': 'Mapa do site',
  'inicio.recentes': 'Regados por último',
  'inicio.profissao': 'arquiteto de soluções · APIs · integrações · agentes de IA',
  'inicio.todos': 'Ver todos os textos',
  'inicio.galhos': 'Uma árvore, três partes',
  'inicio.sobreMais': 'Mais sobre mim',
  'inicio.palestrasTodas': 'Ver todas as palestras',
  'inicio.contatoMais': 'Página de contato',
  'galho.raiz': 'Fundamentos: o que sustenta tudo.',
  'galho.tronco': 'Prática: o que leva a raiz até o galho.',
  'galho.broto': 'Vida: o que nasce daqui.',
  'sobre.titulo': 'Quem planta a árvore',
  'sobre.lead': 'Sou o Danilo, o Dan. Trabalho com arquitetura de software e integrações, e ando cada vez mais perto dos agentes de IA.',
  'textos.titulo': 'Textos',
  'textos.lead': 'Ensaios, manuais e pensamentos curtos, organizados como uma árvore.',
  'textos.vazio': 'nenhuma folha aqui ainda.',
  'textos.voltar': 'Voltar para os textos',
  'textos.semTraducao': 'Este texto ainda não tem versão em espanhol.',
  'textos.traducao': 'Leia em espanhol',
  'textos.pilares': 'Pilares',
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
  'palestras.titulo': 'Palestras',
  'palestras.lead': 'Onde já falei e o que levei na mochila.',
  'contato.titulo': 'Vamos conversar',
  'contato.lead': 'Convites para palestra, conversas sobre arquitetura ou só um oi.',
  'offline.titulo': 'Sem conexão',
  'offline.lead': 'nenhuma folha aqui ainda. Os textos que você já abriu continuam disponíveis.',
  'erro404.titulo': 'Essa página não brotou',
  'erro404.voltar': 'Voltar ao início',
  'politica.atualizado': 'Atualizado em',
  'politica.contato': 'Falar comigo',
  'privacidade.titulo': 'Privacidade',
  'privacidade.lead': 'Este site não usa cookies, não rastreia ninguém e não carrega nada de terceiros. Aqui está tudo o que acontece com os seus dados, que é quase nada.',
  'privacidade.resumo.titulo': 'Em resumo',
  'privacidade.resumo.1': 'Sem cookies, e por isso sem aviso de cookies: não há nada para aceitar.',
  'privacidade.resumo.2': 'Sem analytics, pixels, anúncios ou contagem de visitas.',
  'privacidade.resumo.3': 'Sem fontes, scripts ou vídeos de outros sites: tudo é servido daqui.',
  'privacidade.resumo.4': 'Sem formulários: o site não recebe nada que você digite.',
  'privacidade.navegador.titulo': 'O que fica no seu navegador',
  'privacidade.navegador.texto': 'Duas preferências, guardadas no armazenamento local do navegador (localStorage). Elas não saem do seu aparelho e não identificam você:',
  'privacidade.navegador.tema': 'o tema que você escolheu (automático, escuro ou claro);',
  'privacidade.navegador.idioma': 'o último idioma escolhido, para a página inicial abrir nele.',
  'privacidade.navegador.offline': 'Para funcionar sem internet, o site também guarda no cache do navegador uma cópia das páginas que você já abriu (service worker).',
  'privacidade.navegador.apagar': 'Para apagar tudo, limpe os dados deste site nas configurações do navegador. Você só perde essas preferências.',
  'privacidade.servidor.titulo': 'O servidor',
  'privacidade.servidor.texto': 'Como todo site, este é entregue por um provedor de hospedagem, que pode registrar dados técnicos de acesso (endereço IP, data, página pedida e navegador) por segurança e para manter o serviço no ar. Esses registros ficam com o provedor e não são usados para identificar quem visita.',
  'privacidade.links.titulo': 'Links para outros sites',
  'privacidade.links.texto': 'Os links para LinkedIn, GitHub e Instagram levam a serviços com políticas próprias. Ao clicar, você sai daqui e passa a seguir as regras deles.',
  'privacidade.direitos.titulo': 'Seus direitos',
  'privacidade.direitos.texto': 'O responsável por este site é Danilo Amaral. Se quiser saber o que existe sobre você, corrigir ou pedir para apagar, como garante a Lei Geral de Proteção de Dados (LGPD, art. 18), é só me escrever.',
  'acessibilidade.titulo': 'Acessibilidade',
  'acessibilidade.lead': 'Este jardim é para todo mundo. A meta é cumprir as Diretrizes de Acessibilidade para Conteúdo Web (WCAG) 2.2, nível AA.',
  'acessibilidade.faz.titulo': 'O que o site faz',
  'acessibilidade.faz.1': 'Funciona só com o teclado, com o foco sempre visível e um atalho para pular direto ao conteúdo.',
  'acessibilidade.faz.2': 'O texto tem contraste de pelo menos 4,5:1, nos temas escuro e claro.',
  'acessibilidade.faz.3': 'Respeita as preferências do sistema: menos movimento, mais contraste, cores forçadas e tema escuro ou claro.',
  'acessibilidade.faz.4': 'Permite zoom, tem alvos de toque de pelo menos 44 pixels e nenhum texto menor que 13 pixels.',
  'acessibilidade.faz.5': 'Marca o idioma de cada página, e de trechos em outro idioma, para os leitores de tela pronunciarem certo.',
  'acessibilidade.faz.6': 'Os comandos de terminal usados como rótulos (como ls ou ping) têm o nome por extenso para leitores de tela.',
  'acessibilidade.faz.7': 'Elementos decorativos, como a chuva de caracteres, ficam escondidos das tecnologias assistivas.',
  'acessibilidade.testes.titulo': 'Como é testado',
  'acessibilidade.testes.texto': 'A cada mudança, testes automáticos (axe) conferem as regras da WCAG 2.0, 2.1 e 2.2, nos níveis A e AA, no celular, no tablet e no computador, nos temas claro e escuro. Teste automático não pega tudo, por isso também há revisão manual.',
  'acessibilidade.limites.titulo': 'Limitações conhecidas',
  'acessibilidade.limites.1': 'Os rótulos em forma de comando são uma brincadeira da identidade visual e podem não ser óbvios para quem não usa terminal. O nome de cada página aparece por extenso para leitores de tela e na dica ao passar o mouse.',
  'acessibilidade.limites.2': 'Algumas animações ligadas à rolagem só aparecem nos navegadores que as suportam. Nos outros, o conteúdo é o mesmo, só sem a animação.',
  'acessibilidade.relatar.titulo': 'Encontrou uma barreira?',
  'acessibilidade.relatar.texto': 'Se algo atrapalhou sua leitura ou navegação, me conte qual página e o que aconteceu. Eu corrijo o quanto antes.',
} as const;

type Chave = keyof typeof pt;

const es: Record<Chave, string> = {
  'site.descricao': 'Arquitectura, agentes y lo que brota en el camino. Textos y charlas de Danilo Amaral.',
  'nav.rotulo': 'Navegación principal',
  'nav.inferior': 'Navegación rápida',
  'nav.pular': 'Saltar al contenido',
  'idioma.rotulo': 'Idioma',
  'idioma.trocar': 'Leer en español',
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
  'rodape.politicas': 'Políticas del sitio',
  'inicio.titulo': 'Arquitectura, inteligencia artificial, liderazgo técnico y filosofía',
  'inicio.lead': 'Cultivando reflexiones y aprendizajes en mi jardín digital.',
  'inicio.cta': 'Leer los textos',
  'inicio.cta2': 'Quién soy',
  'inicio.mapa': 'Mapa del sitio',
  'inicio.recentes': 'Regados por último',
  'inicio.profissao': 'arquitecto de soluciones · APIs · integraciones · agentes de IA',
  'inicio.todos': 'Ver todos los textos',
  'inicio.galhos': 'Un árbol, tres partes',
  'inicio.sobreMais': 'Más sobre mí',
  'inicio.palestrasTodas': 'Ver todas las charlas',
  'inicio.contatoMais': 'Página de contacto',
  'galho.raiz': 'Fundamentos: lo que sostiene todo.',
  'galho.tronco': 'Práctica: lo que lleva la raíz hasta la rama.',
  'galho.broto': 'Vida: lo que nace de aquí.',
  'sobre.titulo': 'Quién planta el árbol',
  'sobre.lead': 'Soy Danilo, Dan. Trabajo con arquitectura de software e integraciones, y cada vez más cerca de los agentes de IA.',
  'textos.titulo': 'Textos',
  'textos.lead': 'Ensayos, manuales y pensamientos cortos, organizados como un árbol.',
  'textos.vazio': 'todavía no hay ninguna hoja aquí.',
  'textos.voltar': 'Volver a los textos',
  'textos.semTraducao': 'Este texto todavía no tiene versión en portugués.',
  'textos.traducao': 'Leer en portugués',
  'textos.pilares': 'Pilares',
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
  'palestras.titulo': 'Charlas',
  'palestras.lead': 'Dónde ya hablé y qué llevé en la mochila.',
  'contato.titulo': 'Conversemos',
  'contato.lead': 'Invitaciones a charlas, conversaciones sobre arquitectura o solo un hola.',
  'offline.titulo': 'Sin conexión',
  'offline.lead': 'todavía no hay ninguna hoja aquí. Los textos que ya abriste siguen disponibles.',
  'erro404.titulo': 'Esta página no brotó',
  'erro404.voltar': 'Volver al inicio',
  'politica.atualizado': 'Actualizado el',
  'politica.contato': 'Escribirme',
  'privacidade.titulo': 'Privacidad',
  'privacidade.lead': 'Este sitio no usa cookies, no rastrea a nadie y no carga nada de terceros. Aquí está todo lo que pasa con tus datos, que es casi nada.',
  'privacidade.resumo.titulo': 'En resumen',
  'privacidade.resumo.1': 'Sin cookies, y por eso sin aviso de cookies: no hay nada que aceptar.',
  'privacidade.resumo.2': 'Sin analytics, píxeles, anuncios ni conteo de visitas.',
  'privacidade.resumo.3': 'Sin fuentes, scripts ni videos de otros sitios: todo se sirve desde aquí.',
  'privacidade.resumo.4': 'Sin formularios: el sitio no recibe nada de lo que escribes.',
  'privacidade.navegador.titulo': 'Lo que queda en tu navegador',
  'privacidade.navegador.texto': 'Dos preferencias, guardadas en el almacenamiento local del navegador (localStorage). No salen de tu dispositivo y no te identifican:',
  'privacidade.navegador.tema': 'el tema que elegiste (automático, oscuro o claro);',
  'privacidade.navegador.idioma': 'el último idioma elegido, para que la página de inicio se abra en él.',
  'privacidade.navegador.offline': 'Para funcionar sin internet, el sitio también guarda en la caché del navegador una copia de las páginas que ya abriste (service worker).',
  'privacidade.navegador.apagar': 'Para borrarlo todo, limpia los datos de este sitio en la configuración del navegador. Solo pierdes esas preferencias.',
  'privacidade.servidor.titulo': 'El servidor',
  'privacidade.servidor.texto': 'Como todo sitio, este se entrega a través de un proveedor de alojamiento, que puede registrar datos técnicos de acceso (dirección IP, fecha, página pedida y navegador) por seguridad y para mantener el servicio en línea. Esos registros quedan con el proveedor y no se usan para identificar a quien visita.',
  'privacidade.links.titulo': 'Enlaces a otros sitios',
  'privacidade.links.texto': 'Los enlaces a LinkedIn, GitHub e Instagram llevan a servicios con políticas propias. Al hacer clic, sales de aquí y pasas a seguir sus reglas.',
  'privacidade.direitos.titulo': 'Tus derechos',
  'privacidade.direitos.texto': 'El responsable de este sitio es Danilo Amaral. Si quieres saber qué existe sobre ti, corregirlo o pedir que se borre, como garantizan las leyes de protección de datos de tu país (y la LGPD de Brasil), solo escríbeme.',
  'acessibilidade.titulo': 'Accesibilidad',
  'acessibilidade.lead': 'Este jardín es para todo el mundo. La meta es cumplir las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.2, nivel AA.',
  'acessibilidade.faz.titulo': 'Lo que hace el sitio',
  'acessibilidade.faz.1': 'Funciona solo con el teclado, con el foco siempre visible y un atajo para saltar directo al contenido.',
  'acessibilidade.faz.2': 'El texto tiene un contraste de al menos 4,5:1, en los temas oscuro y claro.',
  'acessibilidade.faz.3': 'Respeta las preferencias del sistema: menos movimiento, más contraste, colores forzados y tema oscuro o claro.',
  'acessibilidade.faz.4': 'Permite zoom, tiene áreas táctiles de al menos 44 píxeles y ningún texto menor de 13 píxeles.',
  'acessibilidade.faz.5': 'Marca el idioma de cada página, y de fragmentos en otro idioma, para que los lectores de pantalla pronuncien bien.',
  'acessibilidade.faz.6': 'Los comandos de terminal usados como etiquetas (como ls o ping) tienen el nombre completo para lectores de pantalla.',
  'acessibilidade.faz.7': 'Los elementos decorativos, como la lluvia de caracteres, quedan ocultos para las tecnologías de asistencia.',
  'acessibilidade.testes.titulo': 'Cómo se prueba',
  'acessibilidade.testes.texto': 'Con cada cambio, pruebas automáticas (axe) revisan las reglas de las WCAG 2.0, 2.1 y 2.2, en los niveles A y AA, en celular, tablet y computadora, con los temas claro y oscuro. Las pruebas automáticas no detectan todo, por eso también hay revisión manual.',
  'acessibilidade.limites.titulo': 'Limitaciones conocidas',
  'acessibilidade.limites.1': 'Las etiquetas en forma de comando son un juego de la identidad visual y pueden no ser obvias para quien no usa la terminal. El nombre de cada página aparece completo para lectores de pantalla y en la sugerencia al pasar el mouse.',
  'acessibilidade.limites.2': 'Algunas animaciones ligadas al desplazamiento solo aparecen en los navegadores que las soportan. En los demás, el contenido es el mismo, solo que sin la animación.',
  'acessibilidade.relatar.titulo': '¿Encontraste una barrera?',
  'acessibilidade.relatar.texto': 'Si algo dificultó tu lectura o navegación, cuéntame qué página y qué pasó. Lo corrijo lo antes posible.',
};

const dicionarios: Record<Idioma, Record<Chave, string>> = { pt, es };

export type ChaveUi = Chave;

export function useTraducoes(idioma: Idioma) {
  return (chave: Chave) => dicionarios[idioma][chave];
}

/**
 * Nome de cada página: `menu` (rótulo humano, leitor de tela e title), `pasta` (caminho e paleta),
 * `nota` (comentário na árvore) e o rótulo do jardim na navegação: `cmd` + `arg`
 * ("ls canteiro/"), com `jardim` como pasta da árvore e rótulo curto da barra inferior.
 */
export const nomesRotas: Record<ChaveRota, Record<Idioma, { menu: string; pasta: string; nota: string; cmd: string; arg: string; jardim: string }>> = {
  inicio: {
    pt: { menu: 'Início', pasta: '~', nota: 'você está aqui', cmd: 'cd ~', arg: '', jardim: '~' },
    es: { menu: 'Inicio', pasta: '~', nota: 'estás aquí', cmd: 'cd ~', arg: '', jardim: '~' },
  },
  sobre: {
    pt: { menu: 'Sobre', pasta: 'sobre', nota: 'whoami', cmd: 'whoami', arg: '--jardineiro', jardim: 'jardineiro' },
    es: { menu: 'Sobre mí', pasta: 'sobre-mi', nota: 'whoami', cmd: 'whoami', arg: '--jardinero', jardim: 'jardinero' },
  },
  textos: {
    pt: { menu: 'Textos', pasta: 'textos', nota: 'ensaios, manuais, pensamentos', cmd: 'ls', arg: 'canteiro/', jardim: 'canteiro' },
    es: { menu: 'Textos', pasta: 'textos', nota: 'ensayos, manuales, pensamientos', cmd: 'ls', arg: 'cantero/', jardim: 'cantero' },
  },
  palestras: {
    pt: { menu: 'Palestras', pasta: 'palestras', nota: 'eventos e slides', cmd: 'git log', arg: '--colheita', jardim: 'colheita' },
    es: { menu: 'Charlas', pasta: 'charlas', nota: 'eventos y diapositivas', cmd: 'git log', arg: '--cosecha', jardim: 'cosecha' },
  },
  contato: {
    pt: { menu: 'Contato', pasta: 'contato', nota: 'ping', cmd: 'ping', arg: 'polen', jardim: 'polen' },
    es: { menu: 'Contacto', pasta: 'contacto', nota: 'ping', cmd: 'ping', arg: 'polen', jardim: 'polen' },
  },
  privacidade: {
    pt: { menu: 'Privacidade', pasta: 'privacidade', nota: 'sem cookies, sem rastreio', cmd: 'chmod 600', arg: '~/arq', jardim: 'privacidade' },
    es: { menu: 'Privacidad', pasta: 'privacidad', nota: 'sin cookies, sin rastreo', cmd: 'chmod 600', arg: '~/arq', jardim: 'privacidad' },
  },
  acessibilidade: {
    pt: { menu: 'Acessibilidade', pasta: 'acessibilidade', nota: 'WCAG 2.2 AA', cmd: 'man', arg: 'acessibilidade', jardim: 'acessibilidade' },
    es: { menu: 'Accesibilidad', pasta: 'accesibilidad', nota: 'WCAG 2.2 AA', cmd: 'man', arg: 'accesibilidad', jardim: 'accesibilidad' },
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
