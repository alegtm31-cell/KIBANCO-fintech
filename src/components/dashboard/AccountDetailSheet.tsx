import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Plus,
  ReceiptText,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency, getAccountUsdValue } from '../../utils/currency';
import { formatShortDate } from '../../utils/quincena';
import { BncReconcileModal } from '../tools/BncReconcileModal';

export const AccountDetailSheet: React.FC = () => {
  const {
    accountSheetId,
    setAccountSheetId,
    openQuickAddForAccount,
    accounts,
    transactions,
    categories,
    rates,
    deleteTransaction,
  } = useFinanceStore();

  const [reconcileOpen, setReconcileOpen] = useState(false);

  const account = accounts.find((a) => a.id === accountSheetId) ?? null;

  const accountTxs = useMemo(() => {
    if (!account) return [];
    return transactions.filter(
      (tx) => tx.accountId === account.id || tx.toAccountId === account.id
    );
  }, [account, transactions]);

  const { totalInUsd, totalOutUsd } = useMemo(() => {
    if (!account) return { totalInUsd: 0, totalOutUsd: 0 };
    let inUsd = 0;
    let outUsd = 0;
    for (const tx of accountTxs) {
      if (tx.type === 'income') {
        inUsd += tx.amountUsdEquivalent;
      } else if (tx.type === 'expense') {
        outUsd += tx.amountUsdEquivalent;
      } else if (tx.type === 'transfer') {
        if (tx.toAccountId === account.id) inUsd += tx.amountUsdEquivalent;
        else if (tx.accountId === account.id) outUsd += tx.amountUsdEquivalent;
      }
    }
    return { totalInUsd: inUsd, totalOutUsd: outUsd };
  }, [account, accountTxs]);

  if (!account) return null;

  const usdEq = getAccountUsdValue(account, rates, false);

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-[#162235]/50 flex items-end sm:items-center justify-center sm:p-4"
        onClick={() => setAccountSheetId(null)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Movimientos de ${account.name}`}
          className="w-full max-w-xl max-h-[88dvh] bg-[#FFFFFF] border-t sm:border border-[#DCE4F0] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-4 pt-4 pb-3 border-b border-[#EDF2F8] flex items-start justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#162235] truncate">
                  {account.name}
                </h2>
                <span className="px-1.5 py-0.5 rounded bg-[#EDF2F8] text-[#526480] text-[10px] font-semibold shrink-0">
                  {account.currency === 'VES'
                    ? `VES · ${account.rateType}`
                    : account.currency}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <p className="text-2xl font-bold tabular-nums text-[#162235] tracking-tight">
                  {formatCurrency(account.balance, account.currency)}
                </p>
                {account.currency !== 'USD' && (
                  <span className="text-xs tabular-nums text-[#526480]">
                    ≈ {formatCurrency(usdEq, 'USD')}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAccountSheetId(null)}
              aria-label="Cerrar detalle de cuenta"
              className="w-8 h-8 rounded-lg bg-[#EDF2F8] flex items-center justify-center text-[#526480] hover:text-[#162235] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Direct Actions + Flow Totals */}
          <div className="px-4 py-3 border-b border-[#EDF2F8] space-y-3 shrink-0">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openQuickAddForAccount(account.id)}
                className="py-2.5 px-3 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar movimiento
              </button>
              <button
                type="button"
                onClick={() => setReconcileOpen(true)}
                className="py-2.5 px-3 rounded-xl bg-[#E8EFFA] text-[#30476B] hover:bg-[#DCE7F7] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Actualizar saldo
              </button>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[#EDF2F8] rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] py-2">
              <div className="px-3 flex items-center justify-between text-xs">
                <span className="text-[#526480]">Entradas</span>
                <span className="font-bold tabular-nums text-[#1F6E58]">
                  +{formatCurrency(totalInUsd, 'USD')}
                </span>
              </div>
              <div className="px-3 flex items-center justify-between text-xs">
                <span className="text-[#526480]">Salidas</span>
                <span className="font-bold tabular-nums text-[#9E3B3B]">
                  -{formatCurrency(totalOutUsd, 'USD')}
                </span>
              </div>
            </div>
          </div>

          {/* Movements List */}
          <div className="flex-1 overflow-y-auto px-4 py-3 pb-safe">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-[#162235]">
                Movimientos en {account.name}
              </p>
              <span className="text-[11px] text-[#526480] tabular-nums">
                {accountTxs.length}{' '}
                {accountTxs.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>

            {accountTxs.length === 0 ? (
              <div className="py-8 text-center space-y-2.5">
                <ReceiptText className="w-6 h-6 mx-auto text-[#788BAB]" />
                <p className="text-xs text-[#526480]">
                  Aún no hay movimientos registrados en {account.name}.
                </p>
                <button
                  type="button"
                  onClick={() => openQuickAddForAccount(account.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Registrar primero
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#EDF2F8]">
                {accountTxs.map((tx) => {
                  const category = categories.find(
                    (c) => c.id === tx.categoryId
                  );
                  const isTransfer = tx.type === 'transfer';
                  const isIncomingTransfer =
                    isTransfer && tx.toAccountId === account.id;
                  const isIncome = tx.type === 'income' || isIncomingTransfer;

                  return (
                    <li
                      key={tx.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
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
                            {formatShortDate(tx.date)}
                            {category ? ` · ${category.name}` : ''}
                            {tx.paymentMethod ? ` · ${tx.paymentMethod}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-right">
                          <p
                            className={`text-xs font-bold tabular-nums ${
                              isTransfer
                                ? 'text-[#30476B]'
                                : isIncome
                                  ? 'text-[#1F6E58]'
                                  : 'text-[#9E3B3B]'
                            }`}
                          >
                            {isTransfer ? (isIncomingTransfer ? '+' : '-') : isIncome ? '+' : '-'}
                            {formatCurrency(
                              tx.amountOriginal,
                              tx.currencyOriginal
                            )}
                          </p>
                          {tx.currencyOriginal !== 'USD' && (
                            <p className="text-[10px] tabular-nums text-[#788BAB]">
                              ≈ {formatCurrency(tx.amountUsdEquivalent, 'USD')}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteTransaction(tx.id)}
                          aria-label="Eliminar movimiento"
                          title="Eliminar movimiento"
                          className="p-1.5 rounded-lg text-[#788BAB] hover:text-[#9E3B3B] hover:bg-[#FBECEC] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {reconcileOpen && (
        <BncReconcileModal
          account={account}
          onClose={() => setReconcileOpen(false)}
        />
      )}
    </>
  );
};
