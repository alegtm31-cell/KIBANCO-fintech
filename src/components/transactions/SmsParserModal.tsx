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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md max-h-[90dvh] bg-[#111827] border border-[#1F2937] rounded-t-3xl sm:rounded-3xl p-5 pb-safe flex flex-col overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8]">
              <MessageSquareText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F9FAFB]">
                Parser SMS / Pago Móvil VE
              </h2>
              <p className="text-[11px] text-[#9CA3AF]">
                BNC · BDV · Mercantil · Banesco (Regex local)
              </p>
            </div>
          </div>
          <button
            onClick={() => setSmsModalOpen(false)}
            className="w-8 h-8 rounded-full bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sample Preset Chips */}
        <div className="mb-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF] mb-1.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#10B981]" />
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
                className="shrink-0 px-2.5 py-1 rounded-full bg-[#090D16] border border-[#1F2937] text-[11px] text-[#38BDF8] hover:border-[#38BDF8]/60"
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
              className="w-full rounded-2xl bg-[#090D16] border border-[#1F2937] p-3 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="button"
              onClick={() => void handlePasteClipboard()}
              className="absolute right-2.5 bottom-2.5 px-2.5 py-1 rounded-lg bg-[#111827] border border-[#1F2937] text-[10px] font-semibold text-[#9CA3AF] hover:text-[#F9FAFB] flex items-center gap-1"
            >
              <ClipboardPaste className="w-3 h-3" />
              Portapapeles
            </button>
          </div>

          {/* Extraction Preview Card */}
          {rawText.trim() && !parsed && (
            <div className="rounded-2xl bg-[#F87171]/10 border border-[#F87171]/30 p-3 flex items-center gap-2 text-xs text-[#F87171]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                No se detectó un monto en Bolívares (ej. <code>Bs. 1.250,00</code>). Verifica el texto pegado.
              </span>
            </div>
          )}

          {parsed && (
            <div className="rounded-2xl bg-[#090D16] border border-[#10B981]/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#38BDF8]">
                    {parsed.bank}
                  </span>
                  <span className="text-[11px] text-[#9CA3AF]">
                    Ref: <strong className="font-mono text-[#F9FAFB]">{parsed.reference}</strong>
                  </span>
                </div>
                <span className="text-[10px] text-[#9CA3AF]">
                  Fecha: {parsed.detectedDateLabel}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-1 border-t border-[#1F2937]">
                <div>
                  <p className="text-[10px] text-[#9CA3AF]">Monto extraído</p>
                  <p
                    className={`text-lg font-extrabold font-mono ${
                      finalType === 'income' ? 'text-[#34D399]' : 'text-[#F87171]'
                    }`}
                  >
                    {finalType === 'income' ? '+' : '-'}
                    {formatCurrency(parsed.amount, 'VES')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#9CA3AF]">Equivalente USD</p>
                  <p className="text-sm font-bold font-mono text-[#38BDF8]">
                    ≈ {formatCurrency(usdPreview, 'USD')}
                  </p>
                </div>
              </div>

              {/* Type Override + Account + Category */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <div>
                  <label className="text-[10px] text-[#9CA3AF] block mb-1">
                    Tipo
                  </label>
                  <select
                    value={finalType}
                    onChange={(e) =>
                      setOverrideType(e.target.value as 'expense' | 'income')
                    }
                    className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2 py-1.5 text-[11px] text-[#F9FAFB]"
                  >
                    <option value="expense">Egreso</option>
                    <option value="income">Ingreso</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-[#9CA3AF] block mb-1">
                    Cuenta Bs
                  </label>
                  <select
                    value={selectedAccount?.id ?? ''}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2 py-1.5 text-[11px] text-[#F9FAFB]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-[#9CA3AF] block mb-1">
                    Categoría
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2 py-1.5 text-[11px] text-[#F9FAFB]"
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
            className="w-full py-3 rounded-xl bg-[#10B981] text-[#090D16] font-extrabold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 disabled:opacity-40 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            Registrar Comprobante en Kibanco
          </button>
        </form>
      </div>
    </div>
  );
};
