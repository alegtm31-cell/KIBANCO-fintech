import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Check,
  CheckCircle2,
  CreditCard,
  Pencil,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type {
  CasheaInstallmentCount,
  CasheaLevel,
  CasheaLineType,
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
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

export const CasheaPage: React.FC = () => {
  const {
    casheaProfile,
    casheaPurchases,
    accounts,
    rates,
    closeSubView,
    updateCasheaProfile,
    payCasheaInstallment,
    markCasheaInstallmentPaidWithoutDebit,
    revertCasheaInstallmentPayment,
    deleteCasheaPurchase,
    addCasheaPurchase,
  } = useFinanceStore();

  const summary = calculateCasheaSummary(
    casheaProfile,
    casheaPurchases,
    getQuincenaKey()
  );

  const currentLevel = resolveCasheaLevel(casheaProfile);
  const currentLevelInfo = getCasheaLevelInfo(currentLevel);

  // Profile editor state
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

  // Excess simulator state
  const [simLineType, setSimLineType] = useState<CasheaLineType>('principal');
  const [simPriceStr, setSimPriceStr] = useState('220');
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

  // Payment account state
  const defaultAcc =
    accounts.find((a) => a.name.toUpperCase().includes('BNC')) ??
    accounts.find((a) => a.currency === 'VES') ??
    accounts[0];
  const [payAccountId, setPayAccountId] = useState(defaultAcc?.id ?? '');

  const simAvailableLine =
    simLineType === 'cotidiana' ? summary.dailyAvailableUsd : summary.availableUsd;
  const simPrice = Number.parseFloat(simPriceStr) || 0;
  const sim = simulateCasheaPurchase(
    simPrice,
    simDownPct,
    simInstallments,
    simAvailableLine
  );

  const selectedAccount =
    accounts.find((a) => a.id === payAccountId) ?? defaultAcc;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLine = Number.parseFloat(creditInput);
    const parsedDaily = Number.parseFloat(dailyCreditInput);
    const clampedPct = Math.max(0, Math.min(90, defaultPctInput || 0));
    if (Number.isFinite(parsedLine) && parsedLine >= 0) {
      updateCasheaProfile({
        creditLineUsd: parsedLine,
        dailyLineUsd: Number.isFinite(parsedDaily) && parsedDaily >= 0 ? parsedDaily : 0,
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
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={closeSubView}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526480] hover:text-[#162235]"
        >
          <ArrowLeft className="w-4 h-4" />
          Herramientas
        </button>
        <h1 className="text-sm font-bold text-[#162235]">Gestor Cashea</h1>
        <span className="text-xs tabular-nums text-[#30476B]">
          BCV {formatRate(rates.bcvUsd)}
        </span>
      </div>

      <SectionGuideBanner
        sectionId="cashea"
        title="Control de Línea Cashea y Excedente"
        description="Ajusta tu cupo aprobado, calcula cuánto toca pagar hoy si un producto supera tu línea y liquida tus cuotas en Bs a tasa BCV."
        steps={[
          'Toca "Editar cupo" para poner tu línea aprobada y el % de inicial de tu nivel.',
          'Usa la Calculadora de Excedente antes de pasar por caja para saber el monto exacto en Bs y USD.',
          'Al pagar o adelantar una cuota abajo, tu cupo disponible se libera al instante.',
        ]}
      />

      {/* 1. Línea de Compra Disponible vs. Comprometida */}
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#C0B296] p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F0E5] border border-[#C0B296] flex items-center justify-center text-[#6B5830]">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#162235]">
                Línea de Compra Cashea
              </p>
              <p className="text-[11px] text-[#526480]">
                Nivel {currentLevelInfo.level} ({currentLevelInfo.name}) · Inicial por defecto:{' '}
                {casheaProfile.defaultDownPaymentPct}%
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreditInput(String(casheaProfile.creditLineUsd));
              setDailyCreditInput(String(casheaProfile.dailyLineUsd ?? 0));
              setLevelInput(currentLevel);
              setDefaultPctInput(casheaProfile.defaultDownPaymentPct);
              setEditingProfile((v) => !v);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] text-[11px] font-semibold text-[#6B5830] flex items-center gap-1 hover:border-[#C0B296]"
          >
            <Pencil className="w-3 h-3" />
            Editar cupo
          </button>
        </div>

        {editingProfile && (() => {
          const selectedLevelInfo = getCasheaLevelInfo(levelInput);
          return (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl bg-[#F4F7FB] border border-[#C0B296] p-3 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Línea Principal (USD)
                  </label>
                  <input
                    type="number"
                    step="5"
                    value={creditInput}
                    onChange={(e) => setCreditInput(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-1.5 text-xs tabular-nums text-[#162235]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Línea Cotidiana (USD · 1 cuota)
                  </label>
                  <input
                    type="number"
                    step="5"
                    min="0"
                    value={dailyCreditInput}
                    onChange={(e) => setDailyCreditInput(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-1.5 text-xs tabular-nums text-[#162235]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Nivel Club Cashea Más
                  </label>
                  <select
                    value={levelInput}
                    onChange={(e) => {
                      const nextLevel = Number(e.target.value) as CasheaLevel;
                      setLevelInput(nextLevel);
                      setDefaultPctInput(
                        getCasheaLevelInfo(nextLevel).baseDownPaymentPct
                      );
                    }}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-1.5 text-xs text-[#162235]"
                  >
                    {CASHEA_LEVELS.map((lvl) => (
                      <option key={lvl.level} value={lvl.level}>
                        Nivel {lvl.level} — {lvl.name} (Base {lvl.baseDownPaymentPct}%)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    % Inicial por defecto
                  </label>
                  <input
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
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-1.5 text-xs tabular-nums text-[#162235]"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-[10px] text-[#526480] space-y-0.5">
                <p className="font-semibold text-[#162235]">
                  Nivel {selectedLevelInfo.level} ({selectedLevelInfo.name}):{' '}
                  {selectedLevelInfo.downPaymentNote}
                </p>
                <p>
                  Modo Más Cuotas: hasta {selectedLevelInfo.maxInstallments} cuotas · Requisito:{' '}
                  {selectedLevelInfo.requirement}
                </p>
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-xs font-extrabold flex items-center justify-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                Guardar configuración Cashea
              </button>
            </form>
          );
        })()}

        <div className="space-y-3">
          {/* Línea Principal */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#162235]">
              <span>Línea Principal</span>
              <span className="text-[10px] font-normal text-[#526480] tabular-nums">
                Tope {formatCurrency(summary.creditLineUsd, 'USD')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-[#526480]">Disponible hoy</p>
                <p className="text-2xl font-extrabold tabular-nums text-[#1F6E58]">
                  {formatCurrency(summary.availableUsd, 'USD')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#526480]">Comprometida</p>
                <p className="text-xl font-extrabold tabular-nums text-[#6B5830]">
                  {formatCurrency(summary.committedUsd, 'USD')}
                </p>
              </div>
            </div>
            <div className="space-y-1">
              <div className="h-2.5 w-full rounded-full bg-[#F4F7FB] border border-[#DCE4F0] overflow-hidden flex">
                <div
                  className="h-full bg-[#6B5830] transition-all"
                  style={{ width: `${summary.utilizationPct}%` }}
                />
                <div
                  className="h-full bg-[#30476B]/60 transition-all"
                  style={{ width: `${Math.max(0, 100 - summary.utilizationPct)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#526480] tabular-nums">
                <span>Ocupado: {summary.utilizationPct.toFixed(0)}%</span>
                <span>Libre: {(100 - summary.utilizationPct).toFixed(0)}%</span>
              </div>
            </div>
          </div>

          {/* Línea Cotidiana */}
          <div className="pt-3 border-t border-[#EDF2F8] space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#162235]">
              <span>Línea Cotidiana (1 cuota)</span>
              <span className="text-[10px] font-normal text-[#526480] tabular-nums">
                Tope {formatCurrency(summary.dailyLineUsd, 'USD')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-[#526480]">Disponible hoy</p>
                <p className="text-lg font-extrabold tabular-nums text-[#1F6E58]">
                  {formatCurrency(summary.dailyAvailableUsd, 'USD')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#526480]">Comprometida</p>
                <p className="text-base font-extrabold tabular-nums text-[#6B5830]">
                  {formatCurrency(summary.dailyCommittedUsd, 'USD')}
                </p>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F4F7FB] border border-[#DCE4F0] overflow-hidden flex">
              <div
                className="h-full bg-[#6B5830] transition-all"
                style={{ width: `${summary.dailyUtilizationPct}%` }}
              />
              <div
                className="h-full bg-[#1F6E58]/50 transition-all"
                style={{ width: `${Math.max(0, 100 - summary.dailyUtilizationPct)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Calculadora de Excedente en Caja */}
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-[#30476B]" />
          <div>
            <h2 className="text-sm font-bold text-[#162235]">
              Calculadora de Excedente en Caja
            </h2>
            <p className="text-[11px] text-[#526480]">
              Simula cuánto pagas hoy si el precio supera tu línea disponible
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSimLineType('principal');
              if (simInstallments === 1) setSimInstallments(3);
            }}
            className={`py-2 rounded-xl text-xs font-bold border ${
              simLineType === 'principal'
                ? 'bg-[#E8EFFA] border-[#30476B] text-[#30476B]'
                : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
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
            className={`py-2 rounded-xl text-xs font-bold border ${
              simLineType === 'cotidiana'
                ? 'bg-[#E7F4F0] border-[#1F6E58] text-[#1F6E58]'
                : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
            }`}
          >
            Línea Cotidiana (1 cuota)
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-[#526480] block mb-1">
              Precio del producto (USD)
            </label>
            <input
              type="number"
              step="0.01"
              value={simPriceStr}
              onChange={(e) => setSimPriceStr(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-sm font-bold tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
            />
          </div>
          <div>
            <label className="text-[10px] text-[#526480] block mb-1">
              Comercio (opcional)
            </label>
            <input
              type="text"
              value={simMerchant}
              onChange={(e) => setSimMerchant(e.target.value)}
              placeholder="Ej. SoyTechno, IVOO"
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-[#526480]">
                % Inicial flexible ({simDownPct}%)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-[#526480]">Otro %:</span>
                <input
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
                  className="w-14 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#162235] text-right focus:outline-none focus:border-[#30476B]"
                />
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {CASHEA_DOWN_PAYMENT_PRESETS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setSimDownPct(pct)}
                  className={`py-1.5 rounded-lg text-xs font-bold border ${
                    simDownPct === pct
                      ? 'bg-[#F5F0E5] border-[#6B5830] text-[#6B5830]'
                      : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
            {simDownPct < currentLevelInfo.baseDownPaymentPct && (
              <p className="text-[10px] text-[#30476B] mt-1">
                {simDownPct === 0
                  ? 'Promo especial 0% inicial (campañas / aliados seleccionados).'
                  : `Inicial reducida en aliados (base Nivel ${currentLevelInfo.level}: ${currentLevelInfo.baseDownPaymentPct}%).`}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-[#526480]">
                Modalidad de cuotas (cada 14 días)
              </label>
              <span className="text-[10px] text-[#526480]">
                {simLineType === 'cotidiana'
                  ? 'Línea Cotidiana: 1 cuota'
                  : `Nivel ${currentLevelInfo.level}: hasta ${currentLevelInfo.maxInstallments} cuotas`}
              </span>
            </div>
            {simLineType === 'cotidiana' ? (
              <div className="py-1.5 px-3 rounded-lg text-xs font-bold border bg-[#E7F4F0] border-[#1F6E58] text-[#1F6E58] text-center">
                1 cuota a 14 días
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1">
                {([3, 6, 9, 12] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setSimInstallments(n);
                      setSimAlreadyPaid((prev) => Math.min(prev, n - 1));
                    }}
                    className={`py-1.5 rounded-lg text-xs font-bold border ${
                      simInstallments === n
                        ? 'bg-[#E8EFFA] border-[#30476B] text-[#30476B]'
                        : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Compra ya iniciada / histórica (sin debitar hoy) */}
          <div className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] p-2.5 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#162235] cursor-pointer">
              <input
                type="checkbox"
                checked={simHistorical}
                onChange={(e) => setSimHistorical(e.target.checked)}
                className="rounded border-[#C0B296] text-[#6B5830]"
              />
              Compra ya iniciada (no debitar cuenta hoy)
            </label>
            {simHistorical && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Cuotas ya pagadas
                  </label>
                  <select
                    value={simAlreadyPaid}
                    onChange={(e) => setSimAlreadyPaid(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1 text-xs text-[#162235]"
                  >
                    {Array.from({ length: simInstallments }, (_, i) => i).map((n) => (
                      <option key={n} value={n}>
                        {n} de {simInstallments} pagadas
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Próximo vencimiento
                  </label>
                  <input
                    type="date"
                    value={simNextDueDate}
                    onChange={(e) => setSimNextDueDate(e.target.value)}
                    className="w-full rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1 text-xs text-[#162235]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {simPrice > 0 && (
          <div className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between text-[#526480]">
              <span>Inicial base ({simDownPct}%)</span>
              <span className="tabular-nums text-[#162235]">
                {formatCurrency(sim.standardDownPaymentUsd, 'USD')}
              </span>
            </div>

            {sim.excessCashUsd > 0 && (
              <div className="flex justify-between text-[#6B5830]">
                <span className="flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Excedente sobre tu cupo disponible
                </span>
                <span className="tabular-nums font-bold">
                  +{formatCurrency(sim.excessCashUsd, 'USD')}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-[#DCE4F0] flex items-baseline justify-between">
              <div>
                <p className="font-bold text-[#162235]">
                  Toca pagar HOY en caja
                </p>
                <p className="text-[10px] text-[#526480]">
                  Inicial {sim.excessCashUsd > 0 ? '+ Excedente' : 'sin excedente'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold tabular-nums text-[#6B5830]">
                  {formatCurrency(sim.totalCashTodayUsd, 'USD')}
                </p>
                <p className="text-[11px] tabular-nums text-[#30476B]">
                  ≈ {formatCurrency(sim.totalCashTodayUsd * rates.bcvUsd, 'VES')} (BCV)
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#DCE4F0] flex items-center justify-between">
              <span className="text-[#526480]">
                Quedan <strong className="text-[#162235]">{simInstallments} cuotas</strong> cada 14 días:
              </span>
              <div className="text-right">
                <p className="tabular-nums font-extrabold text-[#1F6E58]">
                  {formatCurrency(sim.installmentAmountUsd, 'USD')} c/u
                </p>
                <p className="text-[10px] tabular-nums text-[#526480]">
                  ≈ {formatCurrency(sim.installmentAmountUsd * rates.bcvUsd, 'VES')} c/u
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRegisterSimulatedPurchase}
              className="w-full mt-1 py-2.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-[#1F6E58] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#30476B]/30 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {simHistorical
                ? `Registrar solo cuotas pendientes (sin cargo hoy)`
                : `Registrar esta compra usando ${selectedAccount?.name ?? 'cuenta'}`}
            </button>
          </div>
        )}
      </section>

      {/* 3. Pagar / Adelantar Cuotas Activas */}
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#162235]">
              Tus Compras y Cuotas
            </h2>
            <p className="text-[11px] text-[#526480]">
              Paga o adelanta a tasa BCV y libera cupo al instante
            </p>
          </div>

          <select
            value={selectedAccount?.id ?? ''}
            onChange={(e) => setPayAccountId(e.target.value)}
            className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1.5 text-[11px] text-[#162235]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.currency})
              </option>
            ))}
          </select>
        </div>

        {casheaPurchases.length === 0 ? (
          <p className="text-xs text-[#526480] text-center py-6">
            No tienes compras Cashea registradas.
          </p>
        ) : (
          <div className="space-y-3">
            {casheaPurchases.map((purchase) => {
              const pendingCount = purchase.installments.filter(
                (i) => i.status === 'pending'
              ).length;

              return (
                <div
                  key={purchase.id}
                  className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#162235]">
                          {purchase.merchant}
                        </p>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                            purchase.lineType === 'cotidiana'
                              ? 'bg-[#E7F4F0] text-[#1F6E58]'
                              : 'bg-[#E8EFFA] text-[#30476B]'
                          }`}
                        >
                          {purchase.lineType === 'cotidiana' ? 'Cotidiana' : 'Principal'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#526480]">
                        Total {formatCurrency(purchase.totalAmountUsd, 'USD')} ·
                        Inicial {formatCurrency(purchase.downPaymentUsd, 'USD')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          pendingCount === 0
                            ? 'bg-[#E7F4F0] text-[#1F6E58]'
                            : 'bg-[#F5F0E5] text-[#6B5830]'
                        }`}
                      >
                        {pendingCount === 0
                          ? 'Completada'
                          : `${pendingCount} pend.`}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteCasheaPurchase(purchase.id)}
                        title="Eliminar compra Cashea"
                        className="p-1 rounded-lg text-[#788BAB] hover:text-[#9E2A2B] hover:bg-[#FFFFFF]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <ul className="divide-y divide-[#EDF2F8]">
                    {purchase.installments.map((inst) => {
                      const bsBcv = inst.amountUsd * rates.bcvUsd;
                      const isPaid = inst.status === 'paid';
                      return (
                        <li
                          key={inst.number}
                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="text-xs font-semibold text-[#162235]">
                              Cuota #{inst.number} ·{' '}
                              <span className="tabular-nums">
                                {formatCurrency(inst.amountUsd, 'USD')}
                              </span>
                            </p>
                            <p className="text-[10px] text-[#526480]">
                              {formatShortDate(inst.dueDate)} ({inst.quincenaKey}) ·{' '}
                              <span className="tabular-nums text-[#30476B]">
                                ≈ {formatCurrency(bsBcv, 'VES')}
                              </span>
                            </p>
                          </div>

                          {isPaid ? (
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1F6E58]">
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
                                className="px-2 py-1 rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] text-[10px] font-semibold text-[#526480] hover:text-[#9E3B3B] hover:border-[#9E3B3B]/40"
                              >
                                Revertir
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  markCasheaInstallmentPaidWithoutDebit({
                                    purchaseId: purchase.id,
                                    installmentNumber: inst.number,
                                  })
                                }
                                title="Marcar como ya pagada sin debitar tu cuenta"
                                className="px-2 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] text-[#526480] hover:text-[#162235] text-[10px] font-semibold"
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
                                className="px-2.5 py-1.5 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-[11px] font-extrabold hover:brightness-110"
                              >
                                Pagar / Adelantar
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
