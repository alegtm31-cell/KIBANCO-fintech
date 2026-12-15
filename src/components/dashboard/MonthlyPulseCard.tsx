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
      {/* Monthly Income vs Expense */}
      <div className="kb-card rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#162235]">Resumen del Mes</h2>
          <span className="text-xs text-[#788BAB]">Equivalente USD</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#526480]">
              <ArrowDownLeft className="w-3.5 h-3.5 text-[#1F6E58]" />
              <span>Ingresos</span>
            </div>
            <p className="text-lg font-bold tabular-nums text-[#1F6E58] mt-1">
              {formatCurrency(totalIncomeUsd, 'USD')}
            </p>
            <div className="h-1.5 rounded-full bg-[#EDF2F8] mt-2 overflow-hidden">
              <div
                className="h-full bg-[#1F6E58] rounded-full"
                style={{ width: `${(totalIncomeUsd / maxBar) * 100}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#526480]">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#9E3B3B]" />
              <span>Egresos</span>
            </div>
            <p className="text-lg font-bold tabular-nums text-[#9E3B3B] mt-1">
              {formatCurrency(totalExpenseUsd, 'USD')}
            </p>
            <div className="h-1.5 rounded-full bg-[#EDF2F8] mt-2 overflow-hidden">
              <div
                className="h-full bg-[#9E3B3B] rounded-full"
                style={{ width: `${(totalExpenseUsd / maxBar) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Latest 5 Movements */}
      <div className="kb-card rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#162235]">
            Últimos Movimientos
          </h2>
          <button
            onClick={() => setActiveTab('movimientos')}
            className="text-xs font-semibold text-[#30476B] flex items-center gap-0.5 hover:underline underline-offset-4"
          >
            Ver todos <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentFive.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#526480]">
            <ReceiptText className="w-6 h-6 mx-auto mb-1.5 text-[#788BAB]" />
            Aún no hay movimientos registrados. Toca el botón + para empezar.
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
                      className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${
                        isTransfer
                          ? 'bg-[#E8EFFA] text-[#30476B]'
                          : isIncome
                            ? 'bg-[#E7F4F0] text-[#1F6E58]'
                            : 'bg-[#FBECEC] text-[#9E3B3B]'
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
