import type {
  Account,
  CasheaProfile,
  CasheaPurchase,
  Category,
  FinancialProfile,
  QuincenaBudget,
  RatesSettings,
  RecurringPayment,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { calculateCasheaSummary } from './casheaCalculator';
import {
  convertToUsd,
  getExchangeGapPct,
  getVesDevaluationLossUsd,
} from './currency';
import {
  calculateGoalMonthlyReservationUsd,
  calculateSafeToSpend,
  getMonthlyExpectedIncomeUsd,
} from './financeAdvisor';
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
  categories?: Category[];
  budgets?: Record<string, QuincenaBudget>;
  recurringPayments?: RecurringPayment[];
}) {
  const now = new Date();
  const qInfo = getQuincenaInfo(now);
  const safe = calculateSafeToSpend({
    accounts: params.accounts,
    rates: params.rates,
    profile: params.profile,
    casheaPurchases: params.casheaPurchases,
    savingsGoals: params.savingsGoals,
    recurringPayments: params.recurringPayments,
    now,
  });
  const safeWithoutGoals = calculateSafeToSpend({
    accounts: params.accounts,
    rates: params.rates,
    profile: params.profile,
    casheaPurchases: params.casheaPurchases,
    savingsGoals: params.savingsGoals,
    recurringPayments: params.recurringPayments,
    includeGoalsOverride: false,
    now,
  });
  const cashea = calculateCasheaSummary(
    params.casheaProfile,
    params.casheaPurchases,
    qInfo.quincenaKey,
    now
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

  // Upcoming Cashea installments (top 3 soonest pending)
  const upcomingInstallments = params.casheaPurchases
    .flatMap((p) =>
      p.installments
        .filter((i) => i.status === 'pending')
        .map((i) => ({
          m: p.merchant,
          usd: Number(i.amountUsd.toFixed(2)),
          bsBcv: Number((i.amountUsd * params.rates.bcvUsd).toFixed(0)),
          due: i.dueDate.slice(0, 10),
        }))
    )
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 3);

  // Actual spending accumulated by category in active quincena
  const catMap = new Map(
    (params.categories ?? []).map((c) => [c.id, c.name])
  );
  const activeAllocs = params.budgets?.[qInfo.quincenaKey]?.allocations ?? {};
  const spentByCatId = params.transactions
    .filter((tx) => tx.type === 'expense' && tx.quincenaKey === qInfo.quincenaKey)
    .reduce<Record<string, number>>((acc, tx) => {
      const key = tx.categoryId ?? 'other';
      acc[key] = (acc[key] ?? 0) + tx.amountUsdEquivalent;
      return acc;
    }, {});

  const catKeys = Array.from(
    new Set([...Object.keys(spentByCatId), ...Object.keys(activeAllocs)])
  );
  const catSpentQ = catKeys.map((cid) => ({
    c: catMap.get(cid) ?? cid,
    spent: Number((spentByCatId[cid] ?? 0).toFixed(2)),
    lim: activeAllocs[cid] ? Number(activeAllocs[cid].toFixed(2)) : null,
  }));

  return {
    q: qInfo.quincenaKey,
    dayQ: `${qInfo.currentDayInQuincena}/${qInfo.totalDaysInQuincena}`,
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
    vesLossUsd: Number(
      getVesDevaluationLossUsd(params.accounts, params.rates).toFixed(2)
    ),
    incomeMUsd: Number(
      getMonthlyExpectedIncomeUsd(params.profile, params.rates).toFixed(2)
    ),
    safe: {
      liquidUsd: Number(safe.totalLiquidUsd.toFixed(2)),
      todayUsd: Number(safe.safeToSpendTodayUsd.toFixed(2)),
      freeMonthUsd: Number(safe.freeToSpendMonthUsd.toFixed(2)),
      freeNoGoalsUsd: Number(safeWithoutGoals.freeToSpendMonthUsd.toFixed(2)),
      eomProjUsd: Number(safe.projectedEndOfMonthUsd.toFixed(2)),
    },
    weeklyBase: params.profile.weeklyBaselineExpenses.map((w) => ({
      n: w.name,
      f: w.frequency ?? 'weekly',
      orig: `${w.amount} ${w.currency}`,
      usd: Number(
        convertToUsd(
          w.amount,
          w.currency,
          params.rates,
          params.rates.activeRateMode
        ).toFixed(2)
      ),
    })),
    goals: params.savingsGoals
      .filter((g) => g.status === 'active')
      .map((g) => {
        const rem = Math.max(0, g.targetAmountUsd - g.savedAmountUsd);
        const reqM = calculateGoalMonthlyReservationUsd(g, now);
        return {
          id: g.id,
          n: g.name,
          remUsd: Number(rem.toFixed(2)),
          reqQUsd: Number((reqM / 2).toFixed(2)),
          due: g.targetDate ? g.targetDate.slice(0, 10) : null,
          inc: g.includeInSafeToSpend,
        };
      }),
    cashea: {
      availUsd: Number(cashea.availableUsd.toFixed(2)),
      usedUsd: Number(cashea.committedUsd.toFixed(2)),
      dueQUsd: Number(cashea.dueThisQuincenaUsd.toFixed(2)),
      next: upcomingInstallments,
    },
    catSpentQ,
  };
}
