import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lightbulb,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';

interface SectionGuideBannerProps {
  sectionId: string;
  title: string;
  description: string;
  steps: string[];
}

export const SectionGuideBanner: React.FC<SectionGuideBannerProps> = ({
  sectionId,
  title,
  description,
  steps,
}) => {
  const { dismissedGuides, toggleSectionGuide } = useFinanceStore();
  const isDismissed = Boolean(dismissedGuides[sectionId]);
  const [expanded, setExpanded] = useState(false);

  if (isDismissed) {
    return (
      <div className="flex justify-end -mb-1">
        <button
          type="button"
          onClick={() => {
            toggleSectionGuide(sectionId, false);
            setExpanded(true);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111827] border border-[#1F2937] text-[10px] font-semibold text-[#38BDF8] hover:border-[#38BDF8]/50 transition-colors"
        >
          <HelpCircle className="w-3 h-3" />
          ¿Cómo funciona esta sección?
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-gradient-to-r from-[#0F1B29] to-[#111827] border border-[#38BDF8]/30 px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left min-w-0 flex-1"
        >
          <div className="w-6 h-6 rounded-lg bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center shrink-0">
            <Lightbulb className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#F9FAFB] truncate">{title}</p>
            {!expanded && (
              <p className="text-[10px] text-[#9CA3AF] truncate">
                Toca para ver cómo funciona y cómo cargarla
              </p>
            )}
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => toggleSectionGuide(sectionId, true)}
          title="Ocultar guía"
          className="p-1 text-[#9CA3AF] hover:text-[#F9FAFB] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-[#1F2937]/80 space-y-2">
          <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
            {description}
          </p>
          <ol className="space-y-1">
            {steps.map((step, idx) => (
              <li
                key={idx}
                className="text-[11px] text-[#F9FAFB] flex items-start gap-2"
              >
                <span className="w-4 h-4 rounded-full bg-[#10B981]/20 text-[#34D399] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};
