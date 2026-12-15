import React, { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface SectionGuideBannerProps {
  sectionId: string;
  title: string;
  description: string;
  steps: string[];
}

export const SectionGuideBanner: React.FC<SectionGuideBannerProps> = ({
  title,
  description,
  steps,
}) => {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#DCE4F0] text-xs font-medium text-[#526480] hover:text-[#30476B] hover:border-[#788BAB] transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Guía
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#EDF2F8] border border-[#DCE4F0] p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#30476B]">{title}</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar guía"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#788BAB] hover:text-[#162235]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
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
  );
};
