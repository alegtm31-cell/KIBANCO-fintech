import type {
  Account,
  CasheaProfile,
  CasheaPurchase,
  FinancialProfile,
  RatesSettings,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { calculateCasheaSummary } from '../utils/casheaCalculator';
import { formatCurrency, formatRate, getExchangeGapPct } from '../utils/currency';
import { calculateSafeToSpend } from '../utils/financeAdvisor';
import { getQuincenaInfo } from '../utils/quincena';

export interface KibaLocalAnswer {
  answeredLocally: boolean;
  text: string;
  layer: 'local-0' | 'pending-phase-5';
}

/**
 * Layer 0 deterministic interceptor (0 tokens).
 * Full Gemini 3.8 Flash -> 3.1 Flash Lite -> 4 Hydrogen -> Groq cascade will be expanded in Phase 5.
 */
export function tryLocalKibaAnswer(
  question: string,
  state: {
    accounts: Account[];
    rates: RatesSettings;
    profile: FinancialProfile;
    casheaProfile: CasheaProfile;
    casheaPurchases: CasheaPurchase[];
    savingsGoals: SavingsGoal[];
    transactions: Transaction[];
  }
): KibaLocalAnswer {
  const q = question.toLowerCase().trim();
  const qInfo = getQuincenaInfo();
  const safe = calculateSafeToSpend({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
  });
  const cashea = calculateCasheaSummary(
    state.casheaProfile,
    state.casheaPurchases,
    qInfo.quincenaKey
  );
  const gap = getExchangeGapPct(state.rates);

  if (/(cu[aá]nto puedo gastar|safe|hoy|disponible)/i.test(q)) {
    return {
      answeredLocally: true,
      layer: 'local-0',
      text: `Hoy puedes gastar de forma segura hasta ${formatCurrency(safe.safeToSpendTodayUsd, 'USD')} (${formatCurrency(safe.safeToSpendTodayVes, 'VES')}) manteniendo cubiertos tus gastos semanales estimados (${formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}), tus cuotas Cashea (${formatCurrency(safe.upcomingCasheaUsd, 'USD')}) y tus metas activas (${formatCurrency(safe.reservedGoalsUsd, 'USD')}).`,
    };
  }

  if (/(tasa|bcv|paralelo|usdt|brecha|d[oó]lar)/i.test(q)) {
    return {
      answeredLocally: true,
      layer: 'local-0',
      text: `Tasas vigentes en Kibanco: BCV Bs ${formatRate(state.rates.bcvUsd)} | USDT/Paralelo Bs ${formatRate(state.rates.parallelUsdt)} | EUR BCV Bs ${formatRate(state.rates.eurBcv)}. Brecha cambiaria actual: ${gap.toFixed(1)}%.`,
    };
  }

  if (/(cashea|cupo|cuota)/i.test(q)) {
    return {
      answeredLocally: true,
      layer: 'local-0',
      text: `Tu línea Cashea es de ${formatCurrency(cashea.creditLineUsd, 'USD')}: tienes ${formatCurrency(cashea.availableUsd, 'USD')} disponible y ${formatCurrency(cashea.committedUsd, 'USD')} comprometido. Esta quincena vencen ${formatCurrency(cashea.dueThisQuincenaUsd, 'USD')}.`,
    };
  }

  if (/(saldo|balance|patrimonio|cuentas)/i.test(q)) {
    return {
      answeredLocally: true,
      layer: 'local-0',
      text: `Tu liquidez total consolidada es ${formatCurrency(safe.totalLiquidUsd, 'USD')} distribuidos en ${state.accounts.length} cuentas. Al cierre del mes proyectas terminar con ${formatCurrency(safe.projectedEndOfMonthUsd, 'USD')}.`,
    };
  }

  return {
    answeredLocally: false,
    layer: 'pending-phase-5',
    text: `Kiba AI (Capa 0 activa): Pregúntame por "cuánto puedo gastar hoy", "tasas y brecha", "saldo total" o "cupo Cashea". El enrutador conversacional multi-modelo (Gemini + Groq) se activa por completo en la Fase 5.`,
  };
}
