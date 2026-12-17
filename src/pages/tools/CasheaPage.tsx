import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import {
  TAB_BACK_LABELS,
  type CasheaInstallmentCount,
  type CasheaLevel,
  type CasheaLineType,
} from '../../types/finance';
import {
  CASHEA_DOWN_PAYMENT_PRESETS,
  CASHEA_LEVELS,
  calculateCasheaSummary,
  getCasheaLevelInfo,
  resolveCasheaLevel,
  simulateCasheaPurchase,
} from '../../utils/casheaCalculator';
import { formatCurrency, formatRate } from '../../utils/currency';
import { formatShortDate, getQuincenaKey } from '../../utils/quincena';

type CasheaTab = 'cuotas' | 'simular';

export const CasheaPage: React.FC = () => {
  const {
    casheaProfile,
    casheaPurchases,
    accounts,
    rates,
    activeTab,
    closeSubView,
    updateCasheaProfile,
    payCasheaInstallment,
    markCasheaInstallmentPaidWithoutDebit,
    revertCasheaInstallmentPayment,
    deleteCasheaPurchase,
    addCasheaPurchase,
  } = useFinanceStore();

  const currentQuincenaKey = getQuincenaKey();
  const summary = calculateCasheaSummary(
    casheaProfile,
    casheaPurchases,
    currentQuincenaKey
  );

  const currentLevel = resolveCasheaLevel(casheaProfile);
  const currentLevelInfo = getCasheaLevelInfo(currentLevel);

  // Primary view tab: chronological installments first, simulator on demand
  const [activeView, setActiveView] = useState<CasheaTab>('cuotas');

  // Collapsible profile editor
  const [editingProfile, setEditingProfile] = useState(false);
  const [creditInput, setCreditInput] = useState(
    String(casheaProfile.creditLineUsd)
  );
  const [dailyCreditInput, setDailyCreditInput] = useState(
    String(casheaProfile.dailyLineUsd ?? 0)
  );
  const [levelInput, setLevelInput] = useState<CasheaLevel>(currentLevel);
  const [defaultPctInput, setDefaultPctInput] = useState<number>(
    casheaProfile.defaultDownPaymentPct
  );

  // Expanded purchase IDs (paid installments hidden by default)
  const [expandedPurchaseIds, setExpandedPurchaseIds] = useState<
    Record<string, boolean>
  >({});
  const [showCompletedPurchases, setShowCompletedPurchases] = useState(false);

  // Simulator & purchase registration state
  const [simLineType, setSimLineType] = useState<CasheaLineType>('principal');
  const [simPriceStr, setSimPriceStr] = useState('120');
  const [simMerchant, setSimMerchant] = useState('');
  const [simDownPct, setSimDownPct] = useState<number>(
    casheaProfile.defaultDownPaymentPct
  );
  const [simInstallments, setSimInstallments] =
    useState<CasheaInstallmentCount>(3);
  const [simHistorical, setSimHistorical] = useState(false);
  const [simAlreadyPaid, setSimAlreadyPaid] = useState(0);
  const [simNextDueDate, setSimNextDueDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400000);
    return d.toISOString().slice(0, 10);
  });

  // Payment account selector
  const defaultAcc =
    accounts.find((a) => a.name.toUpperCase().includes('BNC')) ??
    accounts.find((a) => a.currency === 'VES') ??
    accounts[0];
  const [payAccountId, setPayAccountId] = useState(defaultAcc?.id ?? '');
  const selectedAccount =
    accounts.find((a) => a.id === payAccountId) ?? defaultAcc;

  const simAvailableLine =
    simLineType === 'cotidiana'
      ? summary.dailyAvailableUsd
      : summary.availableUsd;
  const simPrice = Number.parseFloat(simPriceStr) || 0;
  const sim = simulateCasheaPurchase(
    simPrice,
    simDownPct,
    simInstallments,
    simAvailableLine
  );

  // Chronological timeline of all pending installments across all purchases
  const pendingTimeline = useMemo(() => {
    const items: {
      purchaseId: string;
      merchant: string;
      lineType: CasheaLineType;
      installmentsCount: number;
      number: number;
      dueDate: string;
      amountUsd: number;
      quincenaKey: string;
      daysFromToday: number;
    }[] = [];

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    for (const purchase of casheaPurchases) {
      const lineType: CasheaLineType = purchase.lineType ?? 'principal';
      for (const inst of purchase.installments) {
        if (inst.status !== 'pending') continue;
        const due = new Date(inst.dueDate);
        due.setHours(0, 0, 0, 0);
        const daysFromToday = Math.round(
          (due.getTime() - todayStart.getTime()) / 86400000
        );
        items.push({
          purchaseId: purchase.id,
          merchant: purchase.merchant,
          lineType,
          installmentsCount: purchase.installmentsCount,
          number: inst.number,
          dueDate: inst.dueDate,
          amountUsd: inst.amountUsd,
          quincenaKey: inst.quincenaKey,
          daysFromToday,
        });
      }
    }

    items.sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    );
    return items;
  }, [casheaPurchases]);

  const { activePurchases, completedPurchases } = useMemo(() => {
    const active: typeof casheaPurchases = [];
    const completed: typeof casheaPurchases = [];
    for (const p of casheaPurchases) {
      const hasPending = p.installments.some((i) => i.status === 'pending');
      if (hasPending) active.push(p);
      else completed.push(p);
    }
    return { activePurchases: active, completedPurchases: completed };
  }, [casheaPurchases]);

  const togglePurchaseExpanded = (id: string) => {
    setExpandedPurchaseIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLine = Number.parseFloat(creditInput);
    const parsedDaily = Number.parseFloat(dailyCreditInput);
    const clampedPct = Math.max(0, Math.min(90, defaultPctInput || 0));
    if (Number.isFinite(parsedLine) && parsedLine >= 0) {
      updateCasheaProfile({
        creditLineUsd: parsedLine,
        dailyLineUsd:
          Number.isFinite(parsedDaily) && parsedDaily >= 0 ? parsedDaily : 0,
        level: levelInput,
        defaultDownPaymentPct: clampedPct,
      });
      setSimDownPct(clampedPct);
    }
    setEditingProfile(false);
  };

  const handleRegisterSimulatedPurchase = () => {
    if (simPrice <= 0 || (!simHistorical && !selectedAccount)) return;
    addCasheaPurchase({
      merchant: simMerchant.trim() || 'Compra Cashea',
      lineType: simLineType,
      totalAmountUsd: simPrice,
      downPaymentPct: simDownPct,
      installmentsCount: simInstallments,
      paymentAccountId: selectedAccount?.id,
      categoryId: 'cat-cashea',
      note: simHistorical
        ? 'Compra previa registrada sin cargo hoy'
        : 'Registrada desde Gestor Cashea',
      isHistorical: simHistorical,
      alreadyPaidCount: simHistorical ? simAlreadyPaid : 0,
      nextDueDate: simHistorical ? simNextDueDate : undefined,
    });
    setSimMerchant('');
    setSimHistorical(false);
    setSimAlreadyPaid(0);
    setActiveView('cuotas');
  };

  const pendingInstallmentsToCreate = simHistorical
    ? Math.max(1, simInstallments - simAlreadyPaid)
    : simInstallments;

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={closeSubView}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526480] hover:text-[#162235] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {TAB_BACK_LABELS[activeTab]}
        </button>
        <h1 className="text-base font-bold text-[#162235]">Gestor Cashea</h1>
        <span className="text-xs font-medium tabular-nums px-2 py-0.5 rounded-md bg-[#E8EFFA] text-[#30476B]">
          BCV {formatRate(rates.bcvUsd)}
        </span>
      </header>

      {/* Dual Credit Lines Panel */}
      <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] overflow-hidden">
        <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[#EDF2F8]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-[#F5F0E5] text-[#6B5830] text-[11px] font-bold shrink-0">
              Nivel {currentLevelInfo.level} · {currentLevelInfo.name}
            </span>
            <span className="text-xs text-[#526480] tabular-nums truncate">
              Inicial {casheaProfile.defaultDownPaymentPct}%
            </span>
          </div>

          <button
            type="button"
            aria-expanded={editingProfile}
            onClick={() => {
              setCreditInput(String(casheaProfile.creditLineUsd));
              setDailyCreditInput(String(casheaProfile.dailyLineUsd ?? 0));
              setLevelInput(currentLevel);
              setDefaultPctInput(casheaProfile.defaultDownPaymentPct);
              setEditingProfile((v) => !v);
            }}
            className="px-2.5 py-1 rounded-lg bg-[#EDF2F8] text-[11px] font-semibold text-[#162235] hover:bg-[#E8EFFA] hover:text-[#30476B] inline-flex items-center gap-1 transition-colors shrink-0"
          >
            <Pencil className="w-3 h-3" />
            {editingProfile ? 'Cerrar' : 'Cupos y nivel'}
          </button>
        </div>

        {/* Side-by-side Principal & Cotidiana meters */}
        <div className="grid grid-cols-2 divide-x divide-[#EDF2F8]">
          <div className="p-4 space-y-2">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xs font-semibold text-[#526480]">
                Línea Principal
              </span>
              <span className="text-[10px] text-[#526480] tabular-nums">
                hasta {currentLevelInfo.maxInstallments} cuotas
              </span>
            </div>
            <p className="text-xl font-bold tabular-nums text-[#1F6E58] tracking-tight">
              {formatCurrency(summary.availableUsd, 'USD')}
            </p>
            <div className="h-1.5 w-full rounded-full bg-[#EDF2F8] overflow-hidden">
              <div
                className="h-full bg-[#6B5830] transition-[width] duration-300 ease-out"
                style={{ width: `${summary.utilizationPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[#526480] tabular-nums">
              <span>De {formatCurrency(summary.creditLineUsd, 'USD')}</span>
              <span>Usado {formatCurrency(summary.committedUsd, 'USD')}</span>
            </div>
          </div>

          <div className="p-4 space-y-2">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xs font-semibold text-[#526480]">
                Línea Cotidiana
              </span>
              <span className="text-[10px] text-[#526480] tabular-nums">
                1 cuota
              </span>
            </div>
            <p className="text-xl font-bold tabular-nums text-[#1F6E58] tracking-tight">
              {formatCurrency(summary.dailyAvailableUsd, 'USD')}
            </p>
            <div className="h-1.5 w-full rounded-full bg-[#EDF2F8] overflow-hidden">
              <div
                className="h-full bg-[#30476B] transition-[width] duration-300 ease-out"
                style={{ width: `${summary.dailyUtilizationPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[#526480] tabular-nums">
              <span>De {formatCurrency(summary.dailyLineUsd, 'USD')}</span>
              <span>
                Usado {formatCurrency(summary.dailyCommittedUsd, 'USD')}
              </span>
            </div>
          </div>
        </div>

        {/* Inline Collapsible Profile Drawer (flat strip, no nested card) */}
        {editingProfile && (() => {
          const selectedLevelInfo = getCasheaLevelInfo(levelInput);
          return (
            <form
              onSubmit={handleSaveProfile}
              className="p-4 bg-[#F4F7FB] border-t border-[#EDF2F8] space-y-3"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="cashea-main-line"
                    className="text-[11px] font-medium text-[#526480] block mb-1"
                  >
                    Línea Principal (USD)
                  </label>
                  <input
                    id="cashea-main-line"
                    type="number"
                    step="5"
                    min="0"
                    value={creditInput}
                    onChange={(e) => setCreditInput(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-xs font-semibold tabular-nums text-[#162235]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cashea-daily-line"
                    className="text-[11px] font-medium text-[#526480] block mb-1"
                  >
                    Línea Cotidiana (USD)
                  </label>
                  <input
                    id="cashea-daily-line"
                    type="number"
                    step="5"
                    min="0"
                    value={dailyCreditInput}
                    onChange={(e) => setDailyCreditInput(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-xs font-semibold tabular-nums text-[#162235]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cashea-club-level"
                    className="text-[11px] font-medium text-[#526480] block mb-1"
                  >
                    Nivel Club Cashea Más
                  </label>
                  <select
                    id="cashea-club-level"
                    value={levelInput}
                    onChange={(e) => {
                      const nextLevel = Number(e.target.value) as CasheaLevel;
                      setLevelInput(nextLevel);
                      setDefaultPctInput(
                        getCasheaLevelInfo(nextLevel).baseDownPaymentPct
                      );
                    }}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-2 text-xs text-[#162235]"
                  >
                    {CASHEA_LEVELS.map((lvl) => (
                      <option key={lvl.level} value={lvl.level}>
                        Nivel {lvl.level} — {lvl.name} ({lvl.baseDownPaymentPct}%)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="cashea-default-pct"
                    className="text-[11px] font-medium text-[#526480] block mb-1"
                  >
                    % Inicial habitual
                  </label>
                  <input
                    id="cashea-default-pct"
                    type="number"
                    min={0}
                    max={90}
                    step={5}
                    value={defaultPctInput}
                    onChange={(e) =>
                      setDefaultPctInput(
                        Math.max(0, Math.min(90, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-xs font-semibold tabular-nums text-[#162235]"
                  />
                </div>
              </div>

              <p className="text-[11px] text-[#526480]">
                <strong className="text-[#162235]">
                  Nivel {selectedLevelInfo.level} ({selectedLevelInfo.name}):
                </strong>{' '}
                {selectedLevelInfo.downPaymentNote} · Modo Más Cuotas hasta{' '}
                {selectedLevelInfo.maxInstallments} cuotas.
              </p>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                Guardar configuración
              </button>
            </form>
          );
        })()}
      </section>

      {/* Primary Segmented Control */}
      <div
        role="tablist"
        aria-label="Vistas de Gestor Cashea"
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EDF2F8]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'cuotas'}
          onClick={() => setActiveView('cuotas')}
          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
            activeView === 'cuotas'
              ? 'bg-[#FFFFFF] text-[#162235]'
              : 'text-[#526480] hover:text-[#162235]'
          }`}
        >
          Mis Cuotas
          {pendingTimeline.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#F5F0E5] text-[#6B5830] text-[10px] tabular-nums">
              {pendingTimeline.length}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'simular'}
          onClick={() => setActiveView('simular')}
          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
            activeView === 'simular'
              ? 'bg-[#FFFFFF] text-[#162235]'
              : 'text-[#526480] hover:text-[#162235]'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          Simular / Registrar
        </button>
      </div>

      {/* ============================================================
          TAB 1: MIS CUOTAS (Chronological Timeline + Collapsible Purchases)
         ============================================================ */}
      {activeView === 'cuotas' && (
        <div className="space-y-4">
          {casheaPurchases.length === 0 ? (
            <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-6 text-center space-y-3">
              <p className="text-sm font-bold text-[#162235]">
                Sin compras Cashea registradas
              </p>
              <p className="text-xs text-[#526480] max-w-xs mx-auto">
                Simula cuánto pagarías hoy en caja o registra tus cuotas
                pendientes de Línea Principal y Línea Cotidiana.
              </p>
              <button
                type="button"
                onClick={() => setActiveView('simular')}
                className="px-4 py-2.5 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar o simular compra
              </button>
            </section>
          ) : (
            <>
              {/* Chronological Upcoming Installments Panel */}
              <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EDF2F8] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#162235]">
                      Próximos vencimientos
                    </h2>
                    <p className="text-[11px] text-[#526480] tabular-nums">
                      Esta quincena:{' '}
                      <strong className="text-[#162235]">
                        {formatCurrency(summary.dueThisQuincenaUsd, 'USD')}
                      </strong>{' '}
                      (≈{' '}
                      {formatCurrency(
                        summary.dueThisQuincenaUsd * rates.bcvUsd,
                        'VES'
                      )}
                      )
                    </p>
                  </div>

                  {accounts.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="cashea-pay-account"
                        className="text-[11px] text-[#526480]"
                      >
                        Desde:
                      </label>
                      <select
                        id="cashea-pay-account"
                        value={selectedAccount?.id ?? ''}
                        onChange={(e) => setPayAccountId(e.target.value)}
                        className="rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-1 text-[11px] font-medium text-[#162235]"
                      >
                        {accounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name} ({acc.currency})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {pendingTimeline.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[#526480]">
                    Todas tus cuotas registradas están pagadas.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#EDF2F8]">
                    {pendingTimeline.map((item) => {
                      const bsBcv = item.amountUsd * rates.bcvUsd;
                      const isCurrentQ =
                        item.quincenaKey === currentQuincenaKey;
                      const isOverdue = item.daysFromToday < 0;
                      const isDueSoon =
                        item.daysFromToday >= 0 && item.daysFromToday <= 3;

                      return (
                        <li
                          key={`tl-${item.purchaseId}-${item.number}`}
                          className="px-4 py-3 space-y-2"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold text-[#162235] truncate">
                                {item.merchant}
                              </span>
                              <span className="text-[11px] text-[#526480] tabular-nums">
                                #{item.number}/{item.installmentsCount}
                              </span>
                              {item.lineType === 'cotidiana' && (
                                <span className="px-1.5 py-0.5 rounded bg-[#E7F4F0] text-[#1F6E58] text-[10px] font-semibold">
                                  Cotidiana
                                </span>
                              )}
                            </div>
                            <span className="text-sm font-bold tabular-nums text-[#162235] shrink-0">
                              {formatCurrency(item.amountUsd, 'USD')}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 text-[11px] text-[#526480] tabular-nums">
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  isOverdue
                                    ? 'text-[#9E3B3B]'
                                    : isDueSoon || isCurrentQ
                                      ? 'text-[#6B5830]'
                                      : 'text-[#526480]'
                                }`}
                              >
                                <CalendarClock className="w-3 h-3 shrink-0" />
                                {formatShortDate(item.dueDate)}
                                {isOverdue
                                  ? ' · Vencida'
                                  : item.daysFromToday === 0
                                    ? ' · Hoy'
                                    : isCurrentQ
                                      ? ' · Quincena'
                                      : ''}
                              </span>
                              <span className="text-[#30476B] block sm:inline sm:ml-1.5">
                                ≈ {formatCurrency(bsBcv, 'VES')}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  markCasheaInstallmentPaidWithoutDebit({
                                    purchaseId: item.purchaseId,
                                    installmentNumber: item.number,
                                  })
                                }
                                title="Marcar como ya pagada sin descontar saldo"
                                className="px-2.5 py-1.5 rounded-lg bg-[#EDF2F8] text-[#526480] hover:text-[#162235] text-[11px] font-semibold transition-colors"
                              >
                                Ya pagada
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  selectedAccount &&
                                  payCasheaInstallment({
                                    purchaseId: item.purchaseId,
                                    installmentNumber: item.number,
                                    accountId: selectedAccount.id,
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-[#6B5830] hover:bg-[#574726] text-white text-[11px] font-bold transition-colors"
                              >
                                Pagar
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Purchases Grouped with Paid Installments Collapsed by Default */}
              <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EDF2F8] flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#162235]">
                    Compras registradas ({activePurchases.length} activas)
                  </h2>
                  {completedPurchases.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCompletedPurchases((v) => !v)}
                      className="text-[11px] font-semibold text-[#30476B] hover:underline"
                    >
                      {showCompletedPurchases
                        ? 'Ocultar completadas'
                        : `Ver completadas (${completedPurchases.length})`}
                    </button>
                  )}
                </div>

                <ul className="divide-y divide-[#EDF2F8]">
                  {[
                    ...activePurchases,
                    ...(showCompletedPurchases ? completedPurchases : []),
                  ].map((purchase) => {
                    const paidCount = purchase.installments.filter(
                      (i) => i.status === 'paid'
                    ).length;
                    const remainingUsd = purchase.installments
                      .filter((i) => i.status === 'pending')
                      .reduce((sum, i) => sum + i.amountUsd, 0);
                    const isExpanded = Boolean(
                      expandedPurchaseIds[purchase.id]
                    );
                    const isCompleted =
                      paidCount === purchase.installments.length;

                    return (
                      <li key={purchase.id} className="px-4 py-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[#162235] truncate">
                                {purchase.merchant}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  purchase.lineType === 'cotidiana'
                                    ? 'bg-[#E7F4F0] text-[#1F6E58]'
                                    : 'bg-[#E8EFFA] text-[#30476B]'
                                }`}
                              >
                                {purchase.lineType === 'cotidiana'
                                  ? 'Cotidiana'
                                  : 'Principal'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#526480] tabular-nums mt-0.5">
                              {paidCount}/{purchase.installments.length} pagadas
                              {' · '}
                              {isCompleted ? (
                                <span className="text-[#1F6E58] font-semibold">
                                  Completada
                                </span>
                              ) : (
                                <>
                                  Resta{' '}
                                  <strong className="text-[#162235]">
                                    {formatCurrency(remainingUsd, 'USD')}
                                  </strong>
                                </>
                              )}
                              {' · '}Total{' '}
                              {formatCurrency(purchase.totalAmountUsd, 'USD')}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                togglePurchaseExpanded(purchase.id)
                              }
                              className="px-2 py-1 rounded-lg bg-[#EDF2F8] text-[11px] font-semibold text-[#526480] hover:text-[#162235] inline-flex items-center gap-1 transition-colors"
                            >
                              Detalle
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCasheaPurchase(purchase.id)}
                              aria-label={`Eliminar compra ${purchase.merchant}`}
                              title="Eliminar compra"
                              className="p-1.5 rounded-lg text-[#788BAB] hover:text-[#9E3B3B] hover:bg-[#FBECEC] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <ul className="pt-2 border-t border-[#EDF2F8] divide-y divide-[#EDF2F8]">
                            {purchase.installments.map((inst) => {
                              const isPaid = inst.status === 'paid';
                              const bsBcv = inst.amountUsd * rates.bcvUsd;
                              return (
                                <li
                                  key={inst.number}
                                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="tabular-nums min-w-0">
                                    <p className="font-semibold text-[#162235]">
                                      Cuota #{inst.number} ·{' '}
                                      <span className="font-normal text-[#526480]">
                                        {formatShortDate(inst.dueDate)}
                                      </span>
                                    </p>
                                    <p className="text-[11px] text-[#526480]">
                                      {formatCurrency(inst.amountUsd, 'USD')} ·{' '}
                                      <span className="text-[#30476B]">
                                        ≈ {formatCurrency(bsBcv, 'VES')}
                                      </span>
                                    </p>
                                  </div>

                                  {isPaid ? (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F6E58]">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Pagada
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          revertCasheaInstallmentPayment({
                                            purchaseId: purchase.id,
                                            installmentNumber: inst.number,
                                          })
                                        }
                                        className="px-2 py-1 rounded-md bg-[#EDF2F8] text-[10px] font-semibold text-[#526480] hover:text-[#9E3B3B] inline-flex items-center gap-1 transition-colors"
                                      >
                                        <RotateCcw className="w-2.5 h-2.5" />
                                        Revertir
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          markCasheaInstallmentPaidWithoutDebit(
                                            {
                                              purchaseId: purchase.id,
                                              installmentNumber: inst.number,
                                            }
                                          )
                                        }
                                        className="px-2 py-1 rounded-md bg-[#EDF2F8] text-[10px] font-semibold text-[#526480] hover:text-[#162235]"
                                      >
                                        Ya pagada
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          selectedAccount &&
                                          payCasheaInstallment({
                                            purchaseId: purchase.id,
                                            installmentNumber: inst.number,
                                            accountId: selectedAccount.id,
                                          })
                                        }
                                        className="px-2 py-1 rounded-md bg-[#6B5830] hover:bg-[#574726] text-white text-[10px] font-bold"
                                      >
                                        Pagar
                                      </button>
                                    </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 2: SIMULAR EN CAJA Y REGISTRAR COMPRA
         ============================================================ */}
      {activeView === 'simular' && (
        <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] overflow-hidden">
          <div className="p-4 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#162235]">
                Simulador de caja y registro
              </h2>
              <p className="text-xs text-[#526480]">
                Calcula tu pago inicial en Bs (BCV) o carga una compra con
                cuotas pendientes.
              </p>
            </div>

            {/* Line selector */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EDF2F8]">
              <button
                type="button"
                onClick={() => {
                  setSimLineType('principal');
                  if (simInstallments === 1) setSimInstallments(3);
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                  simLineType === 'principal'
                    ? 'bg-[#FFFFFF] text-[#30476B]'
                    : 'text-[#526480] hover:text-[#162235]'
                }`}
              >
                Línea Principal
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimLineType('cotidiana');
                  setSimInstallments(1);
                  setSimAlreadyPaid(0);
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                  simLineType === 'cotidiana'
                    ? 'bg-[#FFFFFF] text-[#1F6E58]'
                    : 'text-[#526480] hover:text-[#162235]'
                }`}
              >
                Línea Cotidiana · 1 cuota
              </button>
            </div>

            {/* Price & Merchant */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="cashea-sim-price"
                  className="text-[11px] font-medium text-[#526480] block mb-1"
                >
                  Precio total (USD)
                </label>
                <input
                  id="cashea-sim-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={simPriceStr}
                  onChange={(e) => setSimPriceStr(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-sm font-bold tabular-nums text-[#162235]"
                />
              </div>
              <div>
                <label
                  htmlFor="cashea-sim-merchant"
                  className="text-[11px] font-medium text-[#526480] block mb-1"
                >
                  Comercio
                </label>
                <input
                  id="cashea-sim-merchant"
                  type="text"
                  value={simMerchant}
                  onChange={(e) => setSimMerchant(e.target.value)}
                  placeholder="Ej. Farmatodo, IVOO"
                  className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
                />
              </div>
            </div>

            {/* Flexible Down Payment */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="cashea-sim-custom-pct"
                  className="text-[11px] font-medium text-[#526480]"
                >
                  Inicial ({simDownPct}%)
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#526480]">Otro %:</span>
                  <input
                    id="cashea-sim-custom-pct"
                    type="number"
                    min={0}
                    max={90}
                    step={1}
                    value={simDownPct}
                    onChange={(e) =>
                      setSimDownPct(
                        Math.max(0, Math.min(90, Number(e.target.value) || 0))
                      )
                    }
                    className="w-14 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-0.5 text-xs font-bold tabular-nums text-[#162235] text-right"
                  />
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {CASHEA_DOWN_PAYMENT_PRESETS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setSimDownPct(pct)}
                    className={`min-h-[36px] px-1 py-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                      simDownPct === pct
                        ? 'bg-[#6B5830] text-white'
                        : 'bg-[#EDF2F8] text-[#526480] hover:text-[#162235]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>

              {simDownPct < currentLevelInfo.baseDownPaymentPct && (
                <p className="text-[11px] text-[#30476B] mt-1.5">
                  {simDownPct === 0
                    ? 'Campaña especial 0% inicial en aliados seleccionados.'
                    : `Inicial reducida de aliado (base Nivel ${currentLevelInfo.level}: ${currentLevelInfo.baseDownPaymentPct}%).`}
                </p>
              )}
            </div>

            {/* Installment Count */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium text-[#526480]">
                  Cuotas (cada 14 días)
                </span>
                <span className="text-[11px] text-[#526480] tabular-nums">
                  {simLineType === 'cotidiana'
                    ? 'Pago único a 14 días'
                    : `Nivel ${currentLevelInfo.level}: hasta ${currentLevelInfo.maxInstallments}`}
                </span>
              </div>

              {simLineType === 'cotidiana' ? (
                <div className="py-2 px-3 rounded-xl bg-[#E7F4F0] text-[#1F6E58] text-xs font-bold text-center">
                  1 cuota sin interés a 14 días
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1.5">
                  {([3, 6, 9, 12] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setSimInstallments(n);
                        setSimAlreadyPaid((prev) => Math.min(prev, n - 1));
                      }}
                      className={`py-2 rounded-xl text-xs font-bold tabular-nums transition-colors ${
                        simInstallments === n
                          ? 'bg-[#30476B] text-white'
                          : 'bg-[#EDF2F8] text-[#526480] hover:text-[#162235]'
                      }`}
                    >
                      {n} cuotas
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Historical / Already Started Toggle */}
            <div className="pt-3 border-t border-[#EDF2F8] space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#162235] cursor-pointer">
                <input
                  type="checkbox"
                  checked={simHistorical}
                  onChange={(e) => setSimHistorical(e.target.checked)}
                  className="rounded border-[#C0B296] accent-[#6B5830] w-4 h-4"
                />
                Compra ya iniciada (no descontar inicial hoy)
              </label>

              {simHistorical ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="cashea-already-paid"
                      className="text-[11px] text-[#526480] block mb-1"
                    >
                      Cuotas ya pagadas
                    </label>
                    <select
                      id="cashea-already-paid"
                      value={simAlreadyPaid}
                      onChange={(e) =>
                        setSimAlreadyPaid(Number(e.target.value))
                      }
                      className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-xs text-[#162235]"
                    >
                      {Array.from(
                        { length: simInstallments },
                        (_, i) => i
                      ).map((n) => (
                        <option key={n} value={n}>
                          {n} de {simInstallments} pagadas
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="cashea-next-due"
                      className="text-[11px] text-[#526480] block mb-1"
                    >
                      Próximo vencimiento
                    </label>
                    <input
                      id="cashea-next-due"
                      type="date"
                      value={simNextDueDate}
                      onChange={(e) => setSimNextDueDate(e.target.value)}
                      className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-xs tabular-nums text-[#162235]"
                    />
                  </div>
                </div>
              ) : (
                accounts.length > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="cashea-sim-account"
                      className="text-xs text-[#526480]"
                    >
                      Cuenta para debitar inicial:
                    </label>
                    <select
                      id="cashea-sim-account"
                      value={selectedAccount?.id ?? ''}
                      onChange={(e) => setPayAccountId(e.target.value)}
                      className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1.5 text-xs font-medium text-[#162235]"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({acc.currency})
                        </option>
                      ))}
                    </select>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Flush Ledger Result Footer */}
          {simPrice > 0 && (
            <div className="p-4 bg-[#F4F7FB] border-t border-[#EDF2F8] space-y-3">
              {!simHistorical && sim.excessCashUsd > 0 && (
                <div className="flex items-center justify-between text-xs text-[#6B5830]">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Excedente sobre cupo disponible
                  </span>
                  <span className="font-bold tabular-nums">
                    +{formatCurrency(sim.excessCashUsd, 'USD')}
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#162235]">
                    {simHistorical ? 'Cargo hoy' : 'Pagar hoy en caja'}
                  </p>
                  <p className="text-[11px] text-[#526480]">
                    {simHistorical
                      ? 'Solo se registran las cuotas restantes'
                      : `Inicial ${simDownPct}%${
                          sim.excessCashUsd > 0 ? ' + excedente' : ''
                        }`}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-bold text-[#6B5830]">
                    {simHistorical
                      ? formatCurrency(0, 'USD')
                      : formatCurrency(sim.totalCashTodayUsd, 'USD')}
                  </p>
                  {!simHistorical && (
                    <p className="text-[11px] text-[#30476B]">
                      ≈{' '}
                      {formatCurrency(
                        sim.totalCashTodayUsd * rates.bcvUsd,
                        'VES'
                      )}{' '}
                      (BCV)
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#DCE4F0] flex items-baseline justify-between gap-2 text-xs">
                <span className="text-[#526480]">
                  Quedan{' '}
                  <strong className="text-[#162235] tabular-nums">
                    {pendingInstallmentsToCreate}{' '}
                    {pendingInstallmentsToCreate === 1 ? 'cuota' : 'cuotas'}
                  </strong>{' '}
                  cada 14 días
                </span>
                <div className="text-right tabular-nums">
                  <span className="font-bold text-[#1F6E58]">
                    {formatCurrency(sim.installmentAmountUsd, 'USD')} c/u
                  </span>
                  <span className="text-[11px] text-[#526480] block">
                    ≈{' '}
                    {formatCurrency(
                      sim.installmentAmountUsd * rates.bcvUsd,
                      'VES'
                    )}{' '}
                    c/u
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRegisterSimulatedPurchase}
                className="w-full py-2.5 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                {simHistorical
                  ? 'Guardar cuotas pendientes (sin cargo hoy)'
                  : `Registrar compra con ${selectedAccount?.name ?? 'cuenta'}`}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
