import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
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
    <section className="rounded-3xl bg-gradient-to-br from-[#111827] via-[#111827] to-[#0D1F22] border border-[#10B981]/30 p-5 shadow-[0_12px_36px_-12px_rgba(16,185,129,0.22)]">
      {/* Header badge */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[#34D399] text-[11px] font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Safe-to-Spend · Hoy</span>
        </div>
        <span className="text-[11px] text-[#9CA3AF]">
          Quedan <strong className="text-[#F9FAFB]">{safe.daysLeftInMonth}</strong> días del mes
        </span>
      </div>

      {/* Main Decision Number */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-[#F9FAFB] font-mono">
            {formatCurrency(safe.safeToSpendTodayUsd, 'USD')}
          </p>
          <p className="text-sm font-mono text-[#38BDF8] mt-0.5">
            ≈ {formatCurrency(safe.safeToSpendTodayVes, 'VES')}{' '}
            <span className="text-[10px] text-[#9CA3AF] font-sans">
              ({rates.activeRateMode === 'BCV' ? 'Tasa BCV' : 'Tasa USDT'})
            </span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Proyección fin de mes
          </p>
          <p
            className={`text-sm font-bold font-mono mt-0.5 ${
              safe.projectedEndOfMonthUsd >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
            }`}
          >
            {formatCurrency(safe.projectedEndOfMonthUsd, 'USD')}
          </p>
          <span
            className={`text-[10px] ${
              isHealthy ? 'text-[#9CA3AF]' : 'text-[#FBBF24]'
            }`}
          >
            {isHealthy
              ? `Libre mes: ${formatCurrency(safe.freeToSpendMonthUsd, 'USD')}`
              : 'Presupuesto ajustado'}
          </span>
        </div>
      </div>

      {/* Deduction Pills */}
      <div className="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-[#1F2937]/80">
        <button
          onClick={() => setActiveTab('plan')}
          className="text-left rounded-2xl bg-[#090D16]/70 border border-[#1F2937] px-2.5 py-2 hover:border-[#38BDF8]/40 transition-colors"
        >
          <div className="flex items-center gap-1 text-[10px] text-[#9CA3AF]">
            <Wallet className="w-3 h-3 text-[#38BDF8]" />
            <span>Sem. rest.</span>
          </div>
          <p className="text-xs font-bold font-mono text-[#F9FAFB] mt-0.5">
            -{formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}
          </p>
        </button>

        <div className="rounded-2xl bg-[#090D16]/70 border border-[#1F2937] px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10px] text-[#9CA3AF]">
            <CreditCard className="w-3 h-3 text-[#FBBF24]" />
            <span>Cashea</span>
          </div>
          <p className="text-xs font-bold font-mono text-[#FBBF24] mt-0.5">
            -{formatCurrency(safe.upcomingCasheaUsd, 'USD')}
          </p>
        </div>

        <button
          onClick={() => setShowBreakdown((v) => !v)}
          className="text-left rounded-2xl bg-[#090D16]/70 border border-[#1F2937] px-2.5 py-2 hover:border-[#10B981]/40 transition-colors"
        >
          <div className="flex items-center gap-1 text-[10px] text-[#9CA3AF]">
            <Target className="w-3 h-3 text-[#34D399]" />
            <span>Metas</span>
          </div>
          <p className="text-xs font-bold font-mono text-[#34D399] mt-0.5">
            -{formatCurrency(safe.reservedGoalsUsd, 'USD')}
          </p>
        </button>
      </div>

      {/* Expandable Formula Breakdown */}
      <button
        onClick={() => setShowBreakdown((v) => !v)}
        className="w-full mt-3 flex items-center justify-center gap-1 text-[11px] font-medium text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors"
      >
        <span>
          {showBreakdown ? 'Ocultar desglose del cálculo' : 'Ver cómo se calcula tu disponible'}
        </span>
        {showBreakdown ? (
          <ChevronUp className="w-3.5 h-3.5" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" />
        )}
      </button>

      {showBreakdown && (
        <div className="mt-3 pt-3 border-t border-[#1F2937] space-y-2 text-xs">
          <div className="flex justify-between text-[#9CA3AF]">
            <span>Liquidez actual en cuentas</span>
            <span className="font-mono text-[#F9FAFB]">
              +{formatCurrency(safe.totalLiquidUsd, 'USD')}
            </span>
          </div>
          {safe.projectedRemainingIncomeUsd > 0 && (
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Ingreso esperado restante del mes</span>
              <span className="font-mono text-[#34D399]">
                +{formatCurrency(safe.projectedRemainingIncomeUsd, 'USD')}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#9CA3AF]">
            <span>
              Gastos semanales ({safe.weeksLeftInMonth.toFixed(1)} sem. rest.)
            </span>
            <span className="font-mono text-[#F87171]">
              -{formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}
            </span>
          </div>
          <div className="flex justify-between text-[#9CA3AF]">
            <span>Cuotas Cashea del mes</span>
            <span className="font-mono text-[#FBBF24]">
              -{formatCurrency(safe.upcomingCasheaUsd, 'USD')}
            </span>
          </div>
          <div className="flex justify-between text-[#9CA3AF]">
            <span>Meta de ahorro fin de mes</span>
            <span className="font-mono text-[#38BDF8]">
              -{formatCurrency(safe.targetEndOfMonthSavingsUsd, 'USD')}
            </span>
          </div>

          {activeGoals.length > 0 && (
            <div className="pt-2 border-t border-[#1F2937]/70 space-y-1.5">
              <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#10B981]" />
                Metas y eventos en tu disponible
              </p>
              {activeGoals.map((goal) => (
                <label
                  key={goal.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#090D16]/70 px-2.5 py-1.5 cursor-pointer"
                >
                  <span className="text-[11px] text-[#F9FAFB] truncate">
                    {goal.name}{' '}
                    <span className="text-[#9CA3AF]">
                      (faltan {formatCurrency(Math.max(0, goal.targetAmountUsd - goal.savedAmountUsd), 'USD')})
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={goal.includeInSafeToSpend}
                    onChange={() => toggleGoalInSafeToSpend(goal.id)}
                    className="accent-[#10B981] w-3.5 h-3.5"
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
