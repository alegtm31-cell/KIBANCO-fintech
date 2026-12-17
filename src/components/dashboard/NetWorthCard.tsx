import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { DisplayCurrency } from '../../types/finance';
import {
  convertUsdToDisplay,
  formatCurrency,
  getAccountUsdValue,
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

  const currencies: DisplayCurrency[] = ['USD', 'USDT', 'EUR'];

  return (
    <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#526480]">Patrimonio total</p>
          <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
            <p className="text-2xl font-bold tabular-nums text-[#162235] tracking-tight">
              {formatCurrency(displayedTotal, rates.activeDisplayCurrency)}
            </p>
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
          </div>
        </div>

        {/* Display Currency Pill Switcher */}
        <div className="flex bg-[#EDF2F8] rounded-xl p-0.5 shrink-0">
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
    </section>
  );
};
