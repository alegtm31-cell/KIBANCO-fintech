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
import type { IncomeFrequency } from '../../types/finance';
import {
  convertToUsd,
  convertUsdToVes,
  formatCurrency,
} from '../../utils/currency';
import { getMonthlyExpectedIncomeUsd } from '../../utils/financeAdvisor';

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
  const [newCategoryId, setNewCategoryId] = useState('cat-transporte');

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const weeklyTotalUsd = financialProfile.weeklyBaselineExpenses.reduce(
    (sum, item) =>
      sum + convertToUsd(item.amount, item.currency, rates, rates.activeRateMode),
    0
  );
  const monthlyTotalUsd = weeklyTotalUsd * 4.33;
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
    });
    setNewName('');
    setNewAmount('');
  };

  return (
    <div className="space-y-4">
      {/* 1. Expected Base Income & Monthly Savings Target */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#10B981]/15 text-[#34D399] flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F9FAFB]">
                Ingreso Base Esperado
              </h2>
              <p className="text-[11px] text-[#9CA3AF]">
                Alimenta tu proyección mensual y Safe-to-Spend
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-[#34D399]">
            {formatCurrency(monthlyIncomeUsd, 'USD')}/mes
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="text-[11px] text-[#9CA3AF] block mb-1">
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
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-sm font-mono text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="text-[11px] text-[#9CA3AF] block mb-1">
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
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-sm text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            >
              <option value="USD">USD</option>
              <option value="USDT">USDT</option>
              <option value="VES">Bs</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] text-[#9CA3AF] block mb-1">
              Frecuencia
            </label>
            <select
              value={financialProfile.incomeFrequency}
              onChange={(e) =>
                updateIncomeSettings({
                  incomeFrequency: e.target.value as IncomeFrequency,
                })
              }
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            >
              <option value="weekly">Semanal</option>
              <option value="biweekly">Quincenal</option>
              <option value="monthly">Mensual</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] text-[#9CA3AF] block mb-1">
              Ahorro meta fin de mes (USD)
            </label>
            <div className="relative">
              <Shield className="w-3.5 h-3.5 text-[#38BDF8] absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] pl-8 pr-3 py-2 text-xs font-mono text-[#38BDF8] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Weekly Baseline Expenses List + Live Multi-Currency Projection */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <Repeat className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F9FAFB]">
                Gastos Semanales Estimados
              </h2>
              <p className="text-[11px] text-[#9CA3AF]">
                Regístralos en Bs o divisas · conversión automática ({rates.activeRateMode})
              </p>
            </div>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
              Comprometido Semanal
            </p>
            <p className="text-base font-extrabold font-mono text-[#F9FAFB] mt-0.5">
              {formatCurrency(weeklyTotalUsd, 'USD')}
            </p>
            <p className="text-[11px] font-mono text-[#38BDF8]">
              ≈ {formatCurrency(weeklyTotalVes, 'VES')}
            </p>
          </div>
          <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
              Proyección Mensual (×4.33)
            </p>
            <p className="text-base font-extrabold font-mono text-[#FBBF24] mt-0.5">
              {formatCurrency(monthlyTotalUsd, 'USD')}
            </p>
            <p className="text-[11px] font-mono text-[#9CA3AF]">
              ≈ {formatCurrency(monthlyTotalVes, 'VES')}
            </p>
          </div>
        </div>

        {monthlyIncomeUsd > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#9CA3AF] flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-[#38BDF8]" />
                Peso sobre ingreso mensual
              </span>
              <span
                className={`font-mono font-bold ${
                  committedPct > 75
                    ? 'text-[#F87171]'
                    : committedPct > 55
                      ? 'text-[#FBBF24]'
                      : 'text-[#34D399]'
                }`}
              >
                {committedPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#090D16] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  committedPct > 75
                    ? 'bg-[#F87171]'
                    : committedPct > 55
                      ? 'bg-[#FBBF24]'
                      : 'bg-[#10B981]'
                }`}
                style={{ width: `${Math.min(100, committedPct)}%` }}
              />
            </div>
          </div>
        )}

        {/* Existing Items */}
        <ul className="space-y-2">
          {financialProfile.weeklyBaselineExpenses.length === 0 ? (
            <li className="rounded-2xl bg-[#090D16]/70 border border-dashed border-[#1F2937] p-4 text-center text-xs text-[#9CA3AF]">
              Agrega tus gastos recurrentes semanales (ej. Pasaje en Bs, Comida semanal, Salidas) para que Kibanco proteja tu saldo diario.
            </li>
          ) : (
            financialProfile.weeklyBaselineExpenses.map((item) => {
              const usdVal = convertToUsd(
                item.amount,
                item.currency,
                rates,
                rates.activeRateMode
              );
              const cat = categories.find((c) => c.id === item.categoryId);

              return (
                <li
                  key={item.id}
                  className="rounded-2xl bg-[#090D16] border border-[#1F2937] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F9FAFB] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {cat?.name ?? 'General'} ·{' '}
                      <span className="font-mono text-[#F9FAFB]">
                        {formatCurrency(item.amount, item.currency)}
                      </span>
                      /sem
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-bold font-mono text-[#38BDF8]">
                        {formatCurrency(usdVal, 'USD')}
                      </p>
                      <p className="text-[10px] font-mono text-[#9CA3AF]">
                        {formatCurrency(usdVal * 4.33, 'USD')}/mes
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWeeklyBaselineExpense(item.id)}
                      aria-label={`Eliminar ${item.name}`}
                      className="w-7 h-7 rounded-lg bg-[#111827] border border-[#1F2937] text-[#9CA3AF] hover:text-[#F87171] hover:border-[#F87171]/40 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        {/* Add New Weekly Baseline Form */}
        <form
          onSubmit={handleAddItem}
          className="rounded-2xl bg-[#090D16]/80 border border-[#1F2937] p-3 space-y-2.5"
        >
          <p className="text-[11px] font-semibold text-[#F9FAFB]">
            + Agregar rubro semanal
          </p>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ej. Pasaje semanal, Comida calle, Gym..."
            className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="0.01"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="Monto"
              className="rounded-xl bg-[#111827] border border-[#1F2937] px-3 py-2 text-xs font-mono text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            />
            <select
              value={newCurrency}
              onChange={(e) =>
                setNewCurrency(e.target.value as 'VES' | 'USD' | 'USDT')
              }
              className="rounded-xl bg-[#111827] border border-[#1F2937] px-2 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            >
              <option value="VES">Bs (VES)</option>
              <option value="USD">USD</option>
              <option value="USDT">USDT</option>
            </select>
            <select
              value={newCategoryId}
              onChange={(e) => setNewCategoryId(e.target.value)}
              className="rounded-xl bg-[#111827] border border-[#1F2937] px-2 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            >
              {expenseCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {Number.parseFloat(newAmount) > 0 && (
            <p className="text-[11px] font-mono text-[#38BDF8]">
              Equivalente:{' '}
              {formatCurrency(
                convertToUsd(
                  Number.parseFloat(newAmount),
                  newCurrency,
                  rates,
                  rates.activeRateMode
                ),
                'USD'
              )}
              /sem ·{' '}
              {formatCurrency(
                convertToUsd(
                  Number.parseFloat(newAmount),
                  newCurrency,
                  rates,
                  rates.activeRateMode
                ) * 4.33,
                'USD'
              )}
              /mes
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#090D16] text-xs font-bold flex items-center justify-center gap-1.5 hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" />
            Agregar al cálculo semanal
          </button>
        </form>
      </section>
    </div>
  );
};
