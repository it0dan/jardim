import * as React from 'react';

/** Linha de comando com prompt colorido e cursor piscando. */
export interface PromptProps {
  /** Usuário e máquina. Padrão: "dan@arq". */
  usuario?: string;
  /** Caminho atual. Padrão: "~". */
  caminho?: string;
  /** O comando digitado, ex.: "cat decisao.md". */
  comando?: string;
  /** Mostra o cursor em bloco. Padrão: true. */
  cursor?: boolean;
}
export declare function Prompt(props: PromptProps): React.ReactElement;

export interface NoDaArvore {
  nome: string;
  /** Comentário depois do nome, mostrado como "# nota". */
  nota?: string;
  /** Presente (mesmo vazio) = pasta, mostrada com "/" no fim. */
  filhos?: NoDaArvore[];
}
/** Saída de `tree`: pastas e arquivos com ├── └── │. */
export interface ArvoreProps {
  /** Linha de topo, ex.: "~/arq/". */
  raiz?: string;
  itens: NoDaArvore[];
  /** Rótulo acessível. Padrão: a raiz. */
  rotulo?: string;
}
export declare function Arvore(props: ArvoreProps): React.ReactElement;

/** Barra de progresso em blocos com uma folha na ponta. */
export interface CarregandoProps {
  /** 0 a 100. Sem valor = animação contínua. */
  valor?: number;
  /** Texto abaixo da barra. Padrão: "baixando sementes…". false esconde. */
  rotulo?: string | false;
}
export declare function Carregando(props: CarregandoProps): React.ReactElement;

/** Indicador de espera: três folhas brotam em sequência. */
export interface BrotandoProps {
  /** Lado em px. Padrão: 64. */
  tamanho?: number;
  rotulo?: string;
}
export declare function Brotando(props: BrotandoProps): React.ReactElement;

/** Botão em pílula (primário, secundário) ou em bloco de terminal. */
export interface BotaoProps {
  variante?: 'primario' | 'secundario' | 'terminal';
  /** Mostra uma folha antes do texto (não vale para "terminal"). */
  folha?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  children?: React.ReactNode;
}
export declare function Botao(props: BotaoProps): React.ReactElement;

/** Etiqueta de tema com # em acento, ex.: #agentes. */
export interface EtiquetaProps {
  children?: React.ReactNode;
}
export declare function Etiqueta(props: EtiquetaProps): React.ReactElement;
