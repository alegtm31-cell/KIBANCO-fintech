import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  Repeat,
  Shield,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { BaselineFrequency, IncomeFrequency } from '../../types/finance';
import {
  convertToUsd,
  convertUsdToVes,
  formatCurrency,
} from '../../utils/currency';
import {
  getBaselineItemUsdBreakdown,
  getMonthlyExpectedIncomeUsd,
} from '../../utils/financeAdvisor';

const FREQUENCY_OPTIONS: {
  value: BaselineFrequency;
  label: string;
  short: string;
}[] = [
  { value: 'daily', label: 'Diario', short: '/día' },
  { value: 'weekly', label: 'Semanal', short: '/sem' },
  { value: 'monthly', label: 'Mensual', short: '/mes' },
];

const FREQUENCY_UNIT: Record<BaselineFrequency, string> = {
  daily: '/día',
  weekly: '/sem',
  monthly: '/mes',
};

export const BaselineExpensesConfigurator: React.FC = () => {
  const {
    financialProfile,
    rates,
    categories,
    updateIncomeSettings,
    addWeeklyBaselineExpense,
    removeWeeklyBaselineExpense,
  } = useFinanceStore();

  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCurrency, setNewCurrency] = useState<'VES' | 'USD' | 'USDT'>('VES');
  const [newFrequency, setNewFrequency] = useState<BaselineFrequency>('weekly');
  const [newCategoryId, setNewCategoryId] = useState('cat-transporte');

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const baselineTotals = financialProfile.weeklyBaselineExpenses.reduce(
    (acc, item) => {
      const b = getBaselineItemUsdBreakdown(item, rates);
      acc.weekly += b.weeklyUsd;
      acc.monthly += b.monthlyUsd;
      return acc;
    },
    { weekly: 0, monthly: 0 }
  );
  const weeklyTotalUsd = baselineTotals.weekly;
  const monthlyTotalUsd = baselineTotals.monthly;
  const weeklyTotalVes = convertUsdToVes(
    weeklyTotalUsd,
    rates,
    rates.activeRateMode
  );
  const monthlyTotalVes = convertUsdToVes(
    monthlyTotalUsd,
    rates,
    rates.activeRateMode
  );

  const monthlyIncomeUsd = getMonthlyExpectedIncomeUsd(financialProfile, rates);
  const committedPct =
    monthlyIncomeUsd > 0 ? (monthlyTotalUsd / monthlyIncomeUsd) * 100 : 0;

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseFloat(newAmount);
    if (!newName.trim() || !Number.isFinite(parsed) || parsed <= 0) return;

    addWeeklyBaselineExpense({
      name: newName.trim(),
      amount: parsed,
      currency: newCurrency,
      categoryId: newCategoryId,
      frequency: newFrequency,
    });
    setNewName('');
    setNewAmount('');
  };

  return (
    <div className="space-y-4">
      {/* 1. Expected Base Income & Monthly Savings Target */}
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#E8EFFA] text-[#1F6E58] flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#162235]">
                Ingreso Base Esperado
              </h2>
              <p className="text-[11px] text-[#526480]">
                Alimenta tu proyección mensual y Safe-to-Spend
              </p>
            </div>
          </div>
          <span className="text-xs tabular-nums font-bold text-[#1F6E58]">
            {formatCurrency(monthlyIncomeUsd, 'USD')}/mes
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="text-[11px] text-[#526480] block mb-1">
              Monto por cobro
            </label>
            <input
              type="number"
              step="0.01"
              value={financialProfile.expectedIncomeAmount}
              onChange={(e) =>
                updateIncomeSettings({
                  expectedIncomeAmount: Number.parseFloat(e.target.value) || 0,
                })
              }
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-sm tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
            />
          </div>
          <div>
            <label className="text-[11px] text-[#526480] block mb-1">
              Moneda
            </label>
            <select
              value={financialProfile.expectedIncomeCurrency}
              onChange={(e) =>
                updateIncomeSettings({
                  expectedIncomeCurrency: e.target.value as
                    | 'VES'
                    | 'USD'
                    | 'USDT',
                })
              }
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-sm text-[#162235] focus:outline-none focus:border-[#30476B]"
            >
              <option value="USD">USD</option>
              <option value="USDT">USDT</option>
              <option value="VES">Bs</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] text-[#526480] block mb-1">
              Frecuencia
            </label>
            <select
              value={financialProfile.incomeFrequency}
              onChange={(e) =>
                updateIncomeSettings({
                  incomeFrequency: e.target.value as IncomeFrequency,
                })
              }
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
            >
              <option value="weekly">Semanal</option>
              <option value="biweekly">Quincenal</option>
              <option value="monthly">Mensual</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] text-[#526480] block mb-1">
              Ahorro meta fin de mes (USD)
            </label>
            <div className="relative">
              <Shield className="w-3.5 h-3.5 text-[#30476B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                step="1"
                value={financialProfile.targetEndOfMonthSavings}
                onChange={(e) =>
                  updateIncomeSettings({
                    targetEndOfMonthSavings:
                      Number.parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] pl-8 pr-3 py-2 text-xs tabular-nums text-[#30476B] focus:outline-none focus:border-[#30476B]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Weekly Baseline Expenses List + Live Multi-Currency Projection */}
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#E8EFFA] text-[#30476B] flex items-center justify-center">
              <Repeat className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#162235]">
                Gastos Base Estimados
              </h2>
              <p className="text-[11px] text-[#526480]">
                Diarios, semanales o mensuales · conversión automática ({rates.activeRateMode})
              </p>
            </div>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#526480]">
              Equivalente Semanal
            </p>
            <p className="text-base font-extrabold tabular-nums text-[#162235] mt-0.5">
              {formatCurrency(weeklyTotalUsd, 'USD')}
            </p>
            <p className="text-[11px] tabular-nums text-[#30476B]">
              ≈ {formatCurrency(weeklyTotalVes, 'VES')}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#526480]">
              Proyección Mensual
            </p>
            <p className="text-base font-extrabold tabular-nums text-[#6B5830] mt-0.5">
              {formatCurrency(monthlyTotalUsd, 'USD')}
            </p>
            <p className="text-[11px] tabular-nums text-[#526480]">
              ≈ {formatCurrency(monthlyTotalVes, 'VES')}
            </p>
          </div>
        </div>

        {monthlyIncomeUsd > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#526480] flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-[#30476B]" />
                Peso sobre ingreso mensual
              </span>
              <span
                className={`tabular-nums font-bold ${
                  committedPct > 75
                    ? 'text-[#9E3B3B]'
                    : committedPct > 55
                      ? 'text-[#6B5830]'
                      : 'text-[#1F6E58]'
                }`}
              >
                {committedPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#F4F7FB] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  committedPct > 75
                    ? 'bg-[#9E3B3B]'
                    : committedPct > 55
                      ? 'bg-[#6B5830]'
                      : 'bg-[#30476B]'
                }`}
                style={{ width: `${Math.min(100, committedPct)}%` }}
              />
            </div>
          </div>
        )}

        {/* Existing Items */}
        <ul className="space-y-2">
          {financialProfile.weeklyBaselineExpenses.length === 0 ? (
            <li className="rounded-2xl bg-[#F4F7FB] border border-dashed border-[#DCE4F0] p-4 text-center text-xs text-[#526480]">
              Agrega tus gastos recurrentes diarios, semanales o mensuales (ej. Pasaje diario, Mercado semanal, Internet mensual) para que Kibanco proteja tu saldo diario.
            </li>
          ) : (
            financialProfile.weeklyBaselineExpenses.map((item) => {
              const freq = item.frequency ?? 'weekly';
              const breakdown = getBaselineItemUsdBreakdown(item, rates);
              const cat = categories.find((c) => c.id === item.categoryId);

              return (
                <li
                  key={item.id}
                  className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#162235] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#526480]">
                      {cat?.name ?? 'General'} ·{' '}
                      <span className="tabular-nums text-[#162235]">
                        {formatCurrency(item.amount, item.currency)}
                      </span>
                      {FREQUENCY_UNIT[freq]}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-bold tabular-nums text-[#30476B]">
                        {formatCurrency(breakdown.originalUsd, 'USD')}
                        <span className="font-normal text-[10px] text-[#526480]">
                          {FREQUENCY_UNIT[freq]}
                        </span>
                      </p>
                      <p className="text-[10px] tabular-nums text-[#526480]">
                        {formatCurrency(breakdown.monthlyUsd, 'USD')}/mes
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWeeklyBaselineExpense(item.id)}
                      aria-label={`Eliminar ${item.name}`}
                      className="w-7 h-7 rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] text-[#526480] hover:text-[#9E3B3B] hover:border-[#ECCACA] flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        {/* Add New Baseline Form */}
        <form
          onSubmit={handleAddItem}
          className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-[11px] font-semibold text-[#162235]">
              + Agregar rubro base
            </p>
            <div
              role="group"
              aria-label="Frecuencia del gasto"
              className="inline-flex rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] p-0.5"
            >
              {FREQUENCY_OPTIONS.map((opt) => {
                const active = newFrequency === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setNewFrequency(opt.value)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#30476B] text-white'
                        : 'text-[#526480] hover:text-[#162235]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={
              newFrequency === 'daily'
                ? 'Ej. Pasaje diario, Café, Almuerzo...'
                : newFrequency === 'monthly'
                  ? 'Ej. Internet, Gimnasio, Plan móvil, Streaming...'
                  : 'Ej. Pasaje semanal, Comida calle, Salidas...'
            }
            className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
          />

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="0.01"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="Monto"
              className="rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-xs tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
            />
            <select
              value={newCurrency}
              onChange={(e) =>
                setNewCurrency(e.target.value as 'VES' | 'USD' | 'USDT')
              }
              className="rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-2 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
            >
              <option value="VES">Bs (VES)</option>
              <option value="USD">USD</option>
              <option value="USDT">USDT</option>
            </select>
            <select
              value={newCategoryId}
              onChange={(e) => setNewCategoryId(e.target.value)}
              className="rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-2 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
            >
              {expenseCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {Number.parseFloat(newAmount) > 0 && (() => {
            const preview = getBaselineItemUsdBreakdown(
              {
                id: 'preview',
                name: newName,
                amount: Number.parseFloat(newAmount),
                currency: newCurrency,
                categoryId: newCategoryId,
                frequency: newFrequency,
              },
              rates
            );
            return (
              <p className="text-[11px] tabular-nums text-[#30476B]">
                Equivalente: {formatCurrency(preview.weeklyUsd, 'USD')}/sem ·{' '}
                {formatCurrency(preview.monthlyUsd, 'USD')}/mes
              </p>
            );
          })()}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" />
            Agregar al cálculo ({FREQUENCY_OPTIONS.find((o) => o.value === newFrequency)?.label.toLowerCase()})
          </button>
        </form>
      </section>
    </div>
  );
};
