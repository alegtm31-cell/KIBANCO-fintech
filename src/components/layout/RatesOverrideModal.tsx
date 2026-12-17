import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, RefreshCw, X } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { DisplayCurrency } from '../../types/finance';
import { getExchangeGapPct } from '../../utils/currency';

export const RatesOverrideModal: React.FC = () => {
  const {
    isRatesModalOpen,
    setRatesModalOpen,
    rates,
    isLoadingRates,
    ratesSource,
    refreshLiveRates,
    overrideRatesManually,
    setActiveDisplayCurrency,
  } = useFinanceStore();

  const [bcv, setBcv] = useState(String(rates.bcvUsd));
  const [usdt, setUsdt] = useState(String(rates.parallelUsdt));
  const [eur, setEur] = useState(String(rates.eurBcv));

  useEffect(() => {
    setBcv(String(rates.bcvUsd));
    setUsdt(String(rates.parallelUsdt));
    setEur(String(rates.eurBcv));
  }, [rates.bcvUsd, rates.parallelUsdt, rates.eurBcv, isRatesModalOpen]);

  if (!isRatesModalOpen) return null;

  const gapPct = getExchangeGapPct({
    bcvUsd: Number(bcv) || rates.bcvUsd,
    parallelUsdt: Number(usdt) || rates.parallelUsdt,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const b = Number.parseFloat(bcv);
    const u = Number.parseFloat(usdt);
    const eu = Number.parseFloat(eur);
    if (b > 0 && u > 0 && eu > 0) {
      overrideRatesManually(b, u, eu);
    }
  };

  const displayCurrencies: DisplayCurrency[] = ['USD', 'USDT', 'EUR'];

  return (
    <div
      className="kb-backdrop-enter fixed inset-0 z-50 bg-[#162235]/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setRatesModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tasas de Cambio y Divisa"
        className="kb-sheet-enter w-full max-w-md bg-[#FFFFFF] border border-[#DCE4F0] rounded-t-3xl sm:rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#162235]">
              Tasas de Cambio y Divisa
            </h2>
            <p className="text-xs text-[#526480]">
              Fuente:{' '}
              {ratesSource === 'dolarapi'
                ? 've.dolarapi.com'
                : ratesSource === 'manual'
                  ? 'Ajuste manual'
                  : 'Caché local'}
            </p>
          </div>
          <button
            onClick={() => setRatesModalOpen(false)}
            className="w-8 h-8 rounded-full bg-[#EDF2F8] flex items-center justify-center text-[#526480] hover:text-[#162235]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Display Currency Selector */}
        <div className="mb-4">
          <label className="text-xs font-medium text-[#526480] block mb-1.5">
            Moneda de visualización global
          </label>
          <div className="grid grid-cols-3 gap-2">
            {displayCurrencies.map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setActiveDisplayCurrency(cur)}
                className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  rates.activeDisplayCurrency === cur
                    ? 'bg-[#30476B] border-[#30476B] text-white'
                    : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
                }`}
              >
                {cur}
              </button>
            ))}
          </div>
        </div>

        {/* Exchange Gap (Warm Bronze/Sand Role) */}
        <div className="mb-4 rounded-xl bg-[#F5F0E5] border border-[#C0B296] px-3.5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#6B5830]" />
            <span className="text-xs font-medium text-[#6B5830]">
              Brecha USDT vs BCV
            </span>
          </div>
          <span className="text-sm font-bold text-[#6B5830] tabular-nums">
            +{gapPct.toFixed(1)}%
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-[#526480] block mb-1">
                USD BCV (Bs)
              </label>
              <input
                type="number"
                step="0.01"
                value={bcv}
                onChange={(e) => setBcv(e.target.value)}
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-sm font-semibold tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[#526480] block mb-1">
                USDT / Par. (Bs)
              </label>
              <input
                type="number"
                step="0.01"
                value={usdt}
                onChange={(e) => setUsdt(e.target.value)}
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-sm font-semibold tabular-nums text-[#6B5830] focus:outline-none focus:border-[#6B5830]"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[#526480] block mb-1">
                EUR BCV (Bs)
              </label>
              <input
                type="number"
                step="0.01"
                value={eur}
                onChange={(e) => setEur(e.target.value)}
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-sm font-semibold tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => void refreshLiveRates()}
              disabled={isLoadingRates}
              className="flex-1 py-2.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] flex items-center justify-center gap-1.5 hover:bg-[#DCE7F7] disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingRates ? 'animate-spin' : ''}`}
              />
              Actualizar DolarApi
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Guardar ajuste
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
