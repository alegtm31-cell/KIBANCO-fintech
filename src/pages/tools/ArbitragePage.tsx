import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Scale,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { TAB_BACK_LABELS } from '../../types/finance';
import {
  formatCurrency,
  formatRate,
  getExchangeGapPct,
} from '../../utils/currency';
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

export const ArbitragePage: React.FC = () => {
  const { rates, activeTab, closeSubView } = useFinanceStore();

  // Default example: Commerce charges $40 at BCV in Bs, or $35 cash promo in USD
  const [priceUsdStr, setPriceUsdStr] = useState('36');
  const [priceVesStr, setPriceVesStr] = useState(
    String(Number((40 * rates.bcvUsd).toFixed(2)))
  );

  const priceUsd = Number.parseFloat(priceUsdStr) || 0;
  const priceVes = Number.parseFloat(priceVesStr) || 0;
  const valid = priceUsd > 0 && priceVes > 0;

  // Implicit rate charged by the merchant (Bs per $1 of their USD price)
  const implicitRate = valid ? priceVes / priceUsd : 0;

  // Real USDT/market cost of paying the Bs amount (assuming your hard currency is valued at parallelUsdt)
  const realUsdtCostOfPayingVes =
    valid && rates.parallelUsdt > 0 ? priceVes / rates.parallelUsdt : 0;
  const bcvEquivalentOfVes =
    valid && rates.bcvUsd > 0 ? priceVes / rates.bcvUsd : 0;

  // Compare paying `priceVes` (which costs `realUsdtCostOfPayingVes` in real USDT value) vs paying `priceUsd` directly in foreign currency
  const payInVesIsCheaper = realUsdtCostOfPayingVes < priceUsd;
  const savingsRealUsd = Math.abs(priceUsd - realUsdtCostOfPayingVes);
  const savingsRealVes = savingsRealUsd * rates.parallelUsdt;
  const savingsPct =
    Math.max(priceUsd, realUsdtCostOfPayingVes) > 0
      ? (savingsRealUsd / Math.max(priceUsd, realUsdtCostOfPayingVes)) * 100
      : 0;

  const systemGapPct = getExchangeGapPct(rates);

  const setMerchantChargesAtBcv = (baseUsd: number) => {
    setPriceUsdStr(String(baseUsd));
    setPriceVesStr(String(Number((baseUsd * rates.bcvUsd).toFixed(2))));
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
          {TAB_BACK_LABELS[activeTab]}
        </button>
        <h1 className="text-sm font-bold text-[#162235]">
          Arbitraje / Brecha VE
        </h1>
        <span className="text-xs tabular-nums text-[#6B5830]">
          Brecha +{systemGapPct.toFixed(1)}%
        </span>
      </div>

      <SectionGuideBanner
        sectionId="arbitraje"
        title="¿Conviene pagar en Bs o en Divisas?"
        description="Ingresa el precio en Bolívares y el precio en USD que te pide el comercio; Kibanco calcula la tasa implícita y te dice con cuál ahorras más."
        steps={[
          'Escribe el total que te cobran en Bs y el total si pagaras en USD/USDT.',
          'Revisa la tarjeta verde de Recomendación óptima para ver el ahorro real.',
        ]}
      />

      {/* Reference Rates Strip */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3">
          <p className="text-[10px] uppercase tracking-wider text-[#526480]">
            Tasa Oficial BCV
          </p>
          <p className="text-base font-extrabold tabular-nums text-[#1F6E58] mt-0.5">
            Bs {formatRate(rates.bcvUsd)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3">
          <p className="text-[10px] uppercase tracking-wider text-[#526480]">
            Tasa USDT / Paralelo
          </p>
          <p className="text-base font-extrabold tabular-nums text-[#30476B] mt-0.5">
            Bs {formatRate(rates.parallelUsdt)}
          </p>
        </div>
      </div>

      {/* Merchant Price Comparison Inputs */}
      <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#30476B]" />
            <h2 className="text-sm font-bold text-[#162235]">
              Precios del Comercio
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setMerchantChargesAtBcv(priceUsd || 50)}
            className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#F4F7FB] border border-[#DCE4F0] text-[#30476B] hover:border-[#788BAB]"
          >
            Simular cobro exacto a BCV
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-[#526480] block mb-1">
              Precio si pagas en Bs
            </label>
            <input
              type="number"
              step="0.01"
              value={priceVesStr}
              onChange={(e) => setPriceVesStr(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2.5 text-base font-bold tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
            />
            {valid && (
              <p className="text-[10px] tabular-nums text-[#526480] mt-1">
                Equivale a {formatCurrency(bcvEquivalentOfVes, 'USD')} @ BCV
              </p>
            )}
          </div>

          <div>
            <label className="text-[11px] text-[#526480] block mb-1">
              Precio si pagas en USD / Divisa
            </label>
            <input
              type="number"
              step="0.01"
              value={priceUsdStr}
              onChange={(e) => setPriceUsdStr(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2.5 text-base font-bold tabular-nums text-[#1F6E58] focus:outline-none focus:border-[#30476B]"
            />
            {valid && (
              <p className="text-[10px] tabular-nums text-[#526480] mt-1">
                Valor de mercado: {formatCurrency(priceUsd * rates.parallelUsdt, 'VES')}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Verdict & Implicit Rate Card */}
      {valid && (
        <section className="rounded-2xl bg-[#FFFFFF] border border-[#C7D5EB] p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8EFFA] border border-[#C7D5EB] text-[11px] font-bold text-[#1F6E58]">
                <Award className="w-3.5 h-3.5" />
                Recomendación óptima
              </span>
              <h3 className="text-lg font-extrabold text-[#162235] mt-2">
                {Math.abs(priceUsd - realUsdtCostOfPayingVes) < 0.05
                  ? 'Empate técnico (cualquier moneda)'
                  : payInVesIsCheaper
                    ? 'Paga en BOLÍVARES (Bs)'
                    : 'Paga en DIVISAS (USD / USDT)'}
              </h3>
            </div>

            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-[#526480]">
                Te ahorras
              </p>
              <p className="text-xl font-extrabold tabular-nums text-[#1F6E58]">
                {formatCurrency(savingsRealUsd, 'USD')}
              </p>
              <p className="text-[11px] tabular-nums text-[#30476B]">
                ({savingsPct.toFixed(1)}% · ≈ {formatCurrency(savingsRealVes, 'VES', true)})
              </p>
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#526480]">Tasa implícita del comercio</span>
              <span className="tabular-nums font-bold text-[#6B5830]">
                Bs {formatRate(implicitRate)} / $
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-[#526480]">
                Costo real en USDT si pagas en Bs
              </span>
              <span className="tabular-nums font-bold text-[#30476B]">
                {formatCurrency(realUsdtCostOfPayingVes, 'USDT')}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-[#526480]">
                Costo real si entregas Divisas
              </span>
              <span className="tabular-nums font-bold text-[#162235]">
                {formatCurrency(priceUsd, 'USD')}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-[#526480] leading-relaxed flex items-start gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#30476B] shrink-0 mt-0.5" />
            <span>
              {payInVesIsCheaper
                ? `La tasa implícita del comercio (Bs ${formatRate(implicitRate)}) es menor que la tasa USDT (Bs ${formatRate(rates.parallelUsdt)}). Cambiar ${formatCurrency(realUsdtCostOfPayingVes, 'USDT')} a Bs cubre toda la factura de ${formatCurrency(priceVes, 'VES')}.`
                : `La promoción en divisas (${formatCurrency(priceUsd, 'USD')}) vence a la brecha cambiaria porque el comercio está aplicando una tasa implícita de Bs ${formatRate(implicitRate)} (superior a tu tasa USDT de Bs ${formatRate(rates.parallelUsdt)}).`}
            </span>
          </p>
        </section>
      )}

      {/* Helpful tip */}
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3.5 flex items-center gap-2.5 text-xs text-[#526480]">
        <TrendingDown className="w-4 h-4 text-[#1F6E58] shrink-0" />
        <span>
          Regla rápida: Para que convenga pagar en USD físicos frente a un precio cobrado a BCV, el comercio debe darte al menos un{' '}
          <strong className="text-[#162235] tabular-nums">
            {rates.parallelUsdt > 0
              ? ((1 - rates.bcvUsd / rates.parallelUsdt) * 100).toFixed(1)
              : '0.0'}
            %
          </strong>{' '}
          de descuento en divisas.
        </span>
      </div>
    </div>
  );
};
