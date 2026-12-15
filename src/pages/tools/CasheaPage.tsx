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
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import {
  calculateCasheaSummary,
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
    addCasheaPurchase,
  } = useFinanceStore();

  const summary = calculateCasheaSummary(
    casheaProfile,
    casheaPurchases,
    getQuincenaKey()
  );

  // Profile editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [creditInput, setCreditInput] = useState(
    String(casheaProfile.creditLineUsd)
  );
  const [defaultPctInput, setDefaultPctInput] = useState<number>(
    casheaProfile.defaultDownPaymentPct
  );

  // Excess simulator state
  const [simPriceStr, setSimPriceStr] = useState('220');
  const [simMerchant, setSimMerchant] = useState('');
  const [simDownPct, setSimDownPct] = useState<number>(
    casheaProfile.defaultDownPaymentPct
  );
  const [simInstallments, setSimInstallments] = useState<3 | 6 | 9 | 12>(3);

  // Payment account state
  const defaultAcc =
    accounts.find((a) => a.name.toUpperCase().includes('BNC')) ??
    accounts.find((a) => a.currency === 'VES') ??
    accounts[0];
  const [payAccountId, setPayAccountId] = useState(defaultAcc?.id ?? '');

  const simPrice = Number.parseFloat(simPriceStr) || 0;
  const sim = simulateCasheaPurchase(
    simPrice,
    simDownPct,
    simInstallments,
    summary.availableUsd
  );

  const selectedAccount =
    accounts.find((a) => a.id === payAccountId) ?? defaultAcc;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLine = Number.parseFloat(creditInput);
    if (Number.isFinite(parsedLine) && parsedLine >= 0) {
      updateCasheaProfile({
        creditLineUsd: parsedLine,
        defaultDownPaymentPct: defaultPctInput,
      });
      setSimDownPct(defaultPctInput);
    }
    setEditingProfile(false);
  };

  const handleRegisterSimulatedPurchase = () => {
    if (simPrice <= 0 || !selectedAccount) return;
    addCasheaPurchase({
      merchant: simMerchant.trim() || 'Compra Cashea',
      totalAmountUsd: simPrice,
      downPaymentPct: simDownPct,
      installmentsCount: simInstallments,
      paymentAccountId: selectedAccount.id,
      categoryId: 'cat-cashea',
      note: 'Registrada desde Gestor Cashea',
    });
    setSimMerchant('');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={closeSubView}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] hover:text-[#F9FAFB]"
        >
          <ArrowLeft className="w-4 h-4" />
          Herramientas
        </button>
        <h1 className="text-sm font-bold text-[#F9FAFB]">Gestor Cashea</h1>
        <span className="text-xs font-mono text-[#38BDF8]">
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
      <section className="rounded-3xl bg-gradient-to-br from-[#111827] via-[#111827] to-[#231D0E] border border-[#FBBF24]/35 p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FBBF24]/20 border border-[#FBBF24]/40 flex items-center justify-center text-[#FBBF24]">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#F9FAFB]">
                Línea de Compra Cashea
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                Nivel inicial por defecto: {casheaProfile.defaultDownPaymentPct}%
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreditInput(String(casheaProfile.creditLineUsd));
              setDefaultPctInput(casheaProfile.defaultDownPaymentPct);
              setEditingProfile((v) => !v);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-[#090D16] border border-[#1F2937] text-[11px] font-semibold text-[#FBBF24] flex items-center gap-1 hover:border-[#FBBF24]/50"
          >
            <Pencil className="w-3 h-3" />
            Editar cupo
          </button>
        </div>

        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl bg-[#090D16] border border-[#FBBF24]/40 p-3 space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[#9CA3AF] block mb-1">
                  Línea aprobada total (USD)
                </label>
                <input
                  type="number"
                  step="5"
                  value={creditInput}
                  onChange={(e) => setCreditInput(e.target.value)}
                  className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-3 py-1.5 text-xs font-mono text-[#F9FAFB]"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#9CA3AF] block mb-1">
                  % Inicial de tu nivel
                </label>
                <select
                  value={defaultPctInput}
                  onChange={(e) => setDefaultPctInput(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                >
                  <option value={60}>60% (Nivel 1)</option>
                  <option value={50}>50% (Nivel 2)</option>
                  <option value={40}>40% (Nivel 3+)</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#FBBF24] text-[#090D16] text-xs font-extrabold flex items-center justify-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Guardar configuración Cashea
            </button>
          </form>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] text-[#9CA3AF]">Disponible hoy</p>
            <p className="text-2xl font-extrabold font-mono text-[#34D399]">
              {formatCurrency(summary.availableUsd, 'USD')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#9CA3AF]">Comprometida</p>
            <p className="text-xl font-extrabold font-mono text-[#FBBF24]">
              {formatCurrency(summary.committedUsd, 'USD')}
            </p>
            <p className="text-[10px] text-[#9CA3AF] font-mono">
              de {formatCurrency(summary.creditLineUsd, 'USD')}
            </p>
          </div>
        </div>

        {/* Visual Utilization Bar */}
        <div className="space-y-1">
          <div className="h-3 w-full rounded-full bg-[#090D16] border border-[#1F2937] overflow-hidden flex">
            <div
              className="h-full bg-[#FBBF24] transition-all"
              style={{ width: `${summary.utilizationPct}%` }}
              title="Línea comprometida"
            />
            <div
              className="h-full bg-[#10B981]/60 transition-all"
              style={{ width: `${Math.max(0, 100 - summary.utilizationPct)}%` }}
              title="Línea disponible"
            />
          </div>
          <div className="flex justify-between text-[10px] text-[#9CA3AF] font-mono">
            <span>Ocupado: {summary.utilizationPct.toFixed(0)}%</span>
            <span>
              Libre: {(100 - summary.utilizationPct).toFixed(0)}%
            </span>
          </div>
        </div>
      </section>

      {/* 2. Calculadora de Excedente en Caja */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-[#38BDF8]" />
          <div>
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Calculadora de Excedente en Caja
            </h2>
            <p className="text-[11px] text-[#9CA3AF]">
              Simula cuánto pagas hoy si el precio supera tu línea disponible
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-[#9CA3AF] block mb-1">
              Precio del producto (USD)
            </label>
            <input
              type="number"
              step="0.01"
              value={simPriceStr}
              onChange={(e) => setSimPriceStr(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-sm font-bold font-mono text-[#F9FAFB] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
          <div>
            <label className="text-[10px] text-[#9CA3AF] block mb-1">
              Comercio (opcional)
            </label>
            <input
              type="text"
              value={simMerchant}
              onChange={(e) => setSimMerchant(e.target.value)}
              placeholder="Ej. SoyTechno, IVOO"
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-[#9CA3AF] block mb-1">
              % Inicial ({simDownPct}%)
            </label>
            <div className="grid grid-cols-3 gap-1">
              {[40, 50, 60].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setSimDownPct(pct)}
                  className={`py-1.5 rounded-lg text-xs font-bold border ${
                    simDownPct === pct
                      ? 'bg-[#FBBF24]/20 border-[#FBBF24] text-[#FBBF24]'
                      : 'bg-[#090D16] border-[#1F2937] text-[#9CA3AF]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] text-[#9CA3AF] block mb-1">
              Modalidad de cuotas
            </label>
            <div className="grid grid-cols-4 gap-1">
              {([3, 6, 9, 12] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSimInstallments(n)}
                  className={`py-1.5 rounded-lg text-xs font-bold border ${
                    simInstallments === n
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#090D16] border-[#1F2937] text-[#9CA3AF]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {simPrice > 0 && (
          <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Inicial base ({simDownPct}%)</span>
              <span className="font-mono text-[#F9FAFB]">
                {formatCurrency(sim.standardDownPaymentUsd, 'USD')}
              </span>
            </div>

            {sim.excessCashUsd > 0 && (
              <div className="flex justify-between text-[#FBBF24]">
                <span className="flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Excedente sobre tu cupo disponible
                </span>
                <span className="font-mono font-bold">
                  +{formatCurrency(sim.excessCashUsd, 'USD')}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-[#1F2937] flex items-baseline justify-between">
              <div>
                <p className="font-bold text-[#F9FAFB]">
                  Toca pagar HOY en caja
                </p>
                <p className="text-[10px] text-[#9CA3AF]">
                  Inicial {sim.excessCashUsd > 0 ? '+ Excedente' : 'sin excedente'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold font-mono text-[#FBBF24]">
                  {formatCurrency(sim.totalCashTodayUsd, 'USD')}
                </p>
                <p className="text-[11px] font-mono text-[#38BDF8]">
                  ≈ {formatCurrency(sim.totalCashTodayUsd * rates.bcvUsd, 'VES')} (BCV)
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#1F2937] flex items-center justify-between">
              <span className="text-[#9CA3AF]">
                Quedan <strong className="text-[#F9FAFB]">{simInstallments} cuotas</strong> cada 14 días:
              </span>
              <div className="text-right">
                <p className="font-mono font-extrabold text-[#34D399]">
                  {formatCurrency(sim.installmentAmountUsd, 'USD')} c/u
                </p>
                <p className="text-[10px] font-mono text-[#9CA3AF]">
                  ≈ {formatCurrency(sim.installmentAmountUsd * rates.bcvUsd, 'VES')} c/u
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRegisterSimulatedPurchase}
              className="w-full mt-1 py-2.5 rounded-xl bg-[#10B981]/20 border border-[#10B981]/40 text-[#34D399] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#10B981]/30 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Registrar esta compra usando {selectedAccount?.name ?? 'cuenta'}
            </button>
          </div>
        )}
      </section>

      {/* 3. Pagar / Adelantar Cuotas Activas */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Tus Compras y Cuotas
            </h2>
            <p className="text-[11px] text-[#9CA3AF]">
              Paga o adelanta a tasa BCV y libera cupo al instante
            </p>
          </div>

          <select
            value={selectedAccount?.id ?? ''}
            onChange={(e) => setPayAccountId(e.target.value)}
            className="rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-1.5 text-[11px] text-[#F9FAFB]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.currency})
              </option>
            ))}
          </select>
        </div>

        {casheaPurchases.length === 0 ? (
          <p className="text-xs text-[#9CA3AF] text-center py-6">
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
                  className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#F9FAFB]">
                        {purchase.merchant}
                      </p>
                      <p className="text-[11px] text-[#9CA3AF]">
                        Total {formatCurrency(purchase.totalAmountUsd, 'USD')} ·
                        Inicial {formatCurrency(purchase.downPaymentUsd, 'USD')}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        pendingCount === 0
                          ? 'bg-[#34D399]/15 text-[#34D399]'
                          : 'bg-[#FBBF24]/15 text-[#FBBF24]'
                      }`}
                    >
                      {pendingCount === 0
                        ? 'Completada'
                        : `${pendingCount} pend.`}
                    </span>
                  </div>

                  <ul className="divide-y divide-[#1F2937]/70">
                    {purchase.installments.map((inst) => {
                      const bsBcv = inst.amountUsd * rates.bcvUsd;
                      const isPaid = inst.status === 'paid';
                      return (
                        <li
                          key={inst.number}
                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="text-xs font-semibold text-[#F9FAFB]">
                              Cuota #{inst.number} ·{' '}
                              <span className="font-mono">
                                {formatCurrency(inst.amountUsd, 'USD')}
                              </span>
                            </p>
                            <p className="text-[10px] text-[#9CA3AF]">
                              {formatShortDate(inst.dueDate)} ({inst.quincenaKey}) ·{' '}
                              <span className="font-mono text-[#38BDF8]">
                                ≈ {formatCurrency(bsBcv, 'VES')}
                              </span>
                            </p>
                          </div>

                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#34D399]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Pagada
                            </span>
                          ) : (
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
                              className="px-2.5 py-1.5 rounded-xl bg-[#FBBF24] text-[#090D16] text-[11px] font-extrabold hover:brightness-110"
                            >
                              Pagar / Adelantar
                            </button>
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
