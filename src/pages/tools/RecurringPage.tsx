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
import { TAB_BACK_LABELS, type CurrencyCode } from '../../types/finance';
import { convertToUsd, formatCurrency } from '../../utils/currency';
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

export const RecurringPage: React.FC = () => {
  const {
    recurringPayments,
    categories,
    accounts,
    rates,
    activeTab,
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526480] hover:text-[#162235]"
        >
          <ArrowLeft className="w-4 h-4" />
          {TAB_BACK_LABELS[activeTab]}
        </button>
        <h1 className="text-sm font-bold text-[#162235]">
          Movimientos Recurrentes
        </h1>
        <span className="text-xs tabular-nums text-[#30476B]">
          Día {todayDay}
        </span>
      </div>

      {/* Safe-to-Spend Impact Summary */}
      <SectionGuideBanner
        sectionId="recurrentes"
        title="Pagos Fijos y Suscripciones Mensuales"
        description="Registra tus pagos que se repiten cada mes (internet, condominio, suscripciones) para que Kibanco los reserve antes de calcular cuánto puedes gastar hoy."
        steps={[
          'Agrega el nombre, monto, moneda y día del mes en que suele cobrarse.',
          'Los pagos activos pendientes del mes se descuentan automáticamente de "Puedes gastar hoy".',
          'Cuando lo pagues, toca "Registrar pago" para pasarlo a tus movimientos sin volver a escribirlo.',
        ]}
      />

      <section className="rounded-2xl bg-[#FFFFFF] border border-[#C7D5EB] p-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#526480]">
            Total Fijo Mensual
          </p>
          <p className="text-lg font-extrabold tabular-nums text-[#162235] mt-0.5">
            {formatCurrency(totalActiveMonthlyUsd, 'USD')}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#526480]">
            Reservado en Safe-to-Spend
          </p>
          <p className="text-lg font-extrabold tabular-nums text-[#30476B] mt-0.5">
            -{formatCurrency(pendingThisMonthUsd, 'USD')}
          </p>
          <p className="text-[10px] text-[#526480]">por vencer este mes</p>
        </div>
      </section>

      {/* Add Recurring Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-2.5"
      >
        <p className="text-xs font-bold text-[#162235] flex items-center gap-1.5">
          <Repeat className="w-3.5 h-3.5 text-[#30476B]" />
          Agregar Suscripción o Gasto Fijo
        </p>

        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Fibra Óptica, Condominio, Gimnasio, Streaming..."
          className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
        />

        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            step="0.01"
            required
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            placeholder="Monto"
            className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs tabular-nums text-[#162235]"
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-2 text-xs text-[#162235]"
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
            className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-xs tabular-nums text-[#162235]"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="flex-1 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-xs text-[#162235]"
          >
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Guardar
          </button>
        </div>
      </form>

      {/* Account selector for 1-tap execution */}
      {sortedItems.length > 0 && (
        <div className="flex items-center justify-between px-1 text-xs">
          <span className="text-[#526480]">Cuenta para pago rápido:</span>
          <select
            value={payAccountId}
            onChange={(e) => setPayAccountId(e.target.value)}
            className="rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-1.5 text-xs text-[#162235]"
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
          let badgeStyle = 'bg-[#F4F7FB] text-[#526480]';
          if (rec.active) {
            if (daysDiff === 0) {
              badgeText = '¡Vence hoy!';
              badgeStyle = 'bg-[#FBECEC] text-[#9E3B3B]';
            } else if (daysDiff > 0 && daysDiff <= 5) {
              badgeText = `En ${daysDiff}d (Día ${rec.dayOfMonth})`;
              badgeStyle = 'bg-[#F5F0E5] text-[#6B5830]';
            } else if (daysDiff > 5) {
              badgeText = `Faltan ${daysDiff}d (Día ${rec.dayOfMonth})`;
              badgeStyle = 'bg-[#E8EFFA] text-[#30476B]';
            } else {
              badgeText = `Pasó el día ${rec.dayOfMonth}`;
              badgeStyle = 'bg-[#E7F4F0] text-[#1F6E58]';
            }
          }

          return (
            <div
              key={rec.id}
              className={`rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3.5 space-y-2.5 ${!rec.active ? 'opacity-60' : ''
                }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <BellRing className="w-3.5 h-3.5 text-[#30476B]" />
                    <p className="text-xs font-bold text-[#162235]">
                      {rec.name}
                    </p>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeStyle}`}
                    >
                      {badgeText}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#526480] mt-0.5">
                    {cat?.name ?? 'General'} ·{' '}
                    <span className="tabular-nums text-[#162235]">
                      {formatCurrency(rec.amount, rec.currency)}
                    </span>
                    {rec.currency !== 'USD' &&
                      ` (≈ ${formatCurrency(usdEq, 'USD')})`}
                  </p>
                </div>

                <button
                  onClick={() => deleteRecurringPayment(rec.id)}
                  className="p-1 text-[#526480] hover:text-[#9E3B3B]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-[#EDF2F8]">
                <label className="flex items-center gap-2 text-[11px] text-[#526480] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rec.active}
                    onChange={() => toggleRecurringPayment(rec.id)}
                    className="accent-[#30476B] w-3.5 h-3.5"
                  />
                  <span>Descontar de Safe-to-Spend</span>
                </label>

                <button
                  type="button"
                  onClick={() => executeRecurringPaymentNow(rec.id, payAccountId)}
                  className="px-2.5 py-1 rounded-xl bg-[#F4F7FB] border border-[#C7D5EB] text-[#1F6E58] text-[11px] font-bold flex items-center gap-1 hover:bg-[#E8EFFA]"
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
