/** Texto sem acento nem caixa, para comparar o que a pessoa digita (interna, não exportada). */
export const fold = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
