import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  MessageSquareText,
  Sparkles,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { convertToUsd, formatCurrency } from '../../utils/currency';
import { parseBankSms, SMS_SAMPLE_TEMPLATES } from '../../utils/smsParser';

export const SmsParserModal: React.FC = () => {
  const {
    isSmsModalOpen,
    setSmsModalOpen,
    accounts,
    categories,
    rates,
    addQuickTransaction,
  } = useFinanceStore();

  const vesAccounts = accounts.filter((a) => a.currency === 'VES');
  const defaultVesAcc =
    vesAccounts.find((a) => a.name.toUpperCase().includes('BNC')) ??
    vesAccounts[0] ??
    accounts[0];

  const [rawText, setRawText] = useState('');
  const [accountId, setAccountId] = useState(defaultVesAcc?.id ?? '');
  const [categoryId, setCategoryId] = useState('cat-alimentacion');
  const [overrideType, setOverrideType] = useState<'auto' | 'expense' | 'income'>(
    'auto'
  );

  const parsed = useMemo(() => parseBankSms(rawText), [rawText]);

  if (!isSmsModalOpen) return null;

  const finalType: 'income' | 'expense' =
    overrideType === 'auto' ? (parsed?.type ?? 'expense') : overrideType;

  const availableCategories = categories.filter((c) => c.type === finalType);
  const selectedAccount =
    accounts.find((a) => a.id === accountId) ?? defaultVesAcc;

  const usdPreview = parsed
    ? convertToUsd(
        parsed.amount,
        'VES',
        rates,
        selectedAccount?.rateType ?? 'BCV'
      )
    : 0;

  const handlePasteClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setRawText(clip);
    } catch {
      // Clipboard permission may be restricted; user can paste manually
    }
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed || !selectedAccount) return;

    const validCat =
      availableCategories.find((c) => c.id === categoryId)?.id ??
      availableCategories[0]?.id ??
      null;

    const noteParts = [
      `${parsed.bank !== 'Desconocido' ? parsed.bank : 'SMS'}`,
      parsed.counterparty ? `(${parsed.counterparty})` : '',
      `Ref ${parsed.reference}`,
    ].filter(Boolean);

    addQuickTransaction({
      type: finalType,
      amountOriginal: parsed.amount,
      currencyOriginal: 'VES',
      accountId: selectedAccount.id,
      categoryId: validCat,
      source: 'sms_parser',
      date: parsed.date,
      note: noteParts.join(' · '),
    });
    setRawText('');
    setOverrideType('auto');
  };

  return (
    <div
      className="kb-backdrop-enter fixed inset-0 z-50 bg-[#162235]/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setSmsModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Lector de SMS Pago Móvil"
        className="kb-sheet-enter w-full max-w-md max-h-[90dvh] bg-[#FFFFFF] border border-[#DCE4F0] rounded-t-3xl sm:rounded-2xl p-5 pb-safe flex flex-col overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E8EFFA] flex items-center justify-center text-[#30476B]">
              <MessageSquareText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#162235]">
                Lector SMS / Pago Móvil
              </h2>
              <p className="text-[11px] text-[#526480]">
                BNC · BDV · Mercantil · Banesco
              </p>
            </div>
          </div>
          <button
            onClick={() => setSmsModalOpen(false)}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg bg-[#EDF2F8] flex items-center justify-center text-[#526480] hover:text-[#162235]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sample Preset Chips */}
        <div className="mb-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#526480] mb-1.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#30476B]" />
            Probar formato de banco:
          </p>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {SMS_SAMPLE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setRawText(tpl.sample);
                  setOverrideType('auto');
                }}
                className="shrink-0 px-2.5 py-1 rounded-full bg-[#F4F7FB] border border-[#DCE4F0] text-[11px] text-[#30476B] hover:border-[#788BAB]"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* SMS Textarea */}
        <form onSubmit={handleConfirm} className="space-y-3">
          <div className="relative">
            <textarea
              rows={3}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Pega aquí el texto del SMS o notificación de Pago Móvil (ej. BNC Informa: Pago Móvil enviado por Bs. 1.250,00 Ref: 004829)..."
              className="w-full rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3 text-xs text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
            />
            <button
              type="button"
              onClick={() => void handlePasteClipboard()}
              className="absolute right-2.5 bottom-2.5 px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#DCE4F0] text-[10px] font-semibold text-[#526480] hover:text-[#162235] flex items-center gap-1"
            >
              <ClipboardPaste className="w-3 h-3" />
              Portapapeles
            </button>
          </div>

          {/* Extraction Preview Card */}
          {rawText.trim() && !parsed && (
            <div className="rounded-2xl bg-[#FBECEC] border border-[#ECCACA] p-3 flex items-center gap-2 text-xs text-[#9E3B3B]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                No se detectó un monto en Bolívares (ej. <code>Bs. 1.250,00</code>). Verifica el texto pegado.
              </span>
            </div>
          )}

          {parsed && (
            <div className="rounded-2xl bg-[#F4F7FB] border border-[#C7D5EB] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8EFFA] text-[#30476B]">
                    {parsed.bank}
                  </span>
                  <span className="text-[11px] text-[#526480]">
                    Ref: <strong className="tabular-nums text-[#162235]">{parsed.reference}</strong>
                  </span>
                </div>
                <span className="text-[10px] text-[#526480]">
                  Fecha: {parsed.detectedDateLabel}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-1 border-t border-[#DCE4F0]">
                <div>
                  <p className="text-[10px] text-[#526480]">Monto extraído</p>
                  <p
                    className={`text-lg font-extrabold tabular-nums ${
                      finalType === 'income' ? 'text-[#1F6E58]' : 'text-[#9E3B3B]'
                    }`}
                  >
                    {finalType === 'income' ? '+' : '-'}
                    {formatCurrency(parsed.amount, 'VES')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#526480]">Equivalente USD</p>
                  <p className="text-sm font-bold tabular-nums text-[#30476B]">
                    ≈ {formatCurrency(usdPreview, 'USD')}
                  </p>
                </div>
              </div>

              {/* Type Override + Account + Category */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Tipo
                  </label>
                  <select
                    value={finalType}
                    onChange={(e) =>
                      setOverrideType(e.target.value as 'expense' | 'income')
                    }
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1.5 text-[11px] text-[#162235]"
                  >
                    <option value="expense">Egreso</option>
                    <option value="income">Ingreso</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Cuenta Bs
                  </label>
                  <select
                    value={selectedAccount?.id ?? ''}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1.5 text-[11px] text-[#162235]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-[#526480] block mb-1">
                    Categoría
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1.5 text-[11px] text-[#162235]"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!parsed}
            className="w-full py-3 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 disabled:opacity-40 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            Registrar Comprobante en Kibanco
          </button>
        </form>
      </div>
    </div>
  );
};
