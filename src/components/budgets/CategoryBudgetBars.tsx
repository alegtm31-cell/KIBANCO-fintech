import React, { useState } from 'react';
import { Check, Pencil, SlidersHorizontal } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency } from '../../utils/currency';
import { getQuincenaWindowByKey } from '../../utils/quincena';

interface CategoryBudgetBarsProps {
  quincenaKey: string;
}

export const CategoryBudgetBars: React.FC<CategoryBudgetBarsProps> = ({
  quincenaKey,
}) => {
  const {
    categories,
    transactions,
    budgets,
    setCategoryBudgetAllocation,
  } = useFinanceStore();

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const win = getQuincenaWindowByKey(quincenaKey);
  const allocations = budgets[quincenaKey]?.allocations ?? {};
  const expenseCategories = categories.filter((c) => c.type === 'expense');

  // Aggregate spending per category in this quincenaKey
  const spentByCategory = transactions
    .filter((tx) => tx.type === 'expense' && tx.quincenaKey === quincenaKey)
    .reduce<Record<string, number>>((acc, tx) => {
      const cid = tx.categoryId ?? 'uncategorized';
      acc[cid] = (acc[cid] ?? 0) + tx.amountUsdEquivalent;
      return acc;
    }, {});

  const startEditing = (catId: string, currentLimit: number) => {
    setEditingCatId(catId);
    setEditValue(currentLimit > 0 ? String(currentLimit) : '');
  };

  const saveEdit = (catId: string) => {
    const parsed = Number.parseFloat(editValue);
    setCategoryBudgetAllocation(
      quincenaKey,
      catId,
      Number.isFinite(parsed) && parsed > 0 ? parsed : 0
    );
    setEditingCatId(null);
  };

  return (
    <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#38BDF8]" />
          <div>
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Semáforo por Categoría
            </h2>
            <p className="text-[11px] text-[#9CA3AF]">
              % gastado vs. {win.elapsedPct.toFixed(0)}% de días transcurridos
            </p>
          </div>
        </div>
        <span className="text-[10px] text-[#9CA3AF]">Toca ✎ para tope</span>
      </div>

      <div className="space-y-3">
        {expenseCategories.map((cat) => {
          const limitUsd = allocations[cat.id] ?? 0;
          const spentUsd = spentByCategory[cat.id] ?? 0;
          const hasBudget = limitUsd > 0;
          const spentPct = hasBudget ? (spentUsd / limitUsd) * 100 : 0;

          // Dynamic semaphore comparing spentPct vs win.elapsedPct
          let barColor = '#10B981'; // Emerald (healthy pace)
          let statusLabel = 'A buen ritmo';
          let textBadgeColor = 'text-[#34D399]';

          if (!hasBudget) {
            barColor = spentUsd > 0 ? '#38BDF8' : '#1F2937';
            statusLabel = spentUsd > 0 ? 'Gasto libre' : 'Sin tope';
            textBadgeColor = 'text-[#9CA3AF]';
          } else if (spentPct >= 100) {
            barColor = '#F87171';
            statusLabel = 'Excedido';
            textBadgeColor = 'text-[#F87171]';
          } else if (spentPct > win.elapsedPct + 5) {
            barColor = '#FBBF24';
            statusLabel = 'Acelerado';
            textBadgeColor = 'text-[#FBBF24]';
          }

          const isEditing = editingCatId === cat.id;

          return (
            <div
              key={cat.id}
              className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-xs font-semibold text-[#F9FAFB] truncate">
                    {cat.name}
                  </span>
                  <span className={`text-[10px] font-semibold ${textBadgeColor}`}>
                    · {statusLabel}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveEdit(cat.id);
                      }}
                      className="flex items-center gap-1"
                    >
                      <input
                        type="number"
                        step="1"
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        placeholder="USD"
                        className="w-16 rounded-lg bg-[#111827] border border-[#38BDF8] px-2 py-1 text-xs font-mono text-[#F9FAFB] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="p-1 rounded-lg bg-[#10B981] text-[#090D16]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="text-xs font-mono text-[#F9FAFB]">
                        {formatCurrency(spentUsd, 'USD')}
                        {hasBudget && (
                          <span className="text-[#9CA3AF]">
                            {' '}
                            / {formatCurrency(limitUsd, 'USD')}
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditing(cat.id, limitUsd)}
                        aria-label={`Editar presupuesto de ${cat.name}`}
                        className="p-1 rounded-lg bg-[#111827] border border-[#1F2937] text-[#9CA3AF] hover:text-[#38BDF8]"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Semaphore Progress Bar + Elapsed Time Benchmark Marker */}
              <div className="relative h-2 rounded-full bg-[#111827] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${
                      hasBudget
                        ? Math.min(100, spentPct)
                        : spentUsd > 0
                          ? 100
                          : 0
                    }%`,
                    backgroundColor: barColor,
                  }}
                />
                {hasBudget && win.elapsedPct > 0 && win.elapsedPct < 100 && (
                  <div
                    title={`Referencia de tiempo transcurrido (${win.elapsedPct.toFixed(0)}%)`}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#F9FAFB]/80"
                    style={{ left: `${win.elapsedPct}%` }}
                  />
                )}
              </div>

              {hasBudget && (
                <div className="flex justify-between text-[10px] text-[#9CA3AF] font-mono">
                  <span>{spentPct.toFixed(0)}% consumido</span>
                  <span>
                    {limitUsd - spentUsd >= 0
                      ? `Quedan ${formatCurrency(limitUsd - spentUsd, 'USD')}`
                      : `Exceso ${formatCurrency(spentUsd - limitUsd, 'USD')}`}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
