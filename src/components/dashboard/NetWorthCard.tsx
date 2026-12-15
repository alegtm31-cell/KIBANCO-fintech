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
    <section className="kb-card rounded-2xl p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#526480]">
            Patrimonio consolidado
          </p>
          <p className="text-2xl font-bold tabular-nums text-[#162235] mt-0.5 tracking-tight">
            {formatCurrency(displayedTotal, rates.activeDisplayCurrency)}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            {/* Percentage Semantic Badge */}
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md border ${
                netDeltaUsd >= 0
                  ? 'bg-[#E7F4F0] text-[#1F6E58] border-[#C2E2D8]'
                  : 'bg-[#FBECEC] text-[#9E3B3B] border-[#ECCACA]'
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
              <span className="text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-md bg-[#F5F0E5] text-[#6B5830] border border-[#C0B296]">
                Bs -{formatCurrency(devaluationLossUsd, 'USD')} deval.
              </span>
            )}
          </div>
        </div>

        {/* Display Currency Pill Switcher */}
        <div className="flex bg-[#EDF2F8] border border-[#DCE4F0] rounded-xl p-0.5">
          {currencies.map((cur) => (
            <button
              key={cur}
              onClick={() => setActiveDisplayCurrency(cur)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                rates.activeDisplayCurrency === cur
                  ? 'bg-[#30476B] text-white'
                  : 'text-[#526480] hover:text-[#162235]'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {/* Institutional Navy/Periwinkle Trend Area */}
      <div className="h-20 w-full mt-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={trendData}
            margin={{ top: 4, right: 2, left: 2, bottom: 0 }}
          >
            <defs>
              <linearGradient id="kibancoTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#30476B" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#C7D5EB" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#DCE4F0',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#162235',
                boxShadow: '0 4px 12px rgba(48,71,107,0.1)',
              }}
              formatter={(value: number) => [
                formatCurrency(value, rates.activeDisplayCurrency),
                'Balance',
              ]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#30476B"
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
