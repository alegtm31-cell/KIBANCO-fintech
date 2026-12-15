import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { calculateSafeToSpend } from '../../utils/financeAdvisor';
import { formatCurrency } from '../../utils/currency';

export const SafeToSpendCard: React.FC = () => {
  const {
    accounts,
    rates,
    financialProfile,
    casheaPurchases,
    savingsGoals,
    recurringPayments,
    toggleGoalInSafeToSpend,
  } = useFinanceStore();

  const [showBreakdown, setShowBreakdown] = useState(false);

  const safe = calculateSafeToSpend({
    accounts,
    rates,
    profile: financialProfile,
    casheaPurchases,
    savingsGoals,
    recurringPayments,
  });

  const activeGoals = savingsGoals.filter((g) => g.status === 'active');

  return (
    <section className="rounded-2xl bg-[#30476B] text-white p-5 shadow-[0_10px_28px_-8px_rgba(48,71,107,0.35)]">
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-medium text-[#C7D5EB]">
          Disponible hoy
        </span>
        <span className="text-xs text-[#C7D5EB] tabular-nums">
          {safe.daysLeftInMonth}d restantes
        </span>
      </div>

      {/* Main Decision Figure */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-3xl font-bold tracking-tight text-white tabular-nums">
            {formatCurrency(safe.safeToSpendTodayUsd, 'USD')}
          </p>
          <p className="text-xs font-medium text-[#C7D5EB] mt-1 tabular-nums">
            ≈ {formatCurrency(safe.safeToSpendTodayVes, 'VES')} (
            {rates.activeRateMode === 'BCV' ? 'BCV' : 'USDT'})
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] text-[#C7D5EB]">Cierre de mes</p>
          <p className="text-base font-bold tabular-nums text-white mt-0.5">
            {formatCurrency(safe.projectedEndOfMonthUsd, 'USD')}
          </p>
        </div>
      </div>

      {/* Subtle Expand Toggle */}
      <button
        onClick={() => setShowBreakdown((v) => !v)}
        className="w-full mt-4 pt-2.5 border-t border-white/12 flex items-center justify-between text-xs text-[#C7D5EB] hover:text-white transition-colors"
      >
        <span className="tabular-nums">
          Libre mes: <strong className="text-white">{formatCurrency(safe.freeToSpendMonthUsd, 'USD')}</strong>
        </span>
        <span className="inline-flex items-center gap-1">
          Desglose
          {showBreakdown ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>

      {showBreakdown && (
        <div className="mt-3 pt-3 border-t border-white/15 space-y-2 text-xs">
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Liquidez actual</span>
            <span className="tabular-nums font-semibold text-white">
              +{formatCurrency(safe.totalLiquidUsd, 'USD')}
            </span>
          </div>
          {safe.projectedRemainingIncomeUsd > 0 && (
            <div className="flex justify-between text-[#C7D5EB]">
              <span>Ingresos restantes</span>
              <span className="tabular-nums font-semibold text-white">
                +{formatCurrency(safe.projectedRemainingIncomeUsd, 'USD')}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Gastos base ({safe.weeksLeftInMonth.toFixed(1)} sem.)</span>
            <span className="tabular-nums text-[#C0B296]">
              -{formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}
            </span>
          </div>
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Cashea del mes</span>
            <span className="tabular-nums text-[#C0B296]">
              -{formatCurrency(safe.upcomingCasheaUsd, 'USD')}
            </span>
          </div>
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Ahorro meta</span>
            <span className="tabular-nums text-white">
              -{formatCurrency(safe.targetEndOfMonthSavingsUsd, 'USD')}
            </span>
          </div>

          {activeGoals.length > 0 && (
            <div className="pt-2 border-t border-white/15 space-y-1.5">
              {activeGoals.map((goal) => (
                <label
                  key={goal.id}
                  className="flex items-center justify-between gap-2 py-0.5 cursor-pointer"
                >
                  <span className="text-xs text-white truncate">
                    {goal.name}
                  </span>
                  <input
                    type="checkbox"
                    checked={goal.includeInSafeToSpend}
                    onChange={() => toggleGoalInSafeToSpend(goal.id)}
                    className="accent-[#C0B296] w-3.5 h-3.5"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
