import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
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
    setActiveTab,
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
  const availableFundsUsd =
    safe.totalLiquidUsd + safe.projectedRemainingIncomeUsd;
  const totalCommitmentsUsd =
    safe.remainingBaselineExpensesUsd +
    safe.upcomingCasheaUsd +
    safe.remainingRecurringUsd +
    safe.reservedGoalsUsd +
    safe.targetEndOfMonthSavingsUsd;
  const isDeficit = safe.freeToSpendMonthUsd < 0;

  return (
    <section className="rounded-2xl bg-[#30476B] text-white p-5 shadow-[0_10px_28px_-8px_rgba(48,71,107,0.35)] space-y-3.5">
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-xs font-semibold text-white">
            Puedes gastar hoy
          </span>
          <p className="text-[11px] text-[#C7D5EB]">
            Presupuesto diario tras cubrir tus compromisos del mes
          </p>
        </div>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/10 text-[#C7D5EB] tabular-nums shrink-0">
          {safe.daysLeftInMonth}d restantes
        </span>
      </div>

      {/* Main Decision Figure + Clear Status */}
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

        <div
          className={`rounded-xl px-2.5 py-1.5 text-right border ${
            isDeficit
              ? 'bg-[#6B5830]/35 border-[#C0B296]/50 text-[#F5E6C8]'
              : 'bg-[#1F6E58]/35 border-[#76C7AE]/40 text-[#D7F5EA]'
          }`}
        >
          <p className="text-[10px] font-semibold inline-flex items-center gap-1 justify-end">
            {isDeficit ? (
              <>
                <AlertTriangle className="w-3 h-3 shrink-0" />
                Falta para el mes
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                Mes cubierto
              </>
            )}
          </p>
          <p className="text-xs font-bold tabular-nums mt-0.5">
            {isDeficit
              ? `-${formatCurrency(Math.abs(safe.freeToSpendMonthUsd), 'USD')}`
              : `+${formatCurrency(safe.freeToSpendMonthUsd, 'USD')}`}
          </p>
        </div>
      </div>

      {/* At-a-glance Formula Strip */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-white/8 border border-white/10 px-3 py-2">
          <p className="text-[10px] text-[#C7D5EB]">Con lo que cuentas</p>
          <p className="text-sm font-bold tabular-nums text-white mt-0.5">
            +{formatCurrency(availableFundsUsd, 'USD')}
          </p>
          <p className="text-[10px] text-[#C7D5EB]/80 truncate">
            Cuentas + ingresos por entrar
          </p>
        </div>
        <div className="rounded-xl bg-white/8 border border-white/10 px-3 py-2">
          <p className="text-[10px] text-[#C7D5EB]">Compromisos del mes</p>
          <p className="text-sm font-bold tabular-nums text-[#F5E6C8] mt-0.5">
            -{formatCurrency(totalCommitmentsUsd, 'USD')}
          </p>
          <p className="text-[10px] text-[#C7D5EB]/80 truncate">
            Gastos base, Cashea y metas
          </p>
        </div>
      </div>

      {/* Subtle Expand Toggle */}
      <button
        onClick={() => setShowBreakdown((v) => !v)}
        className="w-full pt-2.5 border-t border-white/12 flex items-center justify-between text-xs text-[#C7D5EB] hover:text-white transition-colors"
      >
        <span className="tabular-nums">
          Cierre proyectado:{' '}
          <strong className="text-white">
            {formatCurrency(safe.projectedEndOfMonthUsd, 'USD')}
          </strong>
        </span>
        <span className="inline-flex items-center gap-1 font-medium">
          {showBreakdown ? 'Ocultar desglose' : 'Ver desglose completo'}
          {showBreakdown ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>

      {showBreakdown && (
        <div className="pt-2.5 border-t border-white/15 space-y-2 text-xs">
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Liquidez actual en cuentas</span>
            <span className="tabular-nums font-semibold text-white">
              +{formatCurrency(safe.totalLiquidUsd, 'USD')}
            </span>
          </div>
          {safe.projectedRemainingIncomeUsd > 0 && (
            <div className="flex justify-between text-[#C7D5EB]">
              <span>Ingresos esperados restantes</span>
              <span className="tabular-nums font-semibold text-white">
                +{formatCurrency(safe.projectedRemainingIncomeUsd, 'USD')}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#C7D5EB]">
            <span>Gastos base ({safe.weeksLeftInMonth.toFixed(1)} sem.)</span>
            <span className="tabular-nums text-[#F5E6C8]">
              -{formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}
            </span>
          </div>
          {safe.upcomingCasheaUsd > 0 && (
            <div className="flex justify-between text-[#C7D5EB]">
              <span>Cuotas Cashea del mes</span>
              <span className="tabular-nums text-[#F5E6C8]">
                -{formatCurrency(safe.upcomingCasheaUsd, 'USD')}
              </span>
            </div>
          )}
          {safe.remainingRecurringUsd > 0 && (
            <div className="flex justify-between text-[#C7D5EB]">
              <span>Pagos recurrentes del mes</span>
              <span className="tabular-nums text-[#F5E6C8]">
                -{formatCurrency(safe.remainingRecurringUsd, 'USD')}
              </span>
            </div>
          )}
          {safe.reservedGoalsUsd > 0 && (
            <div className="flex justify-between text-[#C7D5EB]">
              <span>Metas activas reservadas</span>
              <span className="tabular-nums text-[#F5E6C8]">
                -{formatCurrency(safe.reservedGoalsUsd, 'USD')}
              </span>
            </div>
          )}
          {safe.targetEndOfMonthSavingsUsd > 0 && (
            <div className="flex justify-between text-[#C7D5EB]">
              <span>Ahorro meta fin de mes</span>
              <span className="tabular-nums text-[#F5E6C8]">
                -{formatCurrency(safe.targetEndOfMonthSavingsUsd, 'USD')}
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-white/15 flex justify-between font-bold text-white">
            <span>Saldo libre del mes</span>
            <span className="tabular-nums">
              {formatCurrency(safe.freeToSpendMonthUsd, 'USD')}
            </span>
          </div>

          {activeGoals.length > 0 && (
            <div className="pt-2 border-t border-white/15 space-y-1.5">
              <p className="text-[10px] text-[#C7D5EB]">
                Incluir metas en este cálculo:
              </p>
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

          <button
            type="button"
            onClick={() => setActiveTab('plan')}
            className="w-full mt-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white flex items-center justify-center gap-1 transition-colors"
          >
            Ajustar gastos base o metas en Plan
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
};
