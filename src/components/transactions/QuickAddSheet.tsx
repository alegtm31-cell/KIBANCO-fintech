import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, X } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { convertToUsd, formatCurrency } from '../../utils/currency';

export const QuickAddSheet: React.FC = () => {
  const {
    isQuickAddOpen,
    setQuickAddOpen,
    accounts,
    categories,
    rates,
    addQuickTransaction,
  } = useFinanceStore();

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 'acc-bnc');
  const [categoryId, setCategoryId] = useState('cat-alimentacion');
  const [note, setNote] = useState('');

  if (!isQuickAddOpen) return null;

  const selectedAccount =
    accounts.find((a) => a.id === accountId) ?? accounts[0];
  const filteredCats = categories.filter((c) => c.type === type);
  const numericAmount = Number.parseFloat(amount) || 0;
  const usdPreview = selectedAccount
    ? convertToUsd(
        numericAmount,
        selectedAccount.currency,
        rates,
        selectedAccount.rateType
      )
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || numericAmount <= 0) return;
    addQuickTransaction({
      type,
      amountOriginal: numericAmount,
      currencyOriginal: selectedAccount.currency,
      accountId: selectedAccount.id,
      categoryId:
        filteredCats.find((c) => c.id === categoryId)?.id ??
        filteredCats[0]?.id ??
        null,
      note,
    });
    setAmount('');
    setNote('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center">
      <div className="w-full max-w-md bg-[#111827] border-t border-x border-[#1F2937] rounded-t-3xl p-5 pb-safe shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#F9FAFB]">Registro Rápido</h2>
          <button
            onClick={() => setQuickAddOpen(false)}
            className="w-8 h-8 rounded-full bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={() => {
              setType('expense');
              setCategoryId('cat-alimentacion');
            }}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
              type === 'expense'
                ? 'bg-[#F87171]/15 border-[#F87171] text-[#F87171]'
                : 'bg-[#090D16] border-[#1F2937] text-[#9CA3AF]'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" /> Egreso
          </button>
          <button
            type="button"
            onClick={() => {
              setType('income');
              setCategoryId('cat-salario');
            }}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
              type === 'income'
                ? 'bg-[#34D399]/15 border-[#34D399] text-[#34D399]'
                : 'bg-[#090D16] border-[#1F2937] text-[#9CA3AF]'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" /> Ingreso
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-[11px] text-[#9CA3AF] block mb-1">
              Monto ({selectedAccount?.currency ?? 'USD'})
            </label>
            <input
              type="number"
              step="0.01"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-4 py-3 text-xl font-bold font-mono text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            />
            {numericAmount > 0 && selectedAccount && (
              <p className="text-[11px] text-[#38BDF8] mt-1 font-mono">
                ≈ {formatCurrency(usdPreview, 'USD')} (tasa {selectedAccount.rateType})
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-[#9CA3AF] block mb-1">
                Cuenta
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2.5 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.currency})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-[#9CA3AF] block mb-1">
                Categoría
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2.5 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
              >
                {filteredCats.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-[#9CA3AF] block mb-1">
              Nota (opcional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Almuerzo, pago móvil, pasaje..."
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2.5 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#10B981] text-[#090D16] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all"
          >
            <Check className="w-4 h-4" />
            Guardar Movimiento
          </button>
        </form>
      </div>
    </div>
  );
};
