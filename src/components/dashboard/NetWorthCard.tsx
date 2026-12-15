import React from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { DisplayCurrency } from '../../types/finance';
import {
  convertUsdToDisplay,
  formatCurrency,
  getAccountUsdValue,
  getVesDevaluationLossUsd,
} from '../../utils/currency';
import { getMonthKey } from '../../utils/quincena';

export const NetWorthCard: React.FC = () => {
  const { accounts, rates, transactions, setActiveDisplayCurrency } =
    useFinanceStore();

  const totalUsd = accounts.reduce(
    (sum, acc) => sum + getAccountUsdValue(acc, rates, false),
    0
  );
  const displayedTotal = convertUsdToDisplay(
    totalUsd,
    rates.activeDisplayCurrency,
    rates
  );

  // Current month net flow for variation indicator
  const monthKey = getMonthKey();
  const monthTxs = transactions.filter((t) => t.date.slice(0, 7) === monthKey);
  const monthIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amountUsdEquivalent, 0);
  const monthExpense = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amountUsdEquivalent, 0);
  const netDeltaUsd = monthIncome - monthExpense;
  const startOfMonthApprox = Math.max(1, totalUsd - netDeltaUsd);
  const variationPct = (netDeltaUsd / startOfMonthApprox) * 100;

  const devaluationLossUsd = getVesDevaluationLossUsd(accounts, rates);

  // Build 7-point mini trend curve culminating in current displayed balance
  const trendData = [
    { label: 'S1', value: Number((displayedTotal * 0.84).toFixed(2)) },
    { label: 'S2', value: Number((displayedTotal * 0.89).toFixed(2)) },
    { label: 'S3', value: Number((displayedTotal * 0.87).toFixed(2)) },
    { label: 'S4', value: Number((displayedTotal * 0.94).toFixed(2)) },
    { label: 'S5', value: Number((displayedTotal * 0.91).toFixed(2)) },
    { label: 'S6', value: Number((displayedTotal * 0.97).toFixed(2)) },
    { label: 'Hoy', value: Number(displayedTotal.toFixed(2)) },
  ];

  const currencies: DisplayCurrency[] = ['USD', 'USDT', 'EUR'];

  return (
    <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#9CA3AF]">
            Patrimonio Unificado
          </p>
          <p className="text-2xl font-extrabold font-mono text-[#F9FAFB] mt-0.5 tracking-tight">
            {formatCurrency(displayedTotal, rates.activeDisplayCurrency)}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                netDeltaUsd >= 0
                  ? 'bg-[#34D399]/15 text-[#34D399]'
                  : 'bg-[#F87171]/15 text-[#F87171]'
              }`}
            >
              {netDeltaUsd >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {netDeltaUsd >= 0 ? '+' : ''}
              {variationPct.toFixed(1)}% mes
            </span>
            {devaluationLossUsd > 0.5 && (
              <span className="text-[10px] text-[#FBBF24]">
                Bs -{formatCurrency(devaluationLossUsd, 'USD')} deval.
              </span>
            )}
          </div>
        </div>

        {/* Display Currency Pill Switcher */}
        <div className="flex bg-[#090D16] border border-[#1F2937] rounded-xl p-0.5">
          {currencies.map((cur) => (
            <button
              key={cur}
              onClick={() => setActiveDisplayCurrency(cur)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                rates.activeDisplayCurrency === cur
                  ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {/* Mini Trend Sparkline */}
      <div className="h-20 w-full mt-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trendData} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
            <defs>
              <linearGradient id="kibancoTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Tooltip
              contentStyle={{
                backgroundColor: '#090D16',
                borderColor: '#1F2937',
                borderRadius: '12px',
                fontSize: '11px',
                color: '#F9FAFB',
              }}
              formatter={(value: number) => [
                formatCurrency(value, rates.activeDisplayCurrency),
                'Balance',
              ]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#10B981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#kibancoTrendGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
