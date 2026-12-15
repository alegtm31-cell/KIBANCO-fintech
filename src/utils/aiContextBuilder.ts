import type {
  Account,
  CasheaProfile,
  CasheaPurchase,
  FinancialProfile,
  RatesSettings,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { calculateCasheaSummary } from './casheaCalculator';
import { convertToUsd, getExchangeGapPct } from './currency';
import { calculateSafeToSpend } from './financeAdvisor';
import { getQuincenaInfo } from './quincena';

/**
 * Builds a compact (< 500 tokens) financial JSON snapshot for Kiba AI prompts.
 */
export function buildCompactAiContext(params: {
  accounts: Account[];
  rates: RatesSettings;
  profile: FinancialProfile;
  casheaProfile: CasheaProfile;
  casheaPurchases: CasheaPurchase[];
  savingsGoals: SavingsGoal[];
  transactions: Transaction[];
}) {
  const qInfo = getQuincenaInfo();
  const safe = calculateSafeToSpend({
    accounts: params.accounts,
    rates: params.rates,
    profile: params.profile,
    casheaPurchases: params.casheaPurchases,
    savingsGoals: params.savingsGoals,
  });
  const cashea = calculateCasheaSummary(
    params.casheaProfile,
    params.casheaPurchases,
    qInfo.quincenaKey
  );

  const balancesByCurrency = params.accounts.reduce<Record<string, number>>(
    (acc, account) => {
      acc[account.currency] = Number(
        ((acc[account.currency] ?? 0) + account.balance).toFixed(2)
      );
      return acc;
    },
    {}
  );

  return {
    q: qInfo.quincenaKey,
    daysLeftQ: qInfo.daysLeftInQuincena,
    daysLeftM: qInfo.daysLeftInMonth,
    rates: {
      bcv: Number(params.rates.bcvUsd.toFixed(2)),
      usdt: Number(params.rates.parallelUsdt.toFixed(2)),
      eur: Number(params.rates.eurBcv.toFixed(2)),
      gapPct: Number(getExchangeGapPct(params.rates).toFixed(1)),
      mode: params.rates.activeRateMode,
    },
    balances: balancesByCurrency,
    safe: {
      liquidUsd: Number(safe.totalLiquidUsd.toFixed(2)),
      todayUsd: Number(safe.safeToSpendTodayUsd.toFixed(2)),
      freeMonthUsd: Number(safe.freeToSpendMonthUsd.toFixed(2)),
      eomProjUsd: Number(safe.projectedEndOfMonthUsd.toFixed(2)),
    },
    weeklyBase: params.profile.weeklyBaselineExpenses.map((w) => ({
      n: w.name,
      usd: Number(
        convertToUsd(w.amount, w.currency, params.rates, params.rates.activeRateMode).toFixed(2)
      ),
    })),
    goals: params.savingsGoals
      .filter((g) => g.status === 'active')
      .map((g) => ({
        n: g.name,
        remUsd: Number(Math.max(0, g.targetAmountUsd - g.savedAmountUsd).toFixed(2)),
        due: g.targetDate ? g.targetDate.slice(0, 10) : null,
        inc: g.includeInSafeToSpend,
      })),
    cashea: {
      availUsd: Number(cashea.availableUsd.toFixed(2)),
      usedUsd: Number(cashea.committedUsd.toFixed(2)),
      dueQUsd: Number(cashea.dueThisQuincenaUsd.toFixed(2)),
    },
    txCount: params.transactions.length,
  };
}
