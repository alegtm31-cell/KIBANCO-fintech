import React from 'react';
import { ChevronRight, PawPrint, RefreshCw } from 'lucide-react';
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
    <section className="kb-card rounded-2xl p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <PawPrint className="w-3.5 h-3.5 text-[#30476B]" />
          <h2 className="text-xs font-bold text-[#162235]">Kiba AI</h2>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void ensureDailyBriefing(true)}
            disabled={isGeneratingBriefing}
            aria-label="Actualizar"
            className="p-1 rounded-lg text-[#788BAB] hover:text-[#30476B]"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isGeneratingBriefing ? 'animate-spin text-[#30476B]' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={() => setKibaOpen(true)}
            className="text-xs font-semibold text-[#30476B] inline-flex items-center gap-0.5 hover:underline underline-offset-4"
          >
            Abrir
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <p className="text-xs text-[#526480] leading-relaxed line-clamp-2">
        {dailyBriefing ? dailyBriefing.briefingText : 'Analizando el día...'}
      </p>
    </section>
  );
};
