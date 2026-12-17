import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FastForward,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency, formatRate } from '../../utils/currency';
import { formatShortDate } from '../../utils/quincena';

interface QuincenaCasheaBlockProps {
  quincenaKey: string;
}

export const QuincenaCasheaBlock: React.FC<QuincenaCasheaBlockProps> = ({
  quincenaKey,
}) => {
  const {
    casheaPurchases,
    accounts,
    rates,
    payCasheaInstallment,
    revertCasheaInstallmentPayment,
    openSubView,
  } = useFinanceStore();

  const defaultPayAccount =
    accounts.find((a) => a.name.toUpperCase().includes('BNC')) ??
    accounts.find((a) => a.currency === 'VES') ??
    accounts[0];

  const [payAccountId, setPayAccountId] = useState(
    defaultPayAccount?.id ?? ''
  );
  const [showFutureAdvanceable, setShowFutureAdvanceable] = useState(true);

  const { quincenaItems, otherPendingItems } = useMemo(() => {
    const inQuincena: {
      purchaseId: string;
      merchant: string;
      lineType: 'principal' | 'cotidiana';
      totalInstallments: number;
      number: number;
      dueDate: string;
      amountUsd: number;
      status: 'pending' | 'paid';
      quincenaKey: string;
    }[] = [];

    const otherPending: typeof inQuincena = [];

    for (const p of casheaPurchases) {
      for (const inst of p.installments) {
        const entry = {
          purchaseId: p.id,
          merchant: p.merchant,
          lineType: p.lineType ?? 'principal',
          totalInstallments: p.installmentsCount,
          number: inst.number,
          dueDate: inst.dueDate,
          amountUsd: inst.amountUsd,
          status: inst.status,
          quincenaKey: inst.quincenaKey,
        };
        if (inst.quincenaKey === quincenaKey) {
          inQuincena.push(entry);
        } else if (inst.status === 'pending') {
          otherPending.push(entry);
        }
      }
    }

    inQuincena.sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    );
    otherPending.sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    );

    return { quincenaItems: inQuincena, otherPendingItems: otherPending };
  }, [casheaPurchases, quincenaKey]);

  const pendingQuincenaUsd = quincenaItems
    .filter((i) => i.status === 'pending')
    .reduce((sum, i) => sum + i.amountUsd, 0);
  const pendingQuincenaVesBcv = pendingQuincenaUsd * rates.bcvUsd;

  const selectedPayAcc =
    accounts.find((a) => a.id === payAccountId) ?? defaultPayAccount;

  return (
    <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#F5F0E5] text-[#6B5830] flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#162235]">
              Compromisos Cashea · Quincena
            </h2>
            <p className="text-[11px] text-[#526480]">
              Equivalente en Bs a tasa BCV ({formatRate(rates.bcvUsd)})
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-sm font-extrabold tabular-nums text-[#6B5830]">
            {formatCurrency(pendingQuincenaUsd, 'USD')}
          </p>
          <p className="text-[10px] tabular-nums text-[#30476B]">
            ≈ {formatCurrency(pendingQuincenaVesBcv, 'VES')}
          </p>
        </div>
      </div>

      {/* Payment Account Selector */}
      {(quincenaItems.some((i) => i.status === 'pending') ||
        (showFutureAdvanceable && otherPendingItems.length > 0)) && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2">
          <span className="text-[11px] text-[#526480]">Pagar cuotas desde:</span>
          <select
            value={selectedPayAcc?.id ?? ''}
            onChange={(e) => setPayAccountId(e.target.value)}
            className="rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1 text-[11px] text-[#162235] focus:outline-none focus:border-[#6B5830]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({formatCurrency(acc.balance, acc.currency, true)})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Installments in active Quincena */}
      {quincenaItems.length === 0 ? (
        <div className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-4 text-center space-y-2.5">
          <p className="text-xs text-[#526480]">
            No tienes cuotas de Cashea con vencimiento en {quincenaKey}.
          </p>
          {casheaPurchases.length === 0 && (
            <button
              type="button"
              onClick={() => openSubView('cashea')}
              className="px-3.5 py-2 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Registrar compra Cashea
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {quincenaItems.map((item) => {
            const vesAtBcv = item.amountUsd * rates.bcvUsd;
            const isPaid = item.status === 'paid';

            return (
              <li
                key={`${item.purchaseId}-${item.number}`}
                className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#162235] truncate">
                    {item.merchant}{' '}
                    <span className="text-[#526480] font-normal">
                      · Cuota #{item.number}/{item.totalInstallments}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#526480]">
                    Vence {formatShortDate(item.dueDate)} ·{' '}
                    <span className="tabular-nums text-[#30476B]">
                      ≈ {formatCurrency(vesAtBcv, 'VES')} (BCV)
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold tabular-nums text-[#162235]">
                    {formatCurrency(item.amountUsd, 'USD')}
                  </span>

                  {isPaid ? (
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#E7F4F0] text-[#1F6E58] text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Pagada
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          revertCasheaInstallmentPayment({
                            purchaseId: item.purchaseId,
                            installmentNumber: item.number,
                          })
                        }
                        className="px-2 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] text-[10px] font-semibold text-[#526480] hover:text-[#9E3B3B]"
                      >
                        Revertir
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        selectedPayAcc &&
                        payCasheaInstallment({
                          purchaseId: item.purchaseId,
                          installmentNumber: item.number,
                          accountId: selectedPayAcc.id,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-[11px] font-extrabold hover:brightness-110 transition-all"
                    >
                      Pagar hoy
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Future Advanceable Installments Toggle */}
      {otherPendingItems.length > 0 && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowFutureAdvanceable((v) => !v)}
            className="w-full py-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] text-[11px] font-semibold text-[#30476B] flex items-center justify-center gap-1.5 hover:border-[#788BAB]"
          >
            <FastForward className="w-3.5 h-3.5" />
            {showFutureAdvanceable
              ? `Ocultar cuotas futuras (${otherPendingItems.length})`
              : `Ver todas las cuotas futuras (${otherPendingItems.length} pendientes)`}
          </button>

          {showFutureAdvanceable && (
            <ul className="space-y-2 mt-2.5">
              {otherPendingItems.map((item) => {
                const vesAtBcv = item.amountUsd * rates.bcvUsd;
                return (
                  <li
                    key={`adv-${item.purchaseId}-${item.number}`}
                    className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-[#30476B] shrink-0" />
                        <p className="text-xs font-semibold text-[#162235] truncate">
                          {item.merchant} (#{item.number}/{item.totalInstallments})
                        </p>
                      </div>
                      <p className="text-[11px] text-[#526480]">
                        {item.quincenaKey} ({formatShortDate(item.dueDate)}) ·{' '}
                        <span className="tabular-nums text-[#30476B]">
                          {formatCurrency(vesAtBcv, 'VES')}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        selectedPayAcc &&
                        payCasheaInstallment({
                          purchaseId: item.purchaseId,
                          installmentNumber: item.number,
                          accountId: selectedPayAcc.id,
                        })
                      }
                      className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-[#30476B] text-[11px] font-bold hover:bg-[#C7D5EB]/60"
                    >
                      Adelantar ({formatCurrency(item.amountUsd, 'USD')})
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
