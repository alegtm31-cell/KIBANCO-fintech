import type {
  Account,
  CasheaPurchase,
  FinancialProfile,
  RatesSettings,
  RecurringPayment,
  SafeToSpendResult,
  SavingsGoal,
  WeeklyBaselineExpense,
} from '../types/finance';
import { convertToUsd, convertUsdToVes, getAccountUsdValue } from './currency';
import { getMonthKey, getQuincenaInfo } from './quincena';

/**
 * Calculates how much of an active savings goal must be reserved during the current month
 * based on its targetDate (prorated by remaining months until the event).
 */
export function calculateGoalMonthlyReservationUsd(
  goal: SavingsGoal,
  now: Date = new Date()
): number {
  if (goal.status !== 'active' || !goal.includeInSafeToSpend) return 0;
  const remainingNeeded = Math.max(0, goal.targetAmountUsd - goal.savedAmountUsd);
  if (remainingNeeded <= 0) return 0;

  if (!goal.targetDate) {
    // Continuous general savings goal: reserve a sensible monthly slice (25% of remaining or full if <= $50)
    return remainingNeeded <= 50 ? remainingNeeded : remainingNeeded / 4;
  }

  const target = new Date(goal.targetDate);
  if (Number.isNaN(target.getTime())) return remainingNeeded;

  const msDiff = target.getTime() - now.getTime();
  const daysUntilTarget = Math.max(1, Math.ceil(msDiff / (1000 * 60 * 60 * 24)));

  if (daysUntilTarget <= 31) {
    // Event falls within this month/cycle: reserve full remaining needed
    return remainingNeeded;
  }

  const monthsUntilTarget = Math.max(1, daysUntilTarget / 30);
  return remainingNeeded / monthsUntilTarget;
}

/**
 * Converts a user's configured expected income to a monthly USD estimate.
 */
export function getMonthlyExpectedIncomeUsd(
  profile: FinancialProfile,
  rates: RatesSettings
): number {
  const singlePeriodUsd = convertToUsd(
    profile.expectedIncomeAmount,
    profile.expectedIncomeCurrency,
    rates,
    rates.activeRateMode
  );

  switch (profile.incomeFrequency) {
    case 'weekly':
      return singlePeriodUsd * 4.33;
    case 'biweekly':
      return singlePeriodUsd * 2;
    case 'monthly':
    default:
      return singlePeriodUsd;
  }
}

export function getBaselineItemUsdBreakdown(
  item: WeeklyBaselineExpense,
  rates: RatesSettings,
  daysLeftInMonth = 30,
  weeksLeftInMonth = 4.33
): {
  originalUsd: number;
  weeklyUsd: number;
  monthlyUsd: number;
  remainingUsd: number;
} {
  const originalUsd = convertToUsd(
    item.amount,
    item.currency,
    rates,
    rates.activeRateMode
  );
  const freq = item.frequency ?? 'weekly';

  if (freq === 'daily') {
    return {
      originalUsd,
      weeklyUsd: originalUsd * 7,
      monthlyUsd: originalUsd * 30,
      remainingUsd: originalUsd * daysLeftInMonth,
    };
  }

  if (freq === 'monthly') {
    return {
      originalUsd,
      weeklyUsd: originalUsd / 4.33,
      monthlyUsd: originalUsd,
      remainingUsd: originalUsd * (weeksLeftInMonth / 4.33),
    };
  }

  return {
    originalUsd,
    weeklyUsd: originalUsd,
    monthlyUsd: originalUsd * 4.33,
    remainingUsd: originalUsd * weeksLeftInMonth,
  };
}

/**
 * Core Kibanco Safe-to-Spend decision engine.
 * Computes how much the user can safely spend TODAY and projected end-of-month surplus
 * after deducting remaining weekly baseline expenses, Cashea installments due in the month,
 * active recurring bills, and active savings_goals with includeInSafeToSpend = true.
 */
export function calculateSafeToSpend(params: {
  accounts: Account[];
  rates: RatesSettings;
  profile: FinancialProfile;
  casheaPurchases: CasheaPurchase[];
  savingsGoals: SavingsGoal[];
  recurringPayments?: RecurringPayment[];
  includeGoalsOverride?: boolean;
  now?: Date;
}): SafeToSpendResult {
  const {
    accounts,
    rates,
    profile,
    casheaPurchases,
    savingsGoals,
    recurringPayments = [],
    includeGoalsOverride = true,
    now = new Date(),
  } = params;

  const qInfo = getQuincenaInfo(now);
  const currentMonthKey = getMonthKey(now);

  // 1. Total liquid balance across all accounts in USD
  const totalLiquidUsd = accounts.reduce(
    (sum, acc) => sum + getAccountUsdValue(acc, rates, false),
    0
  );

  // 2. Remaining expected income still to arrive this month (if biweekly and still in Q1, 1 more paycheck; if weekly, remaining weeks)
  const baseIncomeUsd = convertToUsd(
    profile.expectedIncomeAmount,
    profile.expectedIncomeCurrency,
    rates,
    rates.activeRateMode
  );
  let projectedRemainingIncomeUsd = 0;
  if (profile.incomeFrequency === 'biweekly') {
    projectedRemainingIncomeUsd = qInfo.half === 1 ? baseIncomeUsd : 0;
  } else if (profile.incomeFrequency === 'weekly') {
    const remainingFullWeeks = Math.floor(qInfo.daysLeftInMonth / 7);
    projectedRemainingIncomeUsd = baseIncomeUsd * remainingFullWeeks;
  } else {
    projectedRemainingIncomeUsd = 0;
  }

  // 3. Baseline expenses (daily, weekly, monthly) converted to USD at active rate
  const baselineTotals = profile.weeklyBaselineExpenses.reduce(
    (acc, item) => {
      const b = getBaselineItemUsdBreakdown(
        item,
        rates,
        qInfo.daysLeftInMonth,
        qInfo.weeksLeftInMonth
      );
      acc.weekly += b.weeklyUsd;
      acc.monthly += b.monthlyUsd;
      acc.remaining += b.remainingUsd;
      return acc;
    },
    { weekly: 0, monthly: 0, remaining: 0 }
  );
  const weeklyBaselineTotalUsd = baselineTotals.weekly;
  const monthlyBaselineTotalUsd = baselineTotals.monthly;
  const remainingBaselineExpensesUsd = baselineTotals.remaining;

  // 4. Cashea installments due in the current month (still pending)
  const upcomingCasheaUsd = casheaPurchases.reduce((sum, purchase) => {
    const due = purchase.installments
      .filter(
        (inst) =>
          inst.status === 'pending' &&
          inst.dueDate.slice(0, 7) === currentMonthKey
      )
      .reduce((acc, inst) => acc + inst.amountUsd, 0);
    return sum + due;
  }, 0);

  // 5. Upcoming recurring bills for the remainder of the month
  const todayDay = now.getDate();
  const remainingRecurringUsd = recurringPayments
    .filter((r) => r.active && r.dayOfMonth >= todayDay)
    .reduce(
      (sum, r) =>
        sum + convertToUsd(r.amount, r.currency, rates, rates.activeRateMode),
      0
    );

  // 6. Active savings goals & events prorated
  const reservedGoalsUsd = includeGoalsOverride
    ? savingsGoals.reduce(
        (sum, goal) => sum + calculateGoalMonthlyReservationUsd(goal, now),
        0
      )
    : 0;

  // 7. End of month general savings target
  const targetEndOfMonthSavingsUsd = Math.max(0, profile.targetEndOfMonthSavings);

  const totalCommitmentsUsd =
    remainingBaselineExpensesUsd +
    upcomingCasheaUsd +
    remainingRecurringUsd +
    reservedGoalsUsd +
    targetEndOfMonthSavingsUsd;

  const projectedEndOfMonthUsd =
    totalLiquidUsd +
    projectedRemainingIncomeUsd -
    (remainingBaselineExpensesUsd +
      upcomingCasheaUsd +
      remainingRecurringUsd +
      reservedGoalsUsd);

  const freeToSpendMonthUsd =
    totalLiquidUsd + projectedRemainingIncomeUsd - totalCommitmentsUsd;

  const safeToSpendTodayUsd = Math.max(
    0,
    freeToSpendMonthUsd / Math.max(1, qInfo.daysLeftInMonth)
  );
  const safeToSpendTodayVes = convertUsdToVes(
    safeToSpendTodayUsd,
    rates,
    rates.activeRateMode
  );

  return {
    totalLiquidUsd,
    projectedRemainingIncomeUsd,
    remainingBaselineExpensesUsd,
    upcomingCasheaUsd,
    remainingRecurringUsd,
    reservedGoalsUsd,
    targetEndOfMonthSavingsUsd,
    freeToSpendMonthUsd,
    safeToSpendTodayUsd,
    safeToSpendTodayVes,
    projectedEndOfMonthUsd,
    daysLeftInMonth: qInfo.daysLeftInMonth,
    weeksLeftInMonth: qInfo.weeksLeftInMonth,
    weeklyBaselineTotalUsd,
    monthlyBaselineTotalUsd,
  };
}
