import React from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';

export const KibaDailyBriefingCard: React.FC = () => {
  const {
    dailyBriefing,
    isGeneratingBriefing,
    ensureDailyBriefing,
    setKibaOpen,
  } = useFinanceStore();

  if (!dailyBriefing && !isGeneratingBriefing) return null;

  return (
    <section className="kb-card rounded-2xl p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold text-[#162235]">Resumen del día</h2>
        <button
          type="button"
          onClick={() => void ensureDailyBriefing(true)}
          disabled={isGeneratingBriefing}
          aria-label="Actualizar resumen"
          className="p-1.5 rounded-lg text-[#788BAB] hover:text-[#30476B] hover:bg-[#EDF2F8] transition-colors"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isGeneratingBriefing ? 'animate-spin text-[#30476B]' : ''}`}
          />
        </button>
      </div>

      <p className="text-xs text-[#526480] leading-relaxed">
        {dailyBriefing
          ? dailyBriefing.briefingText
          : 'Calculando el resumen financiero de hoy...'}
      </p>

      <div className="flex justify-end pt-0.5">
        <button
          type="button"
          onClick={() => setKibaOpen(true)}
          className="text-xs font-semibold text-[#30476B] inline-flex items-center gap-0.5 hover:underline underline-offset-4"
        >
          Simular compra o auditar quincena
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
