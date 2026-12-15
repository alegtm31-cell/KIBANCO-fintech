import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Inbox,
  Landmark,
  MailPlus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { Account, CurrencyCode } from '../../types/finance';
import {
  convertToUsd,
  formatCurrency,
  getAccountUsdValue,
  getVesDevaluationLossUsd,
} from '../../utils/currency';
import { formatShortDate } from '../../utils/quincena';
import { BncReconcileModal } from '../../components/tools/BncReconcileModal';

const CURRENCY_ORDER: CurrencyCode[] = ['VES', 'USD', 'USDT', 'EUR'];

export const AccountsPage: React.FC = () => {
  const {
    accounts,
    rates,
    categories,
    bankInbox,
    closeSubView,
    processBankInboxMessage,
    dismissBankInboxMessage,
    simulateBncInboxNotification,
    isDemoMode,
  } = useFinanceStore();

  const [reconcilingAccount, setReconcilingAccount] = useState<Account | null>(
    null
  );
  const [selectedCats, setSelectedCats] = useState<Record<string, string>>({});

  const pendingInbox = bankInbox.filter((m) => !m.processed);
  const bncAccount =
    accounts.find((a) => a.name.toUpperCase().includes('BNC')) ??
    accounts.find((a) => a.currency === 'VES') ??
    accounts[0];

  const totalUsd = accounts.reduce(
    (sum, acc) => sum + getAccountUsdValue(acc, rates, false),
    0
  );
  const vesLossUsd = getVesDevaluationLossUsd(accounts, rates);

  const groupedByCurrency = CURRENCY_ORDER.map((currency) => {
    const items = accounts.filter((a) => a.currency === currency);
    const totalNative = items.reduce((sum, a) => sum + a.balance, 0);
    const totalGroupUsd = items.reduce(
      (sum, a) => sum + getAccountUsdValue(a, rates, false),
      0
    );
    return { currency, items, totalNative, totalGroupUsd };
  }).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={closeSubView}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] hover:text-[#F9FAFB]"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>
        <h1 className="text-sm font-bold text-[#F9FAFB]">
          Cuentas & Sync BNC
        </h1>
        <span className="text-xs font-mono font-bold text-[#34D399]">
          {formatCurrency(totalUsd, 'USD')}
        </span>
      </div>

      {/* 1-Click BNC Quick Reconciliation Banner */}
      {bncAccount && (
        <section className="rounded-3xl bg-gradient-to-br from-[#111827] to-[#0E1B2A] border border-[#38BDF8]/30 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8]">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#F9FAFB]">
                  Reconciliación 1-Clic ({bncAccount.name})
                </p>
                <p className="text-[11px] text-[#9CA3AF]">
                  Saldo en Kibanco:{' '}
                  <span className="font-mono text-[#38BDF8]">
                    {formatCurrency(bncAccount.balance, bncAccount.currency)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setReconcilingAccount(bncAccount)}
            className="w-full mt-3 py-2.5 rounded-xl bg-[#38BDF8] text-[#090D16] font-bold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-[0.99] transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Actualizar saldo real {bncAccount.name}
          </button>
        </section>
      )}

      {/* Devaluation Alert on VES Balances */}
      {vesLossUsd > 0.25 && (
        <div className="rounded-2xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 px-3.5 py-3 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#FBBF24] shrink-0" />
          <p className="text-xs text-[#F9FAFB]">
            Bolívares en mano · ya perdieron{' '}
            <strong className="font-mono text-[#FBBF24]">
              {formatCurrency(vesLossUsd, 'USD')}
            </strong>{' '}
            frente a su costo histórico de entrada.
          </p>
        </div>
      )}

      {/* Bank Inbox (Modo Lectura BNC — users/{uid}/bank_inbox) */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h2 className="text-sm font-bold text-[#F9FAFB]">
                Bandeja Bancaria BNC (Modo Lectura)
              </h2>
              <p className="text-[10px] text-[#9CA3AF]">
                Listener en <code className="text-[#38BDF8]">bank_inbox</code> · Google Apps Script
              </p>
            </div>
          </div>
          {isDemoMode && (
            <button
              onClick={simulateBncInboxNotification}
              className="px-2.5 py-1.5 rounded-xl bg-[#090D16] border border-[#1F2937] text-[10px] font-semibold text-[#38BDF8] flex items-center gap-1 hover:border-[#38BDF8]/50"
            >
              <MailPlus className="w-3 h-3" />
              Simular BNC
            </button>
          )}
        </div>

        {pendingInbox.length === 0 ? (
          <div className="rounded-2xl bg-[#090D16]/70 border border-[#1F2937] p-4 text-center text-xs text-[#9CA3AF]">
            Sin correos bancarios pendientes por conciliar.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pendingInbox.map((msg) => {
              const isIncome = msg.type === 'income';
              const catOptions = categories.filter(
                (c) => c.type === (isIncome ? 'income' : 'expense')
              );
              const chosenCat =
                selectedCats[msg.id] ??
                (isIncome ? 'cat-extra' : 'cat-alimentacion');
              const usdVal = convertToUsd(
                msg.amount,
                'VES',
                rates,
                bncAccount?.rateType ?? 'BCV'
              );

              return (
                <div
                  key={msg.id}
                  className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isIncome
                            ? 'bg-[#34D399]/15 text-[#34D399]'
                            : 'bg-[#F87171]/15 text-[#F87171]'
                        }`}
                      >
                        {isIncome ? 'Ingreso BNC' : 'Egreso BNC'} · Ref{' '}
                        {msg.reference}
                      </span>
                      <p className="text-[11px] text-[#9CA3AF] mt-1.5 leading-snug">
                        {msg.rawText}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-extrabold font-mono ${
                          isIncome ? 'text-[#34D399]' : 'text-[#F87171]'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(msg.amount, 'VES')}
                      </p>
                      <p className="text-[10px] font-mono text-[#38BDF8]">
                        ≈ {formatCurrency(usdVal, 'USD')}
                      </p>
                      <p className="text-[10px] text-[#9CA3AF]">
                        {formatShortDate(msg.date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={chosenCat}
                      onChange={(e) =>
                        setSelectedCats((prev) => ({
                          ...prev,
                          [msg.id]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-[11px] text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
                    >
                      {catOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() =>
                        bncAccount &&
                        processBankInboxMessage(msg.id, bncAccount.id, chosenCat)
                      }
                      className="px-3 py-1.5 rounded-xl bg-[#10B981] text-[#090D16] text-[11px] font-bold flex items-center gap-1 hover:brightness-110"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aprobar
                    </button>
                    <button
                      onClick={() => dismissBankInboxMessage(msg.id)}
                      aria-label="Descartar alerta bancaria"
                      className="p-1.5 rounded-xl bg-[#111827] border border-[#1F2937] text-[#9CA3AF] hover:text-[#F87171]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Percentage Breakdown by Account inside each Currency */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#F9FAFB] px-0.5">
          Desglose por Divisa
        </h2>

        {groupedByCurrency.map((group) => (
          <div
            key={group.currency}
            className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#1F2937] pb-2.5">
              <div>
                <span className="text-xs font-extrabold tracking-wide text-[#F9FAFB]">
                  {group.currency}
                </span>
                <span className="text-[11px] text-[#9CA3AF] ml-2">
                  {group.items.length}{' '}
                  {group.items.length === 1 ? 'cuenta' : 'cuentas'}
                </span>
              </div>
              <div className="text-right">
                <p className="text-sm font-extrabold font-mono text-[#F9FAFB]">
                  {formatCurrency(group.totalNative, group.currency)}
                </p>
                {group.currency !== 'USD' && (
                  <p className="text-[10px] font-mono text-[#38BDF8]">
                    ≈ {formatCurrency(group.totalGroupUsd, 'USD')}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {group.items.map((acc) => {
                const sharePct =
                  group.totalNative > 0
                    ? (acc.balance / group.totalNative) * 100
                    : 0;
                const usdVal = getAccountUsdValue(acc, rates, false);

                return (
                  <div key={acc.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: acc.color }}
                          />
                          <span className="text-xs font-semibold text-[#F9FAFB] truncate">
                            {acc.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#9CA3AF]">
                            ({sharePct.toFixed(0)}%)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <p className="text-xs font-bold font-mono text-[#F9FAFB]">
                            {formatCurrency(acc.balance, acc.currency)}
                          </p>
                          <p className="text-[10px] font-mono text-[#9CA3AF]">
                            ≈ {formatCurrency(usdVal, 'USD')}
                          </p>
                        </div>
                        <button
                          onClick={() => setReconcilingAccount(acc)}
                          title={`Ajustar saldo real de ${acc.name}`}
                          className="p-1.5 rounded-lg bg-[#090D16] border border-[#1F2937] text-[#38BDF8] hover:border-[#38BDF8]/60"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-[#090D16] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, sharePct)}%`,
                          backgroundColor: acc.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <BncReconcileModal
        account={reconcilingAccount}
        onClose={() => setReconcilingAccount(null)}
      />
    </div>
  );
};
