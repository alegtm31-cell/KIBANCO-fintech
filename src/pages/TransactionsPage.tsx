import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Search } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatCurrency } from '../utils/currency';
import { formatShortDate } from '../utils/quincena';

export const TransactionsPage: React.FC = () => {
  const { transactions, accounts, categories } = useFinanceStore();
  const [query, setQuery] = useState('');
  const [accountFilter, setAccountFilter] = useState('ALL');

  const filtered = transactions.filter((tx) => {
    if (accountFilter !== 'ALL' && tx.accountId !== accountFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    const catName =
      categories.find((c) => c.id === tx.categoryId)?.name.toLowerCase() ?? '';
    const accName =
      accounts.find((a) => a.id === tx.accountId)?.name.toLowerCase() ?? '';
    return (
      tx.note.toLowerCase().includes(q) ||
      catName.includes(q) ||
      accName.includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-[#F9FAFB]">Movimientos</h1>
        <span className="text-xs text-[#9CA3AF] font-mono">
          {filtered.length} registros
        </span>
      </div>

      {/* Real-time Search + Account Filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar nota, categoría o cuenta..."
            className="w-full rounded-xl bg-[#111827] border border-[#1F2937] pl-9 pr-3 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />
        </div>
        <select
          value={accountFilter}
          onChange={(e) => setAccountFilter(e.target.value)}
          className="rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-2.5 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
        >
          <option value="ALL">Todas</option>
          {accounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.name}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4">
        {filtered.length === 0 ? (
          <p className="text-center text-xs text-[#9CA3AF] py-8">
            No se encontraron movimientos con esos filtros.
          </p>
        ) : (
          <ul className="divide-y divide-[#1F2937]/70">
            {filtered.map((tx) => {
              const acc = accounts.find((a) => a.id === tx.accountId);
              const cat = categories.find((c) => c.id === tx.categoryId);
              const isIncome = tx.type === 'income';
              return (
                <li
                  key={tx.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border border-[#1F2937] ${
                        isIncome
                          ? 'bg-[#34D399]/10 text-[#34D399]'
                          : 'bg-[#F87171]/10 text-[#F87171]'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F9FAFB] truncate">
                        {tx.note || cat?.name || 'Movimiento'}
                      </p>
                      <p className="text-[11px] text-[#9CA3AF] truncate">
                        {cat?.name ?? 'Sin categoría'} · {acc?.name ?? 'Cuenta'} ·{' '}
                        {formatShortDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold font-mono ${
                        isIncome ? 'text-[#34D399]' : 'text-[#F87171]'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amountOriginal, tx.currencyOriginal)}
                    </p>
                    <p className="text-[10px] font-mono text-[#9CA3AF]">
                      ≈ {formatCurrency(tx.amountUsdEquivalent, 'USD')}
                    </p>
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
