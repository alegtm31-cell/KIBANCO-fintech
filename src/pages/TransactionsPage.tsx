import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  List,
  MessageSquareText,
  Search,
  Target,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import type { CurrencyCode, Transaction } from '../types/finance';
import { formatCurrency } from '../utils/currency';
import { formatShortDate, getDaysInMonth } from '../utils/quincena';
import { SectionGuideBanner } from '../components/layout/SectionGuideBanner';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const TransactionsPage: React.FC = () => {
  const {
    transactions,
    accounts,
    categories,
    savingsGoals,
    setSmsModalOpen,
  } = useFinanceStore();

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [query, setQuery] = useState('');
  const [accountFilter, setAccountFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [currencyFilter, setCurrencyFilter] = useState<'ALL' | CurrencyCode>(
    'ALL'
  );

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth()); // 0-11
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (
        accountFilter !== 'ALL' &&
        tx.accountId !== accountFilter &&
        tx.toAccountId !== accountFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'ALL' && tx.categoryId !== categoryFilter) {
        return false;
      }
      if (currencyFilter !== 'ALL' && tx.currencyOriginal !== currencyFilter) {
        return false;
      }
      if (!query.trim()) return true;

      const q = query.toLowerCase();
      const cat = categories.find((c) => c.id === tx.categoryId);
      const subName =
        cat?.subcategories
          .find((s) => s.id === tx.subcategoryId)
          ?.name.toLowerCase() ?? '';
      const catName = cat?.name.toLowerCase() ?? '';
      const accName =
        accounts.find((a) => a.id === tx.accountId)?.name.toLowerCase() ?? '';
      const toAccName =
        accounts.find((a) => a.id === tx.toAccountId)?.name.toLowerCase() ?? '';

      return (
        tx.note.toLowerCase().includes(q) ||
        catName.includes(q) ||
        subName.includes(q) ||
        accName.includes(q) ||
        toAccName.includes(q)
      );
    });
  }, [
    transactions,
    accountFilter,
    categoryFilter,
    currencyFilter,
    query,
    categories,
    accounts,
  ]);

  // Map dayKey ("YYYY-MM-DD") -> transactions for calendar rendering
  const byDayMap = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const key = toLocalDateKey(tx.date);
      const list = map.get(key) ?? [];
      list.push(tx);
      map.set(key, list);
    }
    return map;
  }, [filtered]);

  const visibleList = useMemo(() => {
    if (viewMode === 'calendar' && selectedDayKey) {
      return byDayMap.get(selectedDayKey) ?? [];
    }
    if (viewMode === 'calendar') {
      const prefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
      return filtered.filter((tx) => toLocalDateKey(tx.date).startsWith(prefix));
    }
    return filtered;
  }, [viewMode, selectedDayKey, byDayMap, calYear, calMonth, filtered]);

  // Calendar grid generation (Monday = 0 .. Sunday = 6)
  const daysInMonth = getDaysInMonth(calYear, calMonth + 1);
  const firstJsDay = new Date(calYear, calMonth, 1).getDay(); // 0=Sun..6=Sat
  const leadingEmpty = (firstJsDay + 6) % 7;

  const prevMonth = () => {
    setSelectedDayKey(null);
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    setSelectedDayKey(null);
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const hasActiveFilters =
    accountFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    currencyFilter !== 'ALL' ||
    query.trim() !== '';

  const clearFilters = () => {
    setQuery('');
    setAccountFilter('ALL');
    setCategoryFilter('ALL');
    setCurrencyFilter('ALL');
    setSelectedDayKey(null);
  };

  const todayKey = toLocalDateKey(now.toISOString());

  return (
    <div className="space-y-3.5">
      {/* Header + SMS Parser Shortcut + View Mode Switch */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-bold text-[#F9FAFB]">Movimientos</h1>
          <p className="text-[11px] text-[#9CA3AF]">
            {visibleList.length}{' '}
            {visibleList.length === 1 ? 'registro' : 'registros'}
            {selectedDayKey ? ` · ${selectedDayKey}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSmsModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 text-[11px] font-bold text-[#38BDF8] flex items-center gap-1 hover:bg-[#38BDF8]/25 transition-colors"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            SMS / PM
          </button>

          <div className="flex bg-[#111827] border border-[#1F2937] rounded-xl p-0.5">
            <button
              onClick={() => {
                setViewMode('list');
                setSelectedDayKey(null);
              }}
              aria-label="Vista de lista"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#10B981]/20 text-[#34D399]'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              aria-label="Vista de calendario"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-[#10B981]/20 text-[#34D399]'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              <CalendarIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <SectionGuideBanner
        sectionId="movimientos"
        title="Historial, Buscador y Calendario"
        description="Consulta cada ingreso, egreso o cambio de divisas. Puedes filtrar por banco, categoría o moneda, cambiar a vista Calendario o pegar comprobantes SMS."
        steps={[
          'Usa el buscador o los 3 filtros para ubicar pagos por banco, moneda o categoría.',
          'Toca el ícono de Calendario arriba a la derecha para ver cuánto gastaste cada día del mes.',
          'Toca "SMS / PM" para pegar un comprobante de Pago Móvil (BNC, BDV, Mercantil, Banesco).',
        ]}
      />

      {/* Real-time Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar comercio, nota, referencia o categoría..."
          className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] pl-9 pr-9 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F9FAFB]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 3-Column Filter Strip: Account | Category | Currency */}
      <div className="grid grid-cols-3 gap-2">
        <select
          value={accountFilter}
          onChange={(e) => setAccountFilter(e.target.value)}
          className="rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-2 text-[11px] text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
        >
          <option value="ALL">Cuentas: Todas</option>
          {accounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-2 text-[11px] text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
        >
          <option value="ALL">Categoría: Todas</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={currencyFilter}
          onChange={(e) =>
            setCurrencyFilter(e.target.value as 'ALL' | CurrencyCode)
          }
          className="rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-2 text-[11px] text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
        >
          <option value="ALL">Moneda: Todas</option>
          <option value="VES">Bs (VES)</option>
          <option value="USD">USD</option>
          <option value="USDT">USDT</option>
          <option value="EUR">EUR</option>
        </select>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <button
            onClick={clearFilters}
            className="text-[11px] text-[#38BDF8] hover:underline"
          >
            Limpiar filtros activos
          </button>
        </div>
      )}

      {/* Interactive Calendar Grid */}
      {viewMode === 'calendar' && (
        <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <button
              onClick={prevMonth}
              className="w-8 h-8 rounded-xl bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF] hover:text-[#F9FAFB]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-[#F9FAFB]">
              {MONTH_NAMES[calMonth]} {calYear}
            </span>
            <button
              onClick={nextMonth}
              className="w-8 h-8 rounded-xl bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF] hover:text-[#F9FAFB]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="text-[10px] font-semibold text-[#9CA3AF] py-1"
              >
                {wd}
              </span>
            ))}

            {Array.from({ length: leadingEmpty }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-11" />
            ))}

            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const key = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayTxs = byDayMap.get(key) ?? [];
              const hasIncome = dayTxs.some((t) => t.type === 'income');
              const hasExpense = dayTxs.some((t) => t.type === 'expense');
              const hasTransfer = dayTxs.some((t) => t.type === 'transfer');
              const isSelected = selectedDayKey === key;
              const isToday = todayKey === key;

              const dayExpenseUsd = dayTxs
                .filter((t) => t.type === 'expense')
                .reduce((s, t) => s + t.amountUsdEquivalent, 0);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setSelectedDayKey((prev) => (prev === key ? null : key))
                  }
                  className={`h-12 rounded-xl border flex flex-col items-center justify-between py-1 px-0.5 transition-all ${
                    isSelected
                      ? 'bg-[#10B981]/20 border-[#10B981] text-[#F9FAFB]'
                      : isToday
                        ? 'bg-[#090D16] border-[#38BDF8]/60 text-[#F9FAFB]'
                        : 'bg-[#090D16]/60 border-[#1F2937]/60 text-[#9CA3AF] hover:border-[#1F2937]'
                  }`}
                >
                  <span className="text-[11px] font-bold leading-none">
                    {day}
                  </span>

                  {dayExpenseUsd > 0 ? (
                    <span className="text-[8px] font-mono text-[#F87171] leading-none truncate max-w-full">
                      -${Math.round(dayExpenseUsd)}
                    </span>
                  ) : (
                    <span className="h-2" />
                  )}

                  <div className="flex items-center gap-0.5 h-1.5">
                    {hasIncome && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                    )}
                    {hasExpense && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F87171]" />
                    )}
                    {hasTransfer && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedDayKey && (
            <div className="flex items-center justify-between pt-2 border-t border-[#1F2937] text-xs">
              <span className="text-[#9CA3AF]">
                Filtrando día: <strong className="text-[#F9FAFB]">{selectedDayKey}</strong>
              </span>
              <button
                onClick={() => setSelectedDayKey(null)}
                className="text-[11px] text-[#38BDF8] hover:underline"
              >
                Ver todo el mes
              </button>
            </div>
          )}
        </section>
      )}

      {/* Transactions List */}
      <div className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4">
        {visibleList.length === 0 ? (
          <p className="text-center text-xs text-[#9CA3AF] py-8">
            No hay movimientos para mostrar en este período o filtro.
          </p>
        ) : (
          <ul className="divide-y divide-[#1F2937]/70">
            {visibleList.map((tx) => {
              const acc = accounts.find((a) => a.id === tx.accountId);
              const toAcc = accounts.find((a) => a.id === tx.toAccountId);
              const cat = categories.find((c) => c.id === tx.categoryId);
              const sub = cat?.subcategories.find(
                (s) => s.id === tx.subcategoryId
              );
              const goal = savingsGoals.find((g) => g.id === tx.goalId);

              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';

              return (
                <li
                  key={tx.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border border-[#1F2937] ${
                        isTransfer
                          ? 'bg-[#38BDF8]/10 text-[#38BDF8]'
                          : isIncome
                            ? 'bg-[#34D399]/10 text-[#34D399]'
                            : 'bg-[#F87171]/10 text-[#F87171]'
                      }`}
                    >
                      {isTransfer ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F9FAFB] truncate">
                        {tx.note || cat?.name || 'Movimiento'}
                      </p>
                      <div className="flex flex-wrap items-center gap-1 text-[11px] text-[#9CA3AF] mt-0.5">
                        <span>
                          {isTransfer
                            ? `${acc?.name ?? 'Origen'} → ${toAcc?.name ?? 'Destino'}`
                            : `${cat?.name ?? 'General'}${sub ? ` (${sub.name})` : ''} · ${acc?.name ?? 'Cuenta'}`}
                        </span>
                        <span>· {formatShortDate(tx.date)}</span>

                        {tx.paymentMethod && (
                          <span className="px-1.5 py-0.2 rounded bg-[#1F2937] text-[#F9FAFB] text-[10px] font-medium">
                            {tx.paymentMethod}
                          </span>
                        )}
                        {tx.source === 'voice' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#10B981]/15 text-[#34D399] text-[10px] font-semibold">
                            Voz
                          </span>
                        )}
                        {tx.source === 'cashea' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#FBBF24]/15 text-[#FBBF24] text-[10px] font-semibold">
                            Cashea
                          </span>
                        )}
                        {tx.source === 'sms_parser' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#38BDF8]/15 text-[#38BDF8] text-[10px] font-semibold">
                            SMS
                          </span>
                        )}
                        {tx.source === 'bank_sync' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#38BDF8]/15 text-[#38BDF8] text-[10px] font-semibold">
                            BNC
                          </span>
                        )}
                        {goal && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-[#10B981]/15 text-[#34D399] text-[10px] font-semibold">
                            <Target className="w-2.5 h-2.5" />
                            {goal.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold font-mono ${
                        isTransfer
                          ? 'text-[#38BDF8]'
                          : isIncome
                            ? 'text-[#34D399]'
                            : 'text-[#F87171]'
                      }`}
                    >
                      {isTransfer ? '⇄ ' : isIncome ? '+' : '-'}
                      {formatCurrency(tx.amountOriginal, tx.currencyOriginal)}
                    </p>
                    {tx.currencyOriginal !== 'USD' && (
                      <p className="text-[10px] font-mono text-[#9CA3AF]">
                        ≈ {formatCurrency(tx.amountUsdEquivalent, 'USD')}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
