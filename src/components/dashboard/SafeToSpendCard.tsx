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
    setActiveTab,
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

  const isHealthy = safe.freeToSpendMonthUsd > 0;
  const activeGoals = savingsGoals.filter((g) => g.status === 'active');

  return (
    <section className="rounded-2xl bg-[#30476B] text-white p-5 shadow-[0_10px_28px_-8px_rgba(48,71,107,0.35)]">
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-[#C7D5EB]">
          Disponible para hoy
        </span>
        <span className="text-xs text-[#C7D5EB] tabular-nums">
          Quedan <strong className="text-white">{safe.daysLeftInMonth}</strong>{' '}
          días del mes
        </span>
      </div>

      {/* Main Decision Figure */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-3xl font-bold tracking-tight text-white tabular-nums">
            {formatCurrency(safe.safeToSpendTodayUsd, 'USD')}
          </p>
          <p className="text-sm font-medium text-[#C7D5EB] mt-0.5 tabular-nums">
            ≈ {formatCurrency(safe.safeToSpendTodayVes, 'VES')}{' '}
            <span className="text-xs text-[#C7D5EB]/80">
              ({rates.activeRateMode === 'BCV' ? 'BCV' : 'USDT'})
            </span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] text-[#C7D5EB]">Proyección cierre mes</p>
          <p className="text-base font-bold tabular-nums text-white mt-0.5">
            {formatCurrency(safe.projectedEndOfMonthUsd, 'USD')}
          </p>
          <span
            className={`text-[11px] tabular-nums ${
              isHealthy ? 'text-[#C7D5EB]' : 'text-[#C0B296]'
            }`}
          >
            {isHealthy
              ? `Libre mes: ${formatCurrency(safe.freeToSpendMonthUsd, 'USD')}`
              : 'Margen ajustado'}
          </span>
        </div>
      </div>

      {/* Clean 3-Column Deduction Strip (no nested bordered boxes) */}
      <div className="grid grid-cols-3 divide-x divide-white/15 mt-5 pt-4 border-t border-white/15">
        <button
          onClick={() => setActiveTab('plan')}
          className="text-left pr-2 hover:opacity-85 transition-opacity"
        >
          <p className="text-[11px] text-[#C7D5EB]">Gastos sem.</p>
          <p className="text-sm font-semibold tabular-nums text-white mt-0.5">
            -{formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}
          </p>
        </button>

        <div className="px-3">
          <p className="text-[11px] text-[#C7D5EB]">Cashea mes</p>
          <p className="text-sm font-semibold tabular-nums text-[#C0B296] mt-0.5">
            -{formatCurrency(safe.upcomingCasheaUsd, 'USD')}
          </p>
        </div>

        <button
          onClick={() => setShowBreakdown((v) => !v)}
          className="text-left pl-3 hover:opacity-85 transition-opacity"
        >
          <p className="text-[11px] text-[#C7D5EB]">Metas</p>
          <p className="text-sm font-semibold tabular-nums text-white mt-0.5">
            -{formatCurrency(safe.reservedGoalsUsd, 'USD')}
          </p>
        </button>
      </div>

      {/* Expandable Formula Breakdown */}
      <button
        onClick={() => setShowBreakdown((v) => !v)}
        className="w-full mt-3.5 pt-2.5 border-t border-white/10 flex items-center justify-center gap-1 text-xs font-medium text-[#C7D5EB] hover:text-white transition-colors"
      >
        <span>
          {showBreakdown ? 'Ocultar desglose' : 'Ver desglose del cálculo'}
        </span>
        {showBreakdown ? (
          <ChevronUp className="w-3.5 h-3.5" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" />
        )}
      </button>

      {showBreakdown && (
        <div className="mt-3 pt-3 border-t border-white/15 space-y-2 text-xs">
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Liquidez actual en cuentas</span>
            <span className="tabular-nums font-semibold text-white">
              +{formatCurrency(safe.totalLiquidUsd, 'USD')}
            </span>
          </div>
          {safe.projectedRemainingIncomeUsd > 0 && (
            <div className="flex justify-between text-[#C7D5EB]">
              <span>Ingreso esperado restante</span>
              <span className="tabular-nums font-semibold text-white">
                +{formatCurrency(safe.projectedRemainingIncomeUsd, 'USD')}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#C7D5EB]">
            <span>
              Gastos semanales ({safe.weeksLeftInMonth.toFixed(1)} sem. rest.)
            </span>
            <span className="tabular-nums text-[#C0B296]">
              -{formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}
            </span>
          </div>
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Cuotas Cashea del mes</span>
            <span className="tabular-nums text-[#C0B296]">
              -{formatCurrency(safe.upcomingCasheaUsd, 'USD')}
            </span>
          </div>
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Meta de ahorro fin de mes</span>
            <span className="tabular-nums text-white">
              -{formatCurrency(safe.targetEndOfMonthSavingsUsd, 'USD')}
            </span>
          </div>

          {activeGoals.length > 0 && (
            <div className="pt-2.5 border-t border-white/15 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#C7D5EB]">
                Metas reservadas en tu disponible
              </p>
              {activeGoals.map((goal) => (
                <label
                  key={goal.id}
                  className="flex items-center justify-between gap-2 py-1 cursor-pointer"
                >
                  <span className="text-xs text-white truncate">
                    {goal.name}{' '}
                    <span className="text-[#C7D5EB] tabular-nums">
                      (faltan{' '}
                      {formatCurrency(
                        Math.max(0, goal.targetAmountUsd - goal.savedAmountUsd),
                        'USD'
                      )}
                      )
                    </span>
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
