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
import {
  TAB_BACK_LABELS,
  type Account,
  type CurrencyCode,
  type RateMode,
} from '../../types/finance';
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
    activeTab,
    closeSubView,
    openSubView,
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526480] hover:text-[#162235]"
        >
          <ArrowLeft className="w-4 h-4" />
          {TAB_BACK_LABELS[activeTab]}
        </button>
        <h1 className="text-sm font-bold text-[#162235]">
          Cuentas y Bancos
        </h1>
        <button
          onClick={() => setIsCreating((v) => !v)}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold flex items-center gap-1.5"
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
          className="rounded-2xl bg-[#FFFFFF] border border-[#C7D5EB] p-4 space-y-3"
        >
          <p className="text-xs font-bold text-[#162235]">
            Agregar Banco, Wallet o Efectivo
          </p>

          {/* Venezuelan & Digital Wallet Presets */}
          <div>
            <p className="text-[10px] text-[#526480] mb-1.5">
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
                      ? 'bg-[#E8EFFA] border-[#30476B] text-[#1F6E58]'
                      : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480] hover:text-[#162235]'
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
            className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
          />

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-[#526480] block mb-1">
                Moneda
              </label>
              <select
                value={newCurrency}
                onChange={(e) => setNewCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-2 text-xs text-[#162235]"
              >
                <option value="VES">Bs (VES)</option>
                <option value="USD">USD</option>
                <option value="USDT">USDT</option>
                <option value="EUR">EUR</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-[#526480] block mb-1">
                Tasa ref.
              </label>
              <select
                value={newRateType}
                onChange={(e) => setNewRateType(e.target.value as RateMode)}
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-2 text-xs text-[#162235]"
              >
                <option value="BCV">BCV</option>
                <option value="PARALLEL">USDT / Par.</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-[#526480] block mb-1">
                Saldo inicial
              </label>
              <input
                type="number"
                step="0.01"
                value={newBalanceStr}
                onChange={(e) => setNewBalanceStr(e.target.value)}
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-xs tabular-nums text-[#162235]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Guardar Cuenta
          </button>
        </form>
      )}

      {/* 1-Click Quick Reconciliation Banner (Primary Bank / VES Account) */}
      {primaryBankAccount && (
        <section className="rounded-2xl bg-[#FFFFFF] border border-[#C7D5EB] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#E8EFFA] border border-[#C7D5EB] flex items-center justify-center text-[#30476B]">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#162235]">
                  Reconciliación 1-Clic ({primaryBankAccount.name})
                </p>
                <p className="text-[11px] text-[#526480]">
                  Saldo en Kibanco:{' '}
                  <span className="tabular-nums text-[#30476B]">
                    {formatCurrency(
                      primaryBankAccount.balance,
                      primaryBankAccount.currency
                    )}
                  </span>
                  {' · '}Total global:{' '}
                  <strong className="tabular-nums text-[#1F6E58]">
                    {formatCurrency(totalUsd, 'USD')}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setReconcilingAccount(primaryBankAccount)}
            className="w-full mt-3 py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-[0.99] transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Actualizar saldo real {primaryBankAccount.name}
          </button>
        </section>
      )}

      {/* Devaluation Alert on VES Balances */}
      {vesLossUsd > 0.25 && (
        <div className="rounded-2xl bg-[#F5F0E5] border border-[#C0B296] px-3.5 py-3 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#6B5830] shrink-0" />
          <p className="text-xs text-[#162235]">
            Bolívares en mano · ya perdieron{' '}
            <strong className="tabular-nums text-[#6B5830]">
              {formatCurrency(vesLossUsd, 'USD')}
            </strong>{' '}
            frente a su costo histórico de entrada.
          </p>
        </div>
      )}

      {/* Bank Inbox (Modo Lectura — any VES bank) */}
      <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#30476B]" />
            <div>
              <h2 className="text-sm font-bold text-[#162235]">
                Bandeja Bancaria (Modo Lectura)
              </h2>
              <p className="text-[10px] text-[#526480]">
                Listener en <code className="text-[#30476B]">bank_inbox</code> ·
                BNC, BDV, Mercantil, Banesco
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openSubView('integraciones')}
              className="px-2.5 py-1.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-[10px] font-semibold text-[#30476B]"
            >
              Conectar Gmail / Binance
            </button>
            {isDemoMode && (
              <button
                onClick={simulateBncInboxNotification}
                className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] text-[10px] font-semibold text-[#30476B] flex items-center gap-1 hover:border-[#788BAB]"
              >
                <MailPlus className="w-3 h-3" />
                Simular
              </button>
            )}
          </div>
        </div>

        {pendingInbox.length > 0 && (
          <div className="flex items-center justify-between gap-2 text-[11px] bg-[#F4F7FB] border border-[#DCE4F0] rounded-xl px-3 py-2">
            <span className="text-[#526480]">Aplicar alertas a cuenta:</span>
            <select
              value={inboxTargetAccId}
              onChange={(e) => setInboxTargetAccId(e.target.value)}
              className="rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1 text-[11px] text-[#162235]"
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
          <div className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-4 text-center text-xs text-[#526480]">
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
                  className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isIncome
                            ? 'bg-[#E7F4F0] text-[#1F6E58]'
                            : 'bg-[#FBECEC] text-[#9E3B3B]'
                        }`}
                      >
                        {isIncome ? 'Ingreso' : 'Egreso'} {msg.bank ?? 'Banco'} ·
                        Ref {msg.reference}
                      </span>
                      <p className="text-[11px] text-[#526480] mt-1.5 leading-snug">
                        {msg.rawText}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-extrabold tabular-nums ${
                          isIncome ? 'text-[#1F6E58]' : 'text-[#9E3B3B]'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(msg.amount, 'VES')}
                      </p>
                      <p className="text-[10px] tabular-nums text-[#30476B]">
                        ≈ {formatCurrency(usdVal, 'USD')}
                      </p>
                      <p className="text-[10px] text-[#526480]">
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
                      className="flex-1 rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-1.5 text-[11px] text-[#162235]"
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
                      className="px-3 py-1.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-[11px] font-bold flex items-center gap-1 hover:brightness-110"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aprobar
                    </button>
                    <button
                      onClick={() => dismissBankInboxMessage(msg.id)}
                      aria-label="Descartar alerta bancaria"
                      className="p-1.5 rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] text-[#526480] hover:text-[#9E3B3B]"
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
        <h2 className="text-sm font-bold text-[#162235] px-0.5">
          Desglose por Divisa
        </h2>

        {groupedByCurrency.map((group) => (
          <div
            key={group.currency}
            className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#DCE4F0] pb-2.5">
              <div>
                <span className="text-xs font-extrabold tracking-wide text-[#162235]">
                  {group.currency}
                </span>
                <span className="text-[11px] text-[#526480] ml-2">
                  {group.items.length}{' '}
                  {group.items.length === 1 ? 'cuenta' : 'cuentas'}
                </span>
              </div>
              <div className="text-right">
                <p className="text-sm font-extrabold tabular-nums text-[#162235]">
                  {formatCurrency(group.totalNative, group.currency)}
                </p>
                {group.currency !== 'USD' && (
                  <p className="text-[10px] tabular-nums text-[#30476B]">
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
                          <span className="text-xs font-semibold text-[#162235] truncate">
                            {acc.name}
                          </span>
                          <span className="text-[10px] tabular-nums text-[#526480]">
                            ({sharePct.toFixed(0)}%)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-right">
                          <p className="text-xs font-bold tabular-nums text-[#162235]">
                            {formatCurrency(acc.balance, acc.currency)}
                          </p>
                          <p className="text-[10px] tabular-nums text-[#526480]">
                            ≈ {formatCurrency(usdVal, 'USD')}
                          </p>
                        </div>
                        <button
                          onClick={() => setReconcilingAccount(acc)}
                          title={`Ajustar saldo real de ${acc.name}`}
                          className="p-1.5 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] text-[#30476B] hover:border-[#788BAB]"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        {accounts.length > 1 && (
                          <button
                            onClick={() => deleteAccount(acc.id)}
                            title={`Eliminar ${acc.name}`}
                            className="p-1.5 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] text-[#526480] hover:text-[#9E3B3B]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-[#F4F7FB] overflow-hidden">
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
