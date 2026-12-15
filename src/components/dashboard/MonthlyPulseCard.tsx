import React from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  ReceiptText,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency } from '../../utils/currency';
import { formatShortDate, getMonthKey } from '../../utils/quincena';

export const MonthlyPulseCard: React.FC = () => {
  const { transactions, accounts, categories, setActiveTab } = useFinanceStore();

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

  const maxBar = Math.max(1, totalIncomeUsd, totalExpenseUsd);
  const recentFive = transactions.slice(0, 5);

  return (
    <section className="space-y-4">
      {/* Monthly Income vs Expense Comparison */}
      <div className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#F9FAFB]">Resumen del Mes</h2>
          <span className="text-[11px] text-[#9CA3AF]">Equivalente USD</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
              <ArrowDownLeft className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Ingresos</span>
            </div>
            <p className="text-base font-extrabold font-mono text-[#34D399] mt-1">
              {formatCurrency(totalIncomeUsd, 'USD')}
            </p>
            <div className="h-1.5 rounded-full bg-[#1F2937] mt-2 overflow-hidden">
              <div
                className="h-full bg-[#34D399] rounded-full"
                style={{ width: `${(totalIncomeUsd / maxBar) * 100}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#F87171]" />
              <span>Egresos</span>
            </div>
            <p className="text-base font-extrabold font-mono text-[#F87171] mt-1">
              {formatCurrency(totalExpenseUsd, 'USD')}
            </p>
            <div className="h-1.5 rounded-full bg-[#1F2937] mt-2 overflow-hidden">
              <div
                className="h-full bg-[#F87171] rounded-full"
                style={{ width: `${(totalExpenseUsd / maxBar) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Latest 5 Movements */}
      <div className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#F9FAFB]">
            Últimos Movimientos
          </h2>
          <button
            onClick={() => setActiveTab('movimientos')}
            className="text-xs font-semibold text-[#38BDF8] flex items-center gap-0.5 hover:underline"
          >
            Ver todos <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentFive.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#9CA3AF]">
            <ReceiptText className="w-6 h-6 mx-auto mb-1.5 opacity-50" />
            Aún no hay movimientos registrados. Toca el botón + para empezar.
          </div>
        ) : (
          <ul className="divide-y divide-[#1F2937]/70">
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
                      className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border border-[#1F2937] ${
                        isTransfer
                          ? 'bg-[#38BDF8]/10 text-[#38BDF8]'
                          : isIncome
                            ? 'bg-[#34D399]/10 text-[#34D399]'
                            : 'bg-[#F87171]/10 text-[#F87171]'
                      }`}
                    >
                      {isTransfer ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F9FAFB] truncate">
                        {tx.note || category?.name || 'Movimiento'}
                      </p>
                      <p className="text-[11px] text-[#9CA3AF] truncate">
                        {account?.name ?? 'Cuenta'} · {formatShortDate(tx.date)}
                        {tx.source === 'bank_sync' && (
                          <span className="ml-1.5 text-[10px] text-[#38BDF8]">
                            BNC
                          </span>
                        )}
                        {tx.source === 'sms_parser' && (
                          <span className="ml-1.5 text-[10px] text-[#38BDF8]">
                            SMS
                          </span>
                        )}
                        {tx.source === 'cashea' && (
                          <span className="ml-1.5 text-[10px] text-[#FBBF24]">
                            Cashea
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold font-mono ${
                        isTransfer
                          ? 'text-[#38BDF8]'
                          : isIncome
                            ? 'text-[#34D399]'
                            : 'text-[#F87171]'
                      }`}
                    >
                      {isTransfer ? '⇄ ' : isIncome ? '+' : '-'}
                      {formatCurrency(tx.amountOriginal, tx.currencyOriginal)}
                    </p>
                    {tx.currencyOriginal !== 'USD' && (
                      <p className="text-[10px] font-mono text-[#9CA3AF]">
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
