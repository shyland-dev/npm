/** Item do `shy-chip-input`. */
export interface ShyChip {
  /** Identifica o chip: dois chips com o mesmo `value` (sem diferenciar caixa) são o mesmo. */
  value: string;
  /** Texto mostrado; sem ele aparece o `value`. */
  label?: string;
  /** Motivo de o item ser inválido. Com ele o chip fica marcado, com ícone e texto para o leitor de tela. */
  error?: string;
}

/** Sugestão do `shy-chip-input`: o chip que entra e uma segunda linha opcional na lista. */
export interface ShyChipSuggestion extends ShyChip {
  description?: string;
}
