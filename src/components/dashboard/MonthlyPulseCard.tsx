import React from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  Plus,
  ReceiptText,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency } from '../../utils/currency';
import { formatShortDate, getMonthKey } from '../../utils/quincena';

export const MonthlyPulseCard: React.FC = () => {
  const {
    transactions,
    accounts,
    categories,
    setActiveTab,
    setQuickAddOpen,
  } = useFinanceStore();

  const currentMonthKey = getMonthKey();
  const monthTxs = transactions.filter(
    (t) => t.date.slice(0, 7) === currentMonthKey
  );

  const totalIncomeUsd = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amountUsdEquivalent, 0);
  const totalExpenseUsd = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amountUsdEquivalent, 0);

  const recentFive = transactions.slice(0, 5);

  return (
    <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] overflow-hidden">
      {/* Compact Monthly Flow Header */}
      <div className="grid grid-cols-2 divide-x divide-[#EDF2F8] border-b border-[#EDF2F8]">
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#526480]">
            <ArrowDownLeft className="w-3.5 h-3.5 text-[#1F6E58]" />
            Ingresos mes
          </span>
          <span className="text-sm font-bold tabular-nums text-[#1F6E58]">
            {formatCurrency(totalIncomeUsd, 'USD')}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#526480]">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9E3B3B]" />
            Egresos mes
          </span>
          <span className="text-sm font-bold tabular-nums text-[#9E3B3B]">
            {formatCurrency(totalExpenseUsd, 'USD')}
          </span>
        </div>
      </div>

      {/* Latest 5 Movements */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#162235]">
            Últimos movimientos
          </h2>
          <button
            onClick={() => setActiveTab('movimientos')}
            className="text-xs font-semibold text-[#30476B] flex items-center gap-0.5 hover:underline underline-offset-4"
          >
            Ver todos <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentFive.length === 0 ? (
          <div className="py-5 text-center space-y-2.5">
            <ReceiptText className="w-6 h-6 mx-auto text-[#788BAB]" />
            <p className="text-xs text-[#526480]">
              Aún no hay movimientos registrados.
            </p>
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Registrar movimiento
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#EDF2F8]">
            {recentFive.map((tx) => {
              const account = accounts.find((a) => a.id === tx.accountId);
              const category = categories.find((c) => c.id === tx.categoryId);
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';

              return (
                <li
                  key={tx.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                        isTransfer
                          ? 'bg-[#E8EFFA] text-[#30476B]'
                          : isIncome
                            ? 'bg-[#E7F4F0] text-[#1F6E58]'
                            : 'bg-[#FBECEC] text-[#9E3B3B]'
                      }`}
                    >
                      {isTransfer ? (
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      ) : isIncome ? (
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#162235] truncate">
                        {tx.note || category?.name || 'Movimiento'}
                      </p>
                      <p className="text-[11px] text-[#526480] truncate">
                        {account?.name ?? 'Cuenta'} · {formatShortDate(tx.date)}
                        {tx.paymentMethod && ` · ${tx.paymentMethod}`}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        isTransfer
                          ? 'text-[#30476B]'
                          : isIncome
                            ? 'text-[#1F6E58]'
                            : 'text-[#9E3B3B]'
                      }`}
                    >
                      {isTransfer ? '⇄ ' : isIncome ? '+' : '-'}
                      {formatCurrency(tx.amountOriginal, tx.currencyOriginal)}
                    </p>
                    {tx.currencyOriginal !== 'USD' && (
                      <p className="text-[11px] tabular-nums text-[#788BAB]">
                        ≈ {formatCurrency(tx.amountUsdEquivalent, 'USD')}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
