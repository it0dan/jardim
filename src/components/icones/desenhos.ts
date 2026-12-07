/**
 * Ícones no grid 48×48 da marca: traço 3,5, pontas e junções redondas, uma tinta só.
 * Os 6 primeiros pilares vêm de ../arq/00-marca/assets/Icones; os outros seguem o mesmo grid
 * e levam uma folha ou raiz como detalhe, como o guia pede.
 */
export const desenhos = {
  // --- pilares (marca) ---
  arquitetura: '<circle cx="24" cy="12" r="5"/><circle cx="12" cy="36" r="5"/><circle cx="36" cy="36" r="5"/><path d="M24 17 Q24 26 14 32"/><path d="M24 17 Q24 26 34 32"/>',
  filosofia: '<path d="M24 24 a2 2 0 0 1 4 0 a6 6 0 0 1 -12 0 a10 10 0 0 1 20 0 a14 14 0 0 1 -28 0"/>',
  financas: '<circle cx="24" cy="35" r="8"/><line x1="24" y1="27" x2="24" y2="14"/><path d="M24 17 Q28 7 38 7 Q36 17 24 17 Z"/>',
  leitura: '<path d="M24 14 Q16 8 6 10 V36 Q16 34 24 40 Q32 34 42 36 V10 Q32 8 24 14 Z"/><line x1="24" y1="14" x2="24" y2="40"/>',
  musica: '<ellipse cx="23" cy="35" rx="7" ry="5.5"/><line x1="30" y1="35" x2="30" y2="8"/><path d="M30 8 Q42 10 41 22 Q33 17 30 8 Z"/>',
  poesia: '<path d="M10 38 Q10 14 38 10 Q34 36 10 38 Z"/><line x1="10" y1="38" x2="28" y2="20"/>',
  // --- pilares (novos, no mesmo grid) ---
  agentes: '<rect x="6" y="8" width="36" height="26" rx="5"/><path d="M13 17 L18 21 L13 25"/><line x1="22" y1="26" x2="30" y2="26"/><path d="M24 34 V41"/><path d="M24 38 Q24 42 18 43"/><path d="M24 38 Q24 42 30 43"/>',
  engenharia: '<path d="M15 13 L6 24 L15 35"/><path d="M33 13 L42 24 L33 35"/><path d="M19 36 Q22 22 29 12"/><path d="M29 12 Q31 18 26 22"/>',
  carreira: '<path d="M6 41 H15 V32 H24 V23 H33 V14"/><path d="M33 14 Q34 5 43 4 Q42 13 33 14 Z"/>',
  lideranca: '<line x1="14" y1="42" x2="14" y2="7"/><path d="M14 8 Q30 5 38 14 Q28 21 14 20"/><line x1="7" y1="42" x2="27" y2="42"/>',
  tendencias: '<path d="M6 36 L17 26 L25 31 L37 17"/><path d="M37 17 Q36 8 44 6 Q45 15 37 17 Z"/><line x1="6" y1="42" x2="42" y2="42"/>',
  // --- interface ---
  inicio: '<rect x="5" y="9" width="38" height="30" rx="5"/><path d="M13 19 L19 24 L13 29"/><line x1="23" y1="30" x2="33" y2="30"/>',
  textos: '<path d="M24 14 Q16 8 6 10 V36 Q16 34 24 40 Q32 34 42 36 V10 Q32 8 24 14 Z"/><line x1="24" y1="14" x2="24" y2="40"/>',
  palestras: '<rect x="17" y="5" width="14" height="23" rx="7"/><path d="M10 22 Q10 35 24 35 Q38 35 38 22"/><line x1="24" y1="35" x2="24" y2="43"/><path d="M24 43 Q20 43 16 44"/><path d="M24 43 Q28 43 32 44"/>',
  sobre: '<circle cx="24" cy="16" r="8"/><path d="M9 42 Q9 28 24 28 Q39 28 39 42"/>',
  contato: '<path d="M6 12 H42 V36 H6 Z"/><path d="M6 12 L24 26 L42 12"/>',
  menu: '<line x1="10" y1="8" x2="10" y2="40"/><path d="M10 16 H22"/><path d="M10 28 H22"/><path d="M10 40 H22"/><line x1="28" y1="16" x2="40" y2="16"/><line x1="28" y1="28" x2="38" y2="28"/><line x1="28" y1="40" x2="34" y2="40"/>',
  busca: '<circle cx="21" cy="21" r="12"/><line x1="30" y1="30" x2="41" y2="41"/>',
  fechar: '<line x1="12" y1="12" x2="36" y2="36"/><line x1="36" y1="12" x2="12" y2="36"/>',
  sol: '<circle cx="24" cy="24" r="8"/><line x1="24" y1="4" x2="24" y2="9"/><line x1="24" y1="39" x2="24" y2="44"/><line x1="4" y1="24" x2="9" y2="24"/><line x1="39" y1="24" x2="44" y2="24"/><line x1="10" y1="10" x2="13.5" y2="13.5"/><line x1="34.5" y1="34.5" x2="38" y2="38"/><line x1="10" y1="38" x2="13.5" y2="34.5"/><line x1="34.5" y1="13.5" x2="38" y2="10"/>',
  lua: '<path d="M38 30 Q26 34 19 26 Q12 17 18 6 Q6 10 6 24 Q6 42 24 42 Q34 42 38 30 Z"/>',
  auto: '<circle cx="24" cy="24" r="16"/><path d="M24 8 Q16 24 24 40"/><path d="M24 8 V40"/>',
  idioma: '<circle cx="24" cy="24" r="18"/><path d="M6 24 H42"/><path d="M24 6 Q14 24 24 42"/><path d="M24 6 Q34 24 24 42"/>',
  instalar: '<line x1="24" y1="6" x2="24" y2="30"/><path d="M15 21 L24 30 L33 21"/><path d="M8 32 V40 H40 V32"/>',
  'seta-esq': '<line x1="40" y1="24" x2="8" y2="24"/><path d="M18 14 L8 24 L18 34"/>',
  'seta-dir': '<line x1="8" y1="24" x2="40" y2="24"/><path d="M30 14 L40 24 L30 34"/>',
  'seta-cima': '<line x1="24" y1="40" x2="24" y2="8"/><path d="M14 18 L24 8 L34 18"/>',
  externo: '<path d="M20 10 H10 V38 H38 V28"/><line x1="24" y1="24" x2="40" y2="8"/><path d="M28 8 H40 V20"/>',
} as const;

export type NomeIcone = keyof typeof desenhos;
