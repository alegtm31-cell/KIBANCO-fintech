import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, X } from 'lucide-react';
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
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#788BAB] hover:text-[#30476B] transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Ver guía
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#EDF2F8] border border-[#DCE4F0] px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left min-w-0 flex-1"
        >
          <HelpCircle className="w-4 h-4 text-[#30476B] shrink-0" />
          <span className="text-xs font-semibold text-[#30476B] truncate">
            {title}
          </span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#788BAB] shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#788BAB] shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => toggleSectionGuide(sectionId, true)}
          title="Ocultar guía"
          className="p-0.5 text-[#788BAB] hover:text-[#162235] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {expanded && (
        <div className="mt-2 pt-2 border-t border-[#DCE4F0] space-y-2">
          <p className="text-xs text-[#526480] leading-relaxed">{description}</p>
          <ol className="space-y-1">
            {steps.map((step, idx) => (
              <li
                key={idx}
                className="text-xs text-[#162235] flex items-start gap-2"
              >
                <span className="w-4 h-4 rounded-full bg-[#C7D5EB] text-[#30476B] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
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
