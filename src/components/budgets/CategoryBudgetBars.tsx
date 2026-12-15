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
  const { categories, transactions, budgets, setCategoryBudgetAllocation } =
    useFinanceStore();

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const win = getQuincenaWindowByKey(quincenaKey);
  const allocations = budgets[quincenaKey]?.allocations ?? {};
  const expenseCategories = categories.filter((c) => c.type === 'expense');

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
    <section className="kb-card rounded-2xl p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#30476B]" />
          <div>
            <h2 className="text-sm font-bold text-[#162235]">
              Control por Categoría
            </h2>
            <p className="text-xs text-[#526480] tabular-nums">
              % consumido vs. {win.elapsedPct.toFixed(0)}% del período
            </p>
          </div>
        </div>
        <span className="text-[11px] text-[#788BAB]">Toca ✎ para tope</span>
      </div>

      <div className="divide-y divide-[#EDF2F8]">
        {expenseCategories.map((cat) => {
          const limitUsd = allocations[cat.id] ?? 0;
          const spentUsd = spentByCategory[cat.id] ?? 0;
          const hasBudget = limitUsd > 0;
          const spentPct = hasBudget ? (spentUsd / limitUsd) * 100 : 0;

          // Semantic percentage color rules
          let barColor = '#30476B';
          let statusLabel = 'En ritmo';
          let badgeClass = 'bg-[#E7F4F0] text-[#1F6E58] border-[#C2E2D8]';

          if (!hasBudget) {
            barColor = spentUsd > 0 ? '#788BAB' : '#DCE4F0';
            statusLabel = spentUsd > 0 ? 'Sin tope' : '—';
            badgeClass = 'bg-[#EDF2F8] text-[#526480] border-[#DCE4F0]';
          } else if (spentPct >= 100) {
            barColor = '#9E3B3B';
            statusLabel = 'Excedido';
            badgeClass = 'bg-[#FBECEC] text-[#9E3B3B] border-[#ECCACA]';
          } else if (spentPct > win.elapsedPct + 5) {
            barColor = '#6B5830';
            statusLabel = 'Acelerado';
            badgeClass = 'bg-[#F5F0E5] text-[#6B5830] border-[#C0B296]';
          } else {
            barColor = '#1F6E58';
          }

          const isEditing = editingCatId === cat.id;

          return (
            <div key={cat.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-[#162235] truncate">
                    {cat.name}
                  </span>
                  {hasBudget && (
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${badgeClass}`}
                    >
                      {statusLabel}
                    </span>
                  )}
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
                        className="w-16 rounded-lg bg-[#F4F7FB] border border-[#30476B] px-2 py-1 text-xs tabular-nums text-[#162235] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="p-1 rounded-lg bg-[#30476B] text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="text-xs font-semibold tabular-nums text-[#162235]">
                        {formatCurrency(spentUsd, 'USD')}
                        {hasBudget && (
                          <span className="text-[#788BAB] font-normal">
                            {' '}
                            / {formatCurrency(limitUsd, 'USD')}
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditing(cat.id, limitUsd)}
                        aria-label={`Editar presupuesto de ${cat.name}`}
                        className="p-1 rounded-lg text-[#788BAB] hover:text-[#30476B] hover:bg-[#EDF2F8]"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="relative h-2 rounded-full bg-[#EDF2F8] overflow-hidden">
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
                    title={`Avance del período (${win.elapsedPct.toFixed(0)}%)`}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#30476B]"
                    style={{ left: `${win.elapsedPct}%` }}
                  />
                )}
              </div>

              {hasBudget && (
                <div className="flex justify-between text-[11px] text-[#526480] tabular-nums">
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
