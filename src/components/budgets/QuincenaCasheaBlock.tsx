import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FastForward,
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
  const { casheaPurchases, accounts, rates, payCasheaInstallment } =
    useFinanceStore();

  const defaultPayAccount =
    accounts.find((a) => a.name.toUpperCase().includes('BNC')) ??
    accounts.find((a) => a.currency === 'VES') ??
    accounts[0];

  const [payAccountId, setPayAccountId] = useState(
    defaultPayAccount?.id ?? ''
  );
  const [showFutureAdvanceable, setShowFutureAdvanceable] = useState(false);

  const { quincenaItems, otherPendingItems } = useMemo(() => {
    const inQuincena: {
      purchaseId: string;
      merchant: string;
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
    <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#FBBF24]/15 text-[#FBBF24] flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Compromisos Cashea · Quincena
            </h2>
            <p className="text-[11px] text-[#9CA3AF]">
              Equivalente en Bs a tasa BCV ({formatRate(rates.bcvUsd)})
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-sm font-extrabold font-mono text-[#FBBF24]">
            {formatCurrency(pendingQuincenaUsd, 'USD')}
          </p>
          <p className="text-[10px] font-mono text-[#38BDF8]">
            ≈ {formatCurrency(pendingQuincenaVesBcv, 'VES')}
          </p>
        </div>
      </div>

      {/* Payment Account Selector */}
      {(quincenaItems.some((i) => i.status === 'pending') ||
        (showFutureAdvanceable && otherPendingItems.length > 0)) && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2">
          <span className="text-[11px] text-[#9CA3AF]">Pagar cuotas desde:</span>
          <select
            value={selectedPayAcc?.id ?? ''}
            onChange={(e) => setPayAccountId(e.target.value)}
            className="rounded-lg bg-[#111827] border border-[#1F2937] px-2 py-1 text-[11px] text-[#F9FAFB] focus:outline-none focus:border-[#FBBF24]"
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
        <div className="rounded-2xl bg-[#090D16]/70 border border-[#1F2937] p-3.5 text-center text-xs text-[#9CA3AF]">
          No tienes cuotas de Cashea con vencimiento en {quincenaKey}.
        </div>
      ) : (
        <ul className="space-y-2">
          {quincenaItems.map((item) => {
            const vesAtBcv = item.amountUsd * rates.bcvUsd;
            const isPaid = item.status === 'paid';

            return (
              <li
                key={`${item.purchaseId}-${item.number}`}
                className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#F9FAFB] truncate">
                    {item.merchant}{' '}
                    <span className="text-[#9CA3AF] font-normal">
                      · Cuota #{item.number}/{item.totalInstallments}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#9CA3AF]">
                    Vence {formatShortDate(item.dueDate)} ·{' '}
                    <span className="font-mono text-[#38BDF8]">
                      ≈ {formatCurrency(vesAtBcv, 'VES')} (BCV)
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold font-mono text-[#F9FAFB]">
                    {formatCurrency(item.amountUsd, 'USD')}
                  </span>

                  {isPaid ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#34D399]/15 text-[#34D399] text-[11px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Pagada
                    </span>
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
                      className="px-2.5 py-1.5 rounded-xl bg-[#FBBF24] text-[#090D16] text-[11px] font-extrabold hover:brightness-110 transition-all"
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
            className="w-full py-2 rounded-xl bg-[#090D16] border border-[#1F2937] text-[11px] font-semibold text-[#38BDF8] flex items-center justify-center gap-1.5 hover:border-[#38BDF8]/50"
          >
            <FastForward className="w-3.5 h-3.5" />
            {showFutureAdvanceable
              ? 'Ocultar cuotas de otras quincenas'
              : `Adelantar cuotas futuras (${otherPendingItems.length} pendientes)`}
          </button>

          {showFutureAdvanceable && (
            <ul className="space-y-2 mt-2.5">
              {otherPendingItems.map((item) => {
                const vesAtBcv = item.amountUsd * rates.bcvUsd;
                return (
                  <li
                    key={`adv-${item.purchaseId}-${item.number}`}
                    className="rounded-2xl bg-[#090D16]/75 border border-[#1F2937] p-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-[#38BDF8] shrink-0" />
                        <p className="text-xs font-semibold text-[#F9FAFB] truncate">
                          {item.merchant} (#{item.number}/{item.totalInstallments})
                        </p>
                      </div>
                      <p className="text-[11px] text-[#9CA3AF]">
                        {item.quincenaKey} ({formatShortDate(item.dueDate)}) ·{' '}
                        <span className="font-mono text-[#38BDF8]">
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
                      className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#38BDF8]/20 border border-[#38BDF8]/40 text-[#38BDF8] text-[11px] font-bold hover:bg-[#38BDF8]/30"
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
