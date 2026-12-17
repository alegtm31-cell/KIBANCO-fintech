import React from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import {
  convertToUsd,
  convertUsdToVes,
  formatCurrency,
} from '../../utils/currency';
import {
  getBaselineItemUsdBreakdown,
  getMonthlyExpectedIncomeUsd,
} from '../../utils/financeAdvisor';
import { getQuincenaWindowByKey } from '../../utils/quincena';

interface QuincenaOverviewCardProps {
  quincenaKey: string;
}

export const QuincenaOverviewCard: React.FC<QuincenaOverviewCardProps> = ({
  quincenaKey,
}) => {
  const { transactions, budgets, financialProfile, casheaPurchases, rates } =
    useFinanceStore();

  const win = getQuincenaWindowByKey(quincenaKey);
  const monthlyExpectedUsd = getMonthlyExpectedIncomeUsd(
    financialProfile,
    rates
  );
  const quincenaIncomeUsd = monthlyExpectedUsd / 2;

  const budgetDoc = budgets[quincenaKey];
  const allocations = budgetDoc?.allocations ?? {};
  const assignedBudgetUsd = Object.values(allocations).reduce(
    (sum, v) => sum + (Number.isFinite(v) ? v : 0),
    0
  );

  const quincenaExpensesUsd = transactions
    .filter((tx) => tx.type === 'expense' && tx.quincenaKey === quincenaKey)
    .reduce((sum, tx) => sum + tx.amountUsdEquivalent, 0);

  const pendingCasheaQuincenaUsd = casheaPurchases.reduce((sum, p) => {
    const due = p.installments
      .filter((i) => i.status === 'pending' && i.quincenaKey === quincenaKey)
      .reduce((acc, i) => acc + i.amountUsd, 0);
    return sum + due;
  }, 0);

  const baseEnvelopeUsd = Math.max(quincenaIncomeUsd, assignedBudgetUsd);
  const remainingQuincenaUsd =
    baseEnvelopeUsd - quincenaExpensesUsd - pendingCasheaQuincenaUsd;
  const remainingQuincenaVes = convertUsdToVes(
    Math.max(0, remainingQuincenaUsd),
    rates,
    rates.activeRateMode
  );

  const freeUnassignedUsd = Math.max(0, quincenaIncomeUsd - assignedBudgetUsd);
  const totalBarBase = Math.max(1, assignedBudgetUsd + freeUnassignedUsd);
  const assignedPct = Math.min(100, (assignedBudgetUsd / totalBarBase) * 100);

  const estimatedWeeklyUsd = financialProfile.weeklyBaselineExpenses.reduce(
    (sum, item) => sum + getBaselineItemUsdBreakdown(item, rates).weeklyUsd,
    0
  );

  const elapsedWeeks =
    win.status === 'future' ? 1 : Math.max(0.5, win.elapsedDays / 7);
  const realWeeklyUsd =
    win.status === 'future' ? 0 : quincenaExpensesUsd / elapsedWeeks;

  const weeklyDiffUsd = realWeeklyUsd - estimatedWeeklyUsd;
  const isOverWeeklyEstimate =
    estimatedWeeklyUsd > 0 && realWeeklyUsd > estimatedWeeklyUsd * 1.05;

  return (
    <section className="rounded-2xl bg-[#30476B] text-white p-5 space-y-4 shadow-[0_10px_28px_-8px_rgba(48,71,107,0.32)]">
      {/* Period & Elapsed % */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 text-[#C7D5EB] text-xs font-semibold">
          <CalendarClock className="w-3.5 h-3.5" />
          <span>
            {win.status === 'current'
              ? `Día ${win.elapsedDays} de ${win.totalDays}`
              : win.status === 'past'
                ? `Cerrada (${win.totalDays} días)`
                : `Próxima (${win.totalDays} días)`}
          </span>
        </div>

        <span className="text-xs font-semibold text-[#C7D5EB] tabular-nums">
          {win.elapsedPct.toFixed(0)}% del tiempo
        </span>
      </div>

      {/* Main Figure */}
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-xs text-[#C7D5EB]">Te queda esta quincena</p>
          <p
            className={`text-3xl font-bold tabular-nums tracking-tight mt-0.5 ${
              remainingQuincenaUsd >= 0 ? 'text-white' : 'text-[#F5C2C2]'
            }`}
          >
            {formatCurrency(remainingQuincenaUsd, 'USD')}
          </p>
          <p className="text-xs tabular-nums text-[#C7D5EB] mt-0.5">
            ≈ {formatCurrency(remainingQuincenaVes, 'VES')} ({rates.activeRateMode})
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] text-[#C7D5EB]">Gastado + Cashea</p>
          <p className="text-base font-bold tabular-nums text-[#C0B296] mt-0.5">
            -{formatCurrency(quincenaExpensesUsd + pendingCasheaQuincenaUsd, 'USD')}
          </p>
          <p className="text-[11px] text-[#C7D5EB]/85 tabular-nums">
            de {formatCurrency(baseEnvelopeUsd, 'USD')}
          </p>
        </div>
      </div>

      {/* Assigned vs Free Bar */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between text-xs text-[#C7D5EB]">
          <span>
            Asignado:{' '}
            <strong className="tabular-nums text-white">
              {formatCurrency(assignedBudgetUsd, 'USD')}
            </strong>
          </span>
          <span>
            Sin asignar:{' '}
            <strong className="tabular-nums text-[#C0B296]">
              {formatCurrency(freeUnassignedUsd, 'USD')}
            </strong>
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden flex">
          <div
            className="h-full bg-[#C7D5EB] transition-all"
            style={{ width: `${assignedPct}%` }}
          />
          <div
            className="h-full bg-[#C0B296]/80 transition-all"
            style={{ width: `${Math.max(0, 100 - assignedPct)}%` }}
          />
        </div>
      </div>

      {/* Weekly Pace Comparison */}
      <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Activity className="w-4 h-4 text-[#C7D5EB] shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              Ritmo semanal: Real vs. Estimado
            </p>
            <p className="text-[11px] text-[#C7D5EB] tabular-nums">
              Real {formatCurrency(realWeeklyUsd, 'USD')}/sem · Est.{' '}
              {formatCurrency(estimatedWeeklyUsd, 'USD')}/sem
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {estimatedWeeklyUsd <= 0 ? (
            <span className="text-xs text-[#C7D5EB]">Sin estimado</span>
          ) : isOverWeeklyEstimate ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FBECEC] text-[#9E3B3B] text-[11px] font-bold tabular-nums">
              <TrendingUp className="w-3 h-3" />+
              {formatCurrency(weeklyDiffUsd, 'USD')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E7F4F0] text-[#1F6E58] text-[11px] font-bold tabular-nums">
              {weeklyDiffUsd < -0.5 ? (
                <>
                  <TrendingDown className="w-3 h-3" />
                  {formatCurrency(weeklyDiffUsd, 'USD')}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  En meta
                </>
              )}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
