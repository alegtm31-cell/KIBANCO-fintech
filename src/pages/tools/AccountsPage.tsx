import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Inbox,
  Landmark,
  MailPlus,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { Account, CurrencyCode, RateMode } from '../../types/finance';
import {
  convertToUsd,
  formatCurrency,
  getAccountUsdValue,
  getVesDevaluationLossUsd,
} from '../../utils/currency';
import { formatShortDate } from '../../utils/quincena';
import { BANK_ACCOUNT_PRESETS } from '../../services/seedData';
import { BncReconcileModal } from '../../components/tools/BncReconcileModal';
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

const CURRENCY_ORDER: CurrencyCode[] = ['VES', 'USD', 'USDT', 'EUR'];

export const AccountsPage: React.FC = () => {
  const {
    accounts,
    rates,
    categories,
    bankInbox,
    closeSubView,
    addAccount,
    deleteAccount,
    processBankInboxMessage,
    dismissBankInboxMessage,
    simulateBncInboxNotification,
    isDemoMode,
  } = useFinanceStore();

  const [reconcilingAccount, setReconcilingAccount] = useState<Account | null>(
    null
  );
  const [selectedCats, setSelectedCats] = useState<Record<string, string>>({});

  // Add new bank / wallet form
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCurrency, setNewCurrency] = useState<CurrencyCode>('VES');
  const [newRateType, setNewRateType] = useState<RateMode>('BCV');
  const [newBalanceStr, setNewBalanceStr] = useState('0');
  const [newColor, setNewColor] = useState('#38BDF8');

  const pendingInbox = bankInbox.filter((m) => !m.processed);
  const vesAccounts = accounts.filter((a) => a.currency === 'VES');
  const primaryBankAccount =
    vesAccounts.find((a) => a.isPrimary) ?? vesAccounts[0] ?? accounts[0];

  const [inboxTargetAccId, setInboxTargetAccId] = useState(
    primaryBankAccount?.id ?? ''
  );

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

  const handleSelectPreset = (preset: (typeof BANK_ACCOUNT_PRESETS)[number]) => {
    setNewName(preset.name);
    setNewCurrency(preset.currency);
    setNewRateType(preset.rateType);
    setNewColor(preset.color);
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const balance = Number.parseFloat(newBalanceStr) || 0;
    addAccount({
      name: newName.trim(),
      currency: newCurrency,
      balance: Math.max(0, balance),
      isPrimary: false,
      rateType: newRateType,
      icon:
        newCurrency === 'VES'
          ? 'Landmark'
          : newCurrency === 'USDT'
            ? 'Coins'
            : 'DollarSign',
      color: newColor,
    });
    setNewName('');
    setNewBalanceStr('0');
    setIsCreating(false);
  };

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
          Cuentas y Bancos
        </h1>
        <button
          onClick={() => setIsCreating((v) => !v)}
          className="px-2.5 py-1.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 text-xs font-bold text-[#34D399] flex items-center gap-1"
        >
          {isCreating ? (
            <>
              <X className="w-3.5 h-3.5" /> Cerrar
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" /> Agregar
            </>
          )}
        </button>
      </div>

      <SectionGuideBanner
        sectionId="cuentas"
        title="Tus bancos, wallets y saldos reales"
        description="Aquí puedes agregar cualquier banco de Venezuela (BDV, Mercantil, Banesco, BNC, Provincial...) o billetera (Binance, Zelle, Zinli, Efectivo) y cuadrar su saldo exacto en 1 clic."
        steps={[
          'Toca "+ Agregar" arriba para elegir un banco o crear una cuenta personalizada.',
          'Toca el ícono ↻ junto a cualquier cuenta para escribir tu saldo real actual y generar el ajuste automático.',
          'Si usas correos bancarios automáticos, apruébalos en la Bandeja Bancaria eligiendo tu cuenta destino.',
        ]}
      />

      {/* Add Custom Bank / Wallet Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateAccount}
          className="rounded-3xl bg-[#111827] border border-[#10B981]/40 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-[#F9FAFB]">
            Agregar Banco, Wallet o Efectivo
          </p>

          {/* Venezuelan & Digital Wallet Presets */}
          <div>
            <p className="text-[10px] text-[#9CA3AF] mb-1.5">
              Selección rápida de bancos / wallets:
            </p>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {BANK_ACCOUNT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`shrink-0 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
                    newName === preset.name
                      ? 'bg-[#10B981]/20 border-[#10B981] text-[#34D399]'
                      : 'bg-[#090D16] border-[#1F2937] text-[#9CA3AF] hover:text-[#F9FAFB]'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nombre del banco o cuenta (ej. Banco de Venezuela, Zelle...)"
            className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB]"
          />

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-[#9CA3AF] block mb-1">
                Moneda
              </label>
              <select
                value={newCurrency}
                onChange={(e) => setNewCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2 py-2 text-xs text-[#F9FAFB]"
              >
                <option value="VES">Bs (VES)</option>
                <option value="USD">USD</option>
                <option value="USDT">USDT</option>
                <option value="EUR">EUR</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-[#9CA3AF] block mb-1">
                Tasa ref.
              </label>
              <select
                value={newRateType}
                onChange={(e) => setNewRateType(e.target.value as RateMode)}
                className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2 py-2 text-xs text-[#F9FAFB]"
              >
                <option value="BCV">BCV</option>
                <option value="PARALLEL">USDT / Par.</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-[#9CA3AF] block mb-1">
                Saldo inicial
              </label>
              <input
                type="number"
                step="0.01"
                value={newBalanceStr}
                onChange={(e) => setNewBalanceStr(e.target.value)}
                className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs font-mono text-[#F9FAFB]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#090D16] text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Guardar Cuenta
          </button>
        </form>
      )}

      {/* 1-Click Quick Reconciliation Banner (Primary Bank / VES Account) */}
      {primaryBankAccount && (
        <section className="rounded-3xl bg-gradient-to-br from-[#111827] to-[#0E1B2A] border border-[#38BDF8]/30 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8]">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#F9FAFB]">
                  Reconciliación 1-Clic ({primaryBankAccount.name})
                </p>
                <p className="text-[11px] text-[#9CA3AF]">
                  Saldo en Kibanco:{' '}
                  <span className="font-mono text-[#38BDF8]">
                    {formatCurrency(
                      primaryBankAccount.balance,
                      primaryBankAccount.currency
                    )}
                  </span>
                  {' · '}Total global:{' '}
                  <strong className="font-mono text-[#34D399]">
                    {formatCurrency(totalUsd, 'USD')}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setReconcilingAccount(primaryBankAccount)}
            className="w-full mt-3 py-2.5 rounded-xl bg-[#38BDF8] text-[#090D16] font-bold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-[0.99] transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Actualizar saldo real {primaryBankAccount.name}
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

      {/* Bank Inbox (Modo Lectura — any VES bank) */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h2 className="text-sm font-bold text-[#F9FAFB]">
                Bandeja Bancaria (Modo Lectura)
              </h2>
              <p className="text-[10px] text-[#9CA3AF]">
                Listener en <code className="text-[#38BDF8]">bank_inbox</code> ·
                BNC, BDV, Mercantil, Banesco
              </p>
            </div>
          </div>
          {isDemoMode && (
            <button
              onClick={simulateBncInboxNotification}
              className="px-2.5 py-1.5 rounded-xl bg-[#090D16] border border-[#1F2937] text-[10px] font-semibold text-[#38BDF8] flex items-center gap-1 hover:border-[#38BDF8]/50"
            >
              <MailPlus className="w-3 h-3" />
              Simular alerta
            </button>
          )}
        </div>

        {pendingInbox.length > 0 && (
          <div className="flex items-center justify-between gap-2 text-[11px] bg-[#090D16] border border-[#1F2937] rounded-xl px-3 py-2">
            <span className="text-[#9CA3AF]">Aplicar alertas a cuenta:</span>
            <select
              value={inboxTargetAccId}
              onChange={(e) => setInboxTargetAccId(e.target.value)}
              className="rounded-lg bg-[#111827] border border-[#1F2937] px-2 py-1 text-[11px] text-[#F9FAFB]"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.currency})
                </option>
              ))}
            </select>
          </div>
        )}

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
              const targetAcc =
                accounts.find((a) => a.id === inboxTargetAccId) ??
                primaryBankAccount;
              const usdVal = convertToUsd(
                msg.amount,
                'VES',
                rates,
                targetAcc?.rateType ?? 'BCV'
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
                        {isIncome ? 'Ingreso' : 'Egreso'} {msg.bank ?? 'Banco'} ·
                        Ref {msg.reference}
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
                      className="flex-1 rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-[11px] text-[#F9FAFB]"
                    >
                      {catOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() =>
                        targetAcc &&
                        processBankInboxMessage(msg.id, targetAcc.id, chosenCat)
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

                      <div className="flex items-center gap-1.5 shrink-0">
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
                        {accounts.length > 1 && (
                          <button
                            onClick={() => deleteAccount(acc.id)}
                            title={`Eliminar ${acc.name}`}
                            className="p-1.5 rounded-lg bg-[#090D16] border border-[#1F2937] text-[#9CA3AF] hover:text-[#F87171]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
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
