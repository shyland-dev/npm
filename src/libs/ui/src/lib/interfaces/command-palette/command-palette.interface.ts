export interface ShyCommand {
  /** Único na lista. */
  id: string;
  label: string;
  /** Título sob o qual o comando aparece. */
  group?: string;
  /** Nome do ícone (`shy-icon`). */
  icon?: string;
  /** Outras palavras que encontram o comando (sinônimos, outro idioma). Não aparecem. */
  keywords?: readonly string[];
  /** Teclas do atalho, só para mostrar: `['Ctrl', 'E']`. Quem registra o atalho é o app. */
  shortcut?: readonly string[];
  disabled?: boolean;
  /** Chamado depois que a paleta fecha e devolve o foco. */
  run?: () => void;
}

export interface ShyCommandPaletteOptions {
  commands: readonly ShyCommand[];
  /** Nome acessível do diálogo e do campo. */
  label?: string;
  placeholder?: string;
  emptyText?: string;
}
