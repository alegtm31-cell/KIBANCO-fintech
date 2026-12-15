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
import { getMonthlyExpectedIncomeUsd } from '../../utils/financeAdvisor';
import { getQuincenaWindowByKey } from '../../utils/quincena';

interface QuincenaOverviewCardProps {
  quincenaKey: string;
}

export const QuincenaOverviewCard: React.FC<QuincenaOverviewCardProps> = ({
  quincenaKey,
}) => {
  const {
    transactions,
    budgets,
    financialProfile,
    casheaPurchases,
    rates,
  } = useFinanceStore();

  const win = getQuincenaWindowByKey(quincenaKey);

  // 1. Quincena income capacity (half of monthly expected income)
  const monthlyExpectedUsd = getMonthlyExpectedIncomeUsd(
    financialProfile,
    rates
  );
  const quincenaIncomeUsd = monthlyExpectedUsd / 2;

  // 2. Budget allocations for this quincenaKey
  const budgetDoc = budgets[quincenaKey];
  const allocations = budgetDoc?.allocations ?? {};
  const assignedBudgetUsd = Object.values(allocations).reduce(
    (sum, v) => sum + (Number.isFinite(v) ? v : 0),
    0
  );

  // 3. Actual expenses recorded in this quincenaKey + pending Cashea due in this quincenaKey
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

  // Assigned vs Free (Unassigned) budget split
  const freeUnassignedUsd = Math.max(0, quincenaIncomeUsd - assignedBudgetUsd);
  const totalBarBase = Math.max(1, assignedBudgetUsd + freeUnassignedUsd);
  const assignedPct = Math.min(100, (assignedBudgetUsd / totalBarBase) * 100);

  // Weekly Real vs Weekly Estimated comparison
  const estimatedWeeklyUsd = financialProfile.weeklyBaselineExpenses.reduce(
    (sum, item) =>
      sum + convertToUsd(item.amount, item.currency, rates, rates.activeRateMode),
    0
  );

  const elapsedWeeks =
    win.status === 'future'
      ? 1
      : Math.max(0.5, win.elapsedDays / 7);
  const realWeeklyUsd =
    win.status === 'future' ? 0 : quincenaExpensesUsd / elapsedWeeks;

  const weeklyDiffUsd = realWeeklyUsd - estimatedWeeklyUsd;
  const isOverWeeklyEstimate =
    estimatedWeeklyUsd > 0 && realWeeklyUsd > estimatedWeeklyUsd * 1.05;

  return (
    <section className="rounded-3xl bg-gradient-to-br from-[#111827] via-[#111827] to-[#0D1E28] border border-[#1F2937] p-5 space-y-4 shadow-lg">
      {/* Top Row: Quincena Label + "Día X de 14" */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/30 text-[#38BDF8] text-[11px] font-semibold">
          <CalendarClock className="w-3.5 h-3.5" />
          <span>
            {win.status === 'current'
              ? `Día ${win.elapsedDays} de ${win.totalDays}`
              : win.status === 'past'
                ? `Cerrada (${win.totalDays} días)`
                : `Próxima (${win.totalDays} días)`}
          </span>
        </div>

        <span className="text-[11px] text-[#9CA3AF] font-mono">
          {win.elapsedPct.toFixed(0)}% del tiempo
        </span>
      </div>

      {/* Main Balance: "Te queda esta quincena" */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#9CA3AF]">
            Te queda esta quincena
          </p>
          <p
            className={`text-3xl font-extrabold font-mono tracking-tight mt-0.5 ${
              remainingQuincenaUsd >= 0 ? 'text-[#F9FAFB]' : 'text-[#F87171]'
            }`}
          >
            {formatCurrency(remainingQuincenaUsd, 'USD')}
          </p>
          <p className="text-xs font-mono text-[#38BDF8] mt-0.5">
            ≈ {formatCurrency(remainingQuincenaVes, 'VES')}{' '}
            <span className="text-[10px] font-sans text-[#9CA3AF]">
              ({rates.activeRateMode})
            </span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Gastado + Cashea Q
          </p>
          <p className="text-sm font-bold font-mono text-[#F87171] mt-0.5">
            -{formatCurrency(quincenaExpensesUsd + pendingCasheaQuincenaUsd, 'USD')}
          </p>
          <p className="text-[10px] text-[#9CA3AF]">
            de {formatCurrency(baseEnvelopeUsd, 'USD')} cap.
          </p>
        </div>
      </div>

      {/* Progress Bar: Presupuesto asignado vs Gasto libre (sin asignar) */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#9CA3AF]">
            Asignado:{' '}
            <strong className="font-mono text-[#10B981]">
              {formatCurrency(assignedBudgetUsd, 'USD')}
            </strong>
          </span>
          <span className="text-[#9CA3AF]">
            Libre sin asignar:{' '}
            <strong className="font-mono text-[#38BDF8]">
              {formatCurrency(freeUnassignedUsd, 'USD')}
            </strong>
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[#090D16] border border-[#1F2937] overflow-hidden flex">
          <div
            className="h-full bg-[#10B981] transition-all"
            style={{ width: `${assignedPct}%` }}
            title="Presupuesto asignado"
          />
          <div
            className="h-full bg-[#38BDF8]/45 transition-all"
            style={{ width: `${Math.max(0, 100 - assignedPct)}%` }}
            title="Gasto libre sin asignar"
          />
        </div>
      </div>

      {/* Comparativa: Gasto Semanal Real vs. Gasto Semanal Estimado */}
      <div className="rounded-2xl bg-[#090D16]/85 border border-[#1F2937] p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center ${
              isOverWeeklyEstimate
                ? 'bg-[#F87171]/15 text-[#F87171]'
                : 'bg-[#34D399]/15 text-[#34D399]'
            }`}
          >
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#F9FAFB] truncate">
              Ritmo Semanal: Real vs. Estimado
            </p>
            <p className="text-[11px] text-[#9CA3AF] font-mono">
              Real {formatCurrency(realWeeklyUsd, 'USD')}/sem · Est.{' '}
              {formatCurrency(estimatedWeeklyUsd, 'USD')}/sem
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {estimatedWeeklyUsd <= 0 ? (
            <span className="text-[10px] text-[#9CA3AF]">Sin estimado</span>
          ) : isOverWeeklyEstimate ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F87171]/15 text-[#F87171] text-[10px] font-bold font-mono">
              <TrendingUp className="w-3 h-3" />+
              {formatCurrency(weeklyDiffUsd, 'USD')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#34D399]/15 text-[#34D399] text-[10px] font-bold font-mono">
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
