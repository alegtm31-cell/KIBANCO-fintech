import React from 'react';
import { CalendarDays, Target } from 'lucide-react';
import { BaselineExpensesConfigurator } from '../components/budgets/BaselineExpensesConfigurator';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatCurrency } from '../utils/currency';
import { calculateGoalMonthlyReservationUsd } from '../utils/financeAdvisor';
import { formatShortDate, getQuincenaInfo } from '../utils/quincena';

export const PlanPage: React.FC = () => {
  const { savingsGoals, toggleGoalInSafeToSpend } = useFinanceStore();
  const qInfo = getQuincenaInfo();

  return (
    <div className="space-y-4">
      {/* Compact Quincena Header Banner */}
      <div className="rounded-2xl bg-[#111827] border border-[#1F2937] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#F9FAFB]">
              Plan Financiero · {qInfo.quincenaKey}
            </p>
            <p className="text-[11px] text-[#9CA3AF]">
              Día {qInfo.currentDayInQuincena} de {qInfo.totalDaysInQuincena} · Quincena {qInfo.startDay}–{qInfo.endDay}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-[#38BDF8]/15 text-[#38BDF8]">
          {qInfo.daysLeftInQuincena}d rest.
        </span>
      </div>

      {/* Configurador de Ingresos y Gastos Semanales Estimados */}
      <BaselineExpensesConfigurator />

      {/* Active Savings Goals Preview (with live Safe-to-Spend switch) */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#34D399]" />
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Metas y Eventos Activos
            </h2>
          </div>
          <span className="text-[10px] text-[#9CA3AF]">
            Prorrateo automático
          </span>
        </div>

        <div className="space-y-2.5">
          {savingsGoals.map((goal) => {
            const pct =
              goal.targetAmountUsd > 0
                ? Math.min(100, (goal.savedAmountUsd / goal.targetAmountUsd) * 100)
                : 0;
            const monthlyReserve = calculateGoalMonthlyReservationUsd(goal);

            return (
              <div
                key={goal.id}
                className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#F9FAFB]">
                      {goal.name}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {formatCurrency(goal.savedAmountUsd, 'USD')} /{' '}
                      {formatCurrency(goal.targetAmountUsd, 'USD')}
                      {goal.targetDate &&
                        ` · Meta: ${formatShortDate(goal.targetDate)}`}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#34D399]">
                    {goal.includeInSafeToSpend
                      ? `-${formatCurrency(monthlyReserve, 'USD')}/m`
                      : 'Excluida'}
                  </span>
                </div>

                <div className="h-1.5 rounded-full bg-[#111827] overflow-hidden">
                  <div
                    className="h-full bg-[#10B981] rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <label className="flex items-center justify-between pt-1 cursor-pointer">
                  <span className="text-[11px] text-[#9CA3AF]">
                    Considerar en mi disponible (Safe-to-Spend)
                  </span>
                  <input
                    type="checkbox"
                    checked={goal.includeInSafeToSpend}
                    onChange={() => toggleGoalInSafeToSpend(goal.id)}
                    className="accent-[#10B981] w-4 h-4"
                  />
                </label>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
