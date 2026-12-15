import React, { useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  CalendarCheck2,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { CurrencyCode } from '../../types/finance';
import { convertToUsd, formatCurrency } from '../../utils/currency';

export const RecurringPage: React.FC = () => {
  const {
    recurringPayments,
    categories,
    accounts,
    rates,
    closeSubView,
    addRecurringPayment,
    toggleRecurringPayment,
    deleteRecurringPayment,
    executeRecurringPaymentNow,
  } = useFinanceStore();

  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [dayOfMonth, setDayOfMonth] = useState('15');
  const [categoryId, setCategoryId] = useState('cat-servicios');
  const [payAccountId, setPayAccountId] = useState(accounts[0]?.id ?? '');

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const todayDay = new Date().getDate();

  const totalActiveMonthlyUsd = recurringPayments
    .filter((r) => r.active)
    .reduce(
      (sum, r) =>
        sum + convertToUsd(r.amount, r.currency, rates, rates.activeRateMode),
      0
    );

  const pendingThisMonthUsd = recurringPayments
    .filter((r) => r.active && r.dayOfMonth >= todayDay)
    .reduce(
      (sum, r) =>
        sum + convertToUsd(r.amount, r.currency, rates, rates.activeRateMode),
      0
    );

  const sortedItems = [...recurringPayments].sort(
    (a, b) => a.dayOfMonth - b.dayOfMonth
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseFloat(amountStr);
    const day = Math.min(31, Math.max(1, Number.parseInt(dayOfMonth, 10) || 1));
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return;

    addRecurringPayment({
      name: name.trim(),
      amount: num,
      currency,
      dayOfMonth: day,
      categoryId,
      active: true,
    });
    setName('');
    setAmountStr('');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={closeSubView}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] hover:text-[#F9FAFB]"
        >
          <ArrowLeft className="w-4 h-4" />
          Herramientas
        </button>
        <h1 className="text-sm font-bold text-[#F9FAFB]">
          Movimientos Recurrentes
        </h1>
        <span className="text-xs font-mono text-[#38BDF8]">
          Día {todayDay}
        </span>
      </div>

      {/* Safe-to-Spend Impact Summary */}
      <section className="rounded-3xl bg-gradient-to-br from-[#111827] to-[#0E1E2B] border border-[#38BDF8]/30 p-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Total Fijo Mensual
          </p>
          <p className="text-lg font-extrabold font-mono text-[#F9FAFB] mt-0.5">
            {formatCurrency(totalActiveMonthlyUsd, 'USD')}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Reservado en Safe-to-Spend
          </p>
          <p className="text-lg font-extrabold font-mono text-[#38BDF8] mt-0.5">
            -{formatCurrency(pendingThisMonthUsd, 'USD')}
          </p>
          <p className="text-[10px] text-[#9CA3AF]">por vencer este mes</p>
        </div>
      </section>

      {/* Add Recurring Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-2.5"
      >
        <p className="text-xs font-bold text-[#F9FAFB] flex items-center gap-1.5">
          <Repeat className="w-3.5 h-3.5 text-[#10B981]" />
          Agregar Suscripción o Gasto Fijo
        </p>

        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Fibra Óptica, Condominio, Gimnasio, Streaming..."
          className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB]"
        />

        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            step="0.01"
            required
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            placeholder="Monto"
            className="rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs font-mono text-[#F9FAFB]"
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="rounded-xl bg-[#090D16] border border-[#1F2937] px-2 py-2 text-xs text-[#F9FAFB]"
          >
            <option value="USD">USD</option>
            <option value="USDT">USDT</option>
            <option value="VES">Bs (VES)</option>
            <option value="EUR">EUR</option>
          </select>
          <input
            type="number"
            min={1}
            max={31}
            value={dayOfMonth}
            onChange={(e) => setDayOfMonth(e.target.value)}
            placeholder="Día (1-31)"
            title="Día de cobro del mes"
            className="rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs font-mono text-[#F9FAFB]"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="flex-1 rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs text-[#F9FAFB]"
          >
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#10B981] text-[#090D16] text-xs font-extrabold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Guardar
          </button>
        </div>
      </form>

      {/* Account selector for 1-tap execution */}
      {sortedItems.length > 0 && (
        <div className="flex items-center justify-between px-1 text-xs">
          <span className="text-[#9CA3AF]">Cuenta para pago rápido:</span>
          <select
            value={payAccountId}
            onChange={(e) => setPayAccountId(e.target.value)}
            className="rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.currency})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* List of Recurring Payments */}
      <div className="space-y-2.5">
        {sortedItems.map((rec) => {
          const usdEq = convertToUsd(
            rec.amount,
            rec.currency,
            rates,
            rates.activeRateMode
          );
          const daysDiff = rec.dayOfMonth - todayDay;
          const cat = categories.find((c) => c.id === rec.categoryId);

          let badgeText = `Día ${rec.dayOfMonth}`;
          let badgeStyle = 'bg-[#090D16] text-[#9CA3AF]';
          if (rec.active) {
            if (daysDiff === 0) {
              badgeText = '¡Vence hoy!';
              badgeStyle = 'bg-[#F87171]/20 text-[#F87171]';
            } else if (daysDiff > 0 && daysDiff <= 5) {
              badgeText = `En ${daysDiff}d (Día ${rec.dayOfMonth})`;
              badgeStyle = 'bg-[#FBBF24]/20 text-[#FBBF24]';
            } else if (daysDiff > 5) {
              badgeText = `Faltan ${daysDiff}d (Día ${rec.dayOfMonth})`;
              badgeStyle = 'bg-[#38BDF8]/15 text-[#38BDF8]';
            } else {
              badgeText = `Pasó el día ${rec.dayOfMonth}`;
              badgeStyle = 'bg-[#34D399]/15 text-[#34D399]';
            }
          }

          return (
            <div
              key={rec.id}
              className={`rounded-2xl bg-[#111827] border border-[#1F2937] p-3.5 space-y-2.5 ${
                !rec.active ? 'opacity-60' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <BellRing className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <p className="text-xs font-bold text-[#F9FAFB]">
                      {rec.name}
                    </p>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeStyle}`}
                    >
                      {badgeText}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    {cat?.name ?? 'General'} ·{' '}
                    <span className="font-mono text-[#F9FAFB]">
                      {formatCurrency(rec.amount, rec.currency)}
                    </span>
                    {rec.currency !== 'USD' &&
                      ` (≈ ${formatCurrency(usdEq, 'USD')})`}
                  </p>
                </div>

                <button
                  onClick={() => deleteRecurringPayment(rec.id)}
                  className="p-1 text-[#9CA3AF] hover:text-[#F87171]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-[#1F2937]/70">
                <label className="flex items-center gap-2 text-[11px] text-[#9CA3AF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rec.active}
                    onChange={() => toggleRecurringPayment(rec.id)}
                    className="accent-[#10B981] w-3.5 h-3.5"
                  />
                  <span>Descontar de Safe-to-Spend</span>
                </label>

                <button
                  type="button"
                  onClick={() => executeRecurringPaymentNow(rec.id, payAccountId)}
                  className="px-2.5 py-1 rounded-xl bg-[#090D16] border border-[#10B981]/40 text-[#34D399] text-[11px] font-bold flex items-center gap-1 hover:bg-[#10B981]/15"
                >
                  <CalendarCheck2 className="w-3.5 h-3.5" />
                  Pagar hoy
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
