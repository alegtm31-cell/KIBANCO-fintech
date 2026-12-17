import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { HelpCircle, X } from 'lucide-react';

export interface SectionGuideData {
  sectionId: string;
  title: string;
  description: string;
  steps: string[];
}

interface SectionGuideContextValue {
  guide: SectionGuideData | null;
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  registerGuide: (data: SectionGuideData) => void;
  unregisterGuide: (sectionId: string) => void;
}

const SectionGuideContext = createContext<SectionGuideContextValue | null>(null);

export const SectionGuideProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [guide, setGuide] = useState<SectionGuideData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const registerGuide = useCallback((data: SectionGuideData) => {
    setGuide((prev) => {
      if (prev?.sectionId !== data.sectionId) {
        setIsOpen(false);
      }
      return data;
    });
  }, []);

  const unregisterGuide = useCallback((sectionId: string) => {
    setGuide((prev) => (prev?.sectionId === sectionId ? null : prev));
    setIsOpen(false);
  }, []);

  return (
    <SectionGuideContext.Provider
      value={{ guide, isOpen, setIsOpen, registerGuide, unregisterGuide }}
    >
      {children}
    </SectionGuideContext.Provider>
  );
};

export const useSectionGuide = () => useContext(SectionGuideContext);

export const TopbarGuideButton: React.FC = () => {
  const ctx = useSectionGuide();
  if (!ctx?.guide) return null;

  return (
    <button
      type="button"
      onClick={() => ctx.setIsOpen((prev) => !prev)}
      aria-expanded={ctx.isOpen}
      aria-label={ctx.isOpen ? 'Cerrar guía de esta sección' : 'Ver guía de esta sección'}
      title="Guía rápida"
      className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 transition-colors ${
        ctx.isOpen
          ? 'bg-[#30476B] border-[#30476B] text-white'
          : 'bg-[#EDF2F8] border-[#DCE4F0] text-[#526480] hover:text-[#30476B]'
      }`}
    >
      <HelpCircle className="w-4 h-4 shrink-0" />
      <span className="text-xs font-semibold hidden sm:inline">Guía</span>
    </button>
  );
};

export const TopbarGuidePanel: React.FC = () => {
  const ctx = useSectionGuide();
  if (!ctx?.guide || !ctx.isOpen) return null;

  const { guide, setIsOpen } = ctx;

  return (
    <div className="mt-3 rounded-xl bg-[#EDF2F8] border border-[#DCE4F0] p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#30476B]">{guide.title}</p>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Cerrar guía"
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#788BAB] hover:text-[#162235]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="text-xs text-[#526480] leading-relaxed">
        {guide.description}
      </p>
      <ol className="space-y-1">
        {guide.steps.map((step, idx) => (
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

export const SectionGuideBanner: React.FC<SectionGuideData> = ({
  sectionId,
  title,
  description,
  steps,
}) => {
  const ctx = useSectionGuide();

  useEffect(() => {
    if (!ctx) return;
    ctx.registerGuide({ sectionId, title, description, steps });
    return () => {
      ctx.unregisterGuide(sectionId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId, title, description]);

  return null;
};
