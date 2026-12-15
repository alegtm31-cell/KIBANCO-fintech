import React from 'react';
import { ChevronRight, PawPrint, RefreshCw, Sparkles } from 'lucide-react';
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
    <section className="rounded-3xl bg-gradient-to-r from-[#111827] via-[#0F1B29] to-[#111827] border border-[#38BDF8]/30 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#10B981]">
            <PawPrint className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-xs font-extrabold text-[#F9FAFB]">
              Diagnóstico Diario · Kiba AI
            </h2>
            <Sparkles className="w-3 h-3 text-[#38BDF8]" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => void ensureDailyBriefing(true)}
          disabled={isGeneratingBriefing}
          aria-label="Actualizar briefing de Kiba AI"
          className="p-1.5 rounded-lg bg-[#090D16] border border-[#1F2937] text-[#9CA3AF] hover:text-[#38BDF8]"
        >
          <RefreshCw
            className={`w-3 h-3 ${isGeneratingBriefing ? 'animate-spin text-[#38BDF8]' : ''}`}
          />
        </button>
      </div>

      <p className="text-xs text-[#9CA3AF] leading-relaxed">
        {dailyBriefing
          ? dailyBriefing.briefingText
          : 'Generando tu diagnóstico financiero del día...'}
      </p>

      <div className="flex items-center justify-between pt-1">
        <span className="text-[10px] font-mono text-[#9CA3AF]">
          Cache diario · Coste $0.00
        </span>
        <button
          type="button"
          onClick={() => setKibaOpen(true)}
          className="text-xs font-bold text-[#38BDF8] inline-flex items-center gap-0.5 hover:underline"
        >
          Simular compra o auditar <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
