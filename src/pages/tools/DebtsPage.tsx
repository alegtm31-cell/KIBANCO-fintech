import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  HandCoins,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { TAB_BACK_LABELS } from '../../types/finance';
import { convertUsdToVes, formatCurrency } from '../../utils/currency';
import { formatShortDate } from '../../utils/quincena';
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

export const DebtsPage: React.FC = () => {
  const {
    debts,
    accounts,
    rates,
    activeTab,
    closeSubView,
    addDebtItem,
    registerDebtPayment,
    deleteDebtItem,
  } = useFinanceStore();

  const [filter, setFilter] = useState<'all' | 'receivable' | 'payable'>('all');
  const [isCreating, setIsCreating] = useState(false);

  // Create form
  const [person, setPerson] = useState('');
  const [direction, setDirection] = useState<'receivable' | 'payable'>(
    'receivable'
  );
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'USDT' | 'VES'>('USD');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');

  // Partial payment state
  const [payingDebtId, setPayingDebtId] = useState<string | null>(null);
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payCurrency, setPayCurrency] = useState<'USD' | 'USDT' | 'VES'>('USD');
  const [payAccountId, setPayAccountId] = useState<string>('NONE');

  const totalReceivableUsd = debts
    .filter((d) => d.direction === 'receivable' && d.status === 'open')
    .reduce((s, d) => s + Math.max(0, d.totalAmountUsd - d.paidAmountUsd), 0);

  const totalPayableUsd = debts
    .filter((d) => d.direction === 'payable' && d.status === 'open')
    .reduce((s, d) => s + Math.max(0, d.totalAmountUsd - d.paidAmountUsd), 0);

  const visibleDebts = debts.filter((d) =>
    filter === 'all' ? true : d.direction === filter
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseFloat(amountStr);
    if (!person.trim() || !Number.isFinite(num) || num <= 0) return;

    addDebtItem({
      person,
      direction,
      amount: num,
      currency,
      note,
      dueDate: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
    });
    setPerson('');
    setAmountStr('');
    setDueDate('');
    setNote('');
    setIsCreating(false);
  };

  const handlePartialPayment = (e: React.FormEvent, debtId: string) => {
    e.preventDefault();
    const num = Number.parseFloat(payAmountStr);
    if (!Number.isFinite(num) || num <= 0) return;

    registerDebtPayment({
      debtId,
      amount: num,
      currency: payCurrency,
      accountId: payAccountId === 'NONE' ? null : payAccountId,
    });
    setPayAmountStr('');
    setPayingDebtId(null);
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
        <h1 className="text-sm font-bold text-[#162235]">Pagar / Cobrar</h1>
        <button
          onClick={() => setIsCreating((v) => !v)}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold flex items-center gap-1.5"
        >
          {isCreating ? (
            <>
              <X className="w-3.5 h-3.5" /> Cerrar
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" /> Nuevo
            </>
          )}
        </button>
      </div>

      {/* KPI Strip */}
      <SectionGuideBanner
        sectionId="pagar-cobrar"
        title="Control de Cuentas por Cobrar y Pagar"
        description="Lleva el registro de préstamos o deudas personales con fecha límite y registra abonos parciales o totales."
        steps={[
          'Toca "+ Nuevo" arriba para anotar lo que te deben (Por cobrar) o lo que debes (Por pagar).',
          'Usa "Registrar abono" en cada tarjeta para descontar pagos parciales.',
          'Si eliges una cuenta al abonar, el saldo se suma o descuenta automáticamente en tus movimientos.',
        ]}
      />

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[#526480]">
            <ArrowDownLeft className="w-3.5 h-3.5 text-[#1F6E58]" />
            <span>Me deben (Por cobrar)</span>
          </div>
          <p className="text-lg font-extrabold tabular-nums text-[#1F6E58] mt-1">
            {formatCurrency(totalReceivableUsd, 'USD')}
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[#526480]">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9E3B3B]" />
            <span>Yo debo (Por pagar)</span>
          </div>
          <p className="text-lg font-extrabold tabular-nums text-[#9E3B3B] mt-1">
            {formatCurrency(totalPayableUsd, 'USD')}
          </p>
        </div>
      </div>

      {/* Create Debt Form */}
      {isCreating && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#FFFFFF] border border-[#C7D5EB] p-4 space-y-2.5"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDirection('receivable')}
              className={`py-2 rounded-xl text-xs font-bold border ${direction === 'receivable'
                ? 'bg-[#E7F4F0] border-[#1F6E58] text-[#1F6E58]'
                : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
                }`}
            >
              Me deben (Cobrar)
            </button>
            <button
              type="button"
              onClick={() => setDirection('payable')}
              className={`py-2 rounded-xl text-xs font-bold border ${direction === 'payable'
                ? 'bg-[#FBECEC] border-[#9E3B3B] text-[#9E3B3B]'
                : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
                }`}
            >
              Yo debo (Pagar)
            </button>
          </div>

          <input
            type="text"
            required
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            placeholder="Nombre de la persona o contacto..."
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
              className="col-span-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs tabular-nums text-[#162235]"
            />
            <select
              value={currency}
              onChange={(e) =>
                setCurrency(e.target.value as 'USD' | 'USDT' | 'VES')
              }
              className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-2 text-xs text-[#162235]"
            >
              <option value="USD">USD</option>
              <option value="USDT">USDT</option>
              <option value="VES">Bs</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-xs text-[#162235]"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Concepto / nota..."
              className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-xs text-[#162235]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Guardar Cuenta
          </button>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1.5 bg-[#FFFFFF] p-1 rounded-2xl border border-[#DCE4F0]">
        {(
          [
            { id: 'all', label: 'Todos' },
            { id: 'receivable', label: 'Me deben' },
            { id: 'payable', label: 'Yo debo' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={`py-1.5 rounded-xl text-xs font-bold transition-colors ${filter === t.id
              ? 'bg-[#F4F7FB] text-[#162235] border border-[#DCE4F0]'
              : 'text-[#526480]'
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Debt Cards */}
      <div className="space-y-3">
        {visibleDebts.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-6 text-center space-y-3">
            <HandCoins className="w-6 h-6 mx-auto text-[#788BAB]" />
            <p className="text-xs text-[#526480]">
              No hay cuentas registradas en esta vista.
            </p>
            <button
              type="button"
              onClick={() => {
                if (filter === 'payable' || filter === 'receivable') {
                  setDirection(filter);
                }
                setIsCreating(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {filter === 'payable'
                ? 'Agregar cuenta por pagar'
                : filter === 'receivable'
                  ? 'Agregar cuenta por cobrar'
                  : 'Agregar registro'}
            </button>
          </div>
        ) : (
          visibleDebts.map((debt) => {
            const isReceivable = debt.direction === 'receivable';
            const remainingUsd = Math.max(
              0,
              debt.totalAmountUsd - debt.paidAmountUsd
            );
            const remainingVes = convertUsdToVes(
              remainingUsd,
              rates,
              rates.activeRateMode
            );
            const pct =
              debt.totalAmountUsd > 0
                ? Math.min(100, (debt.paidAmountUsd / debt.totalAmountUsd) * 100)
                : 100;
            const isSettled = debt.status === 'settled' || remainingUsd <= 0.01;
            const isPayingThis = payingDebtId === debt.id;

            return (
              <div
                key={debt.id}
                className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isReceivable
                          ? 'bg-[#E7F4F0] text-[#1F6E58]'
                          : 'bg-[#FBECEC] text-[#9E3B3B]'
                          }`}
                      >
                        {isReceivable ? 'Por cobrar' : 'Por pagar'}
                      </span>
                      <p className="text-xs font-extrabold text-[#162235]">
                        {debt.person}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#526480] mt-1">
                      {debt.note || 'Sin nota'}
                      {debt.dueDate
                        ? ` · Vence ${formatShortDate(debt.dueDate)}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="text-right">
                      <p className="text-sm font-extrabold tabular-nums text-[#162235]">
                        {formatCurrency(remainingUsd, 'USD')}
                      </p>
                      <p className="text-[10px] tabular-nums text-[#526480]">
                        de {formatCurrency(debt.totalAmountUsd, 'USD')}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteDebtItem(debt.id)}
                      className="p-1.5 text-[#526480] hover:text-[#9E3B3B]"
                      title="Eliminar registro"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 rounded-full bg-[#F4F7FB] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isSettled
                        ? '#34D399'
                        : isReceivable
                          ? '#10B981'
                          : '#F87171',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#526480] tabular-nums">
                    Abonado: {formatCurrency(debt.paidAmountUsd, 'USD')} (
                    {pct.toFixed(0)}%)
                  </span>

                  {isSettled ? (
                    <span className="inline-flex items-center gap-1 text-[#1F6E58] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Saldada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPayingDebtId(isPayingThis ? null : debt.id);
                        setPayAmountStr(String(remainingUsd));
                        setPayCurrency('USD');
                      }}
                      className="px-2.5 py-1 rounded-xl bg-[#F4F7FB] border border-[#C7D5EB] text-[#30476B] font-bold hover:bg-[#E8EFFA]"
                    >
                      {isPayingThis
                        ? 'Cancelar'
                        : `Registrar abono (≈ ${formatCurrency(remainingVes, 'VES', true)})`}
                    </button>
                  )}
                </div>

                {isPayingThis && (
                  <form
                    onSubmit={(e) => handlePartialPayment(e, debt.id)}
                    className="rounded-2xl bg-[#F4F7FB] border border-[#C7D5EB] p-3 space-y-2"
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={payAmountStr}
                        onChange={(e) => setPayAmountStr(e.target.value)}
                        placeholder="Monto abono"
                        className="col-span-2 rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-1.5 text-xs tabular-nums text-[#162235]"
                      />
                      <select
                        value={payCurrency}
                        onChange={(e) =>
                          setPayCurrency(
                            e.target.value as 'USD' | 'USDT' | 'VES'
                          )
                        }
                        className="rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-1.5 text-xs text-[#162235]"
                      >
                        <option value="USD">USD</option>
                        <option value="USDT">USDT</option>
                        <option value="VES">Bs</option>
                      </select>
                    </div>

                    <select
                      value={payAccountId}
                      onChange={(e) => setPayAccountId(e.target.value)}
                      className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-1.5 text-[11px] text-[#162235]"
                    >
                      <option value="NONE">
                        Solo actualizar deuda (no mover saldos de cuentas)
                      </option>
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {isReceivable ? 'Recibir en' : 'Pagar desde'} {acc.name}{' '}
                          ({acc.currency})
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold"
                    >
                      Confirmar Abono
                    </button>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
