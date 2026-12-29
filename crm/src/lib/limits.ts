// Contas de uso e limite: a tela "Uso do plano", o aviso do Início e o painel do desenvolvedor usam as mesmas.
// Sem importar nada do app em tempo de execução, para o teste (checks/limites.check.mjs) carregar este arquivo.

/** A partir de quanto por cento o SIGRA avisa que está quase cheio. */
export const NEAR_FULL = 80;

/** Quanto do limite já foi, em por cento. Passa de 100 quando o que foi prometido não cabe. */
export function percentOf(used: number, total: number) {
  if (total <= 0) return used > 0 ? 100 : 0;
  return Math.round((used / total) * 100);
}

/** Perto do limite ou acima dele. Sem limite (null), nunca. */
export function nearFull(used: number, total: number | null) {
  return total !== null && percentOf(used, total) >= NEAR_FULL;
}

export interface LimitHolder {
  subscribed: boolean;
  plan: string | null;
  /** "2026-01-31", ou null para quem não teve teste grátis. */
  trial_ends_at: string | null;
  /** Em bytes; null é sem limite. */
  storage_total: number | null;
}

export interface Promised {
  /** Soma do espaço de quem assina e de quem está em teste, em bytes. */
  storage: number;
  /** Soma dos downloads por mês de quem assina, em GB. */
  downloads: number;
  /** Empresas que entram sem teto de espaço (Empresarial e contas sem assinatura nem teste). */
  unlimited: number;
}

/**
 * O que os planos prometem ao mesmo tempo. Teste grátis terminado sem assinatura fica de fora: a conta só lê.
 * `downloadGb` vem dos planos (lib/plans.ts); `today` é o dia de hoje no Brasil, "2026-01-31".
 */
export function promisedBy(
  companies: readonly LimitHolder[],
  downloadGb: Readonly<Record<string, number | null>>,
  today: string,
): Promised {
  const promised = { storage: 0, downloads: 0, unlimited: 0 };
  for (const company of companies) {
    if (!company.subscribed && company.trial_ends_at !== null && company.trial_ends_at < today) continue;
    if (company.storage_total === null) promised.unlimited += 1;
    else promised.storage += company.storage_total;
    if (company.subscribed && company.plan) promised.downloads += downloadGb[company.plan] ?? 0;
  }
  return promised;
}
