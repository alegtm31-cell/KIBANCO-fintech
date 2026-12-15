import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';

export interface KibancoSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  dotColor?: string;
}

interface KibancoSelectProps {
  title: string;
  value: string;
  onChange: (value: string) => void;
  options: KibancoSelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  searchable?: boolean;
  surface?: 'card' | 'white';
  footerAction?: {
    label: string;
    onClick: () => void;
  };
}

export const KibancoSelect: React.FC<KibancoSelectProps> = ({
  title,
  value,
  onChange,
  options,
  placeholder = 'Seleccionar...',
  icon,
  searchable = false,
  surface = 'card',
  footerAction,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q)) ||
        (opt.badge && opt.badge.toLowerCase().includes(q))
    );
  }, [options, query]);

  const handleClose = () => {
    setOpen(false);
    setQuery('');
  };

  const handlePick = (val: string) => {
    onChange(val);
    handleClose();
  };

  return (
    <>
      {/* Tactile Custom Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full min-h-[50px] rounded-2xl border border-[#DCE4F0] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition-all active:scale-[0.99] hover:border-[#788BAB] ${
          surface === 'white' ? 'bg-[#FFFFFF]' : 'bg-[#F4F7FB]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {icon && (
            <span className="w-8 h-8 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-[#30476B] flex items-center justify-center shrink-0">
              {icon}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#162235] truncate">
              {selected ? selected.label : placeholder}
            </p>
            {selected?.sublabel && (
              <p className="text-xs tabular-nums text-[#526480] truncate">
                {selected.sublabel}
              </p>
            )}
          </div>
        </div>
        <ChevronDown className="w-5 h-5 text-[#526480] shrink-0" />
      </button>

      {/* Custom Kibanco Bottom Sheet Picker */}
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-[#162235]/60 backdrop-blur-xs flex items-end justify-center"
            onClick={handleClose}
          >
            <div
              className="w-full max-w-xl max-h-[82dvh] bg-[#FFFFFF] border-t border-x border-[#DCE4F0] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag indicator */}
              <div className="pt-2.5 pb-1 flex justify-center shrink-0">
                <div className="w-10 h-1 rounded-full bg-[#DCE4F0]" />
              </div>

              {/* Sheet Header */}
              <div className="px-5 pt-1 pb-3 flex items-center justify-between gap-3 border-b border-[#EDF2F8] shrink-0">
                <h3 className="text-base font-bold text-[#162235]">{title}</h3>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Cerrar selector"
                  className="w-10 h-10 rounded-full bg-[#F4F7FB] border border-[#DCE4F0] flex items-center justify-center text-[#526480] hover:text-[#162235]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Optional Search */}
              {(searchable || options.length > 7) && (
                <div className="px-4 pt-3 pb-1 shrink-0">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#526480] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Buscar opción..."
                      className="w-full min-h-[46px] rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] pl-10 pr-3.5 py-2.5 text-sm text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
                    />
                  </div>
                </div>
              )}

              {/* Options List */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                {filteredOptions.length === 0 ? (
                  <p className="text-center text-sm text-[#526480] py-8">
                    No se encontraron opciones.
                  </p>
                ) : (
                  filteredOptions.map((opt) => {
                    const isSelected = opt.value === value;
                    return (
                      <button
                        key={opt.value || '__empty__'}
                        type="button"
                        onClick={() => handlePick(opt.value)}
                        className={`w-full min-h-[56px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] ${
                          isSelected
                            ? 'bg-[#E8EFFA] border-[#30476B] shadow-xs'
                            : 'bg-[#F4F7FB] border-[#DCE4F0] hover:border-[#788BAB]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {opt.dotColor && (
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: opt.dotColor }}
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm truncate ${
                                isSelected
                                  ? 'font-bold text-[#30476B]'
                                  : 'font-semibold text-[#162235]'
                              }`}
                            >
                              {opt.label}
                            </p>
                            {opt.sublabel && (
                              <p className="text-xs tabular-nums text-[#526480] truncate mt-0.5">
                                {opt.sublabel}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {opt.badge && (
                            <span className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] text-xs font-bold tabular-nums text-[#30476B]">
                              {opt.badge}
                            </span>
                          )}
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                              isSelected
                                ? 'bg-[#30476B] border-[#30476B] text-white'
                                : 'border-[#C7D5EB] bg-[#FFFFFF]'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Optional Footer Action */}
              {footerAction && (
                <div className="px-4 pt-2 pb-safe border-t border-[#EDF2F8] bg-[#FFFFFF] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      footerAction.onClick();
                    }}
                    className="w-full min-h-[48px] rounded-2xl bg-[#E8EFFA] border border-[#C7D5EB] text-[#30476B] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#DCE7F7] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    {footerAction.label}
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
