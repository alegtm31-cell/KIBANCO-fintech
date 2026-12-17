import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  CheckSquare,
  Plus,
  ShoppingCart,
  Square,
  Trash2,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { TAB_BACK_LABELS } from '../../types/finance';
import { convertUsdToVes, formatCurrency } from '../../utils/currency';
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

const SHORT_MONTHS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export const ShoppingListsPage: React.FC = () => {
  const {
    shoppingLists,
    transactions,
    accounts,
    rates,
    activeTab,
    closeSubView,
    createShoppingList,
    deleteShoppingList,
    addShoppingListItem,
    toggleShoppingListItem,
    removeShoppingListItem,
    checkoutCheckedShoppingItems,
  } = useFinanceStore();

  const [newListTitle, setNewListTitle] = useState('');
  const [itemInputs, setItemInputs] = useState<
    Record<string, { name: string; amount: string; currency: 'USD' | 'VES' }>
  >({});
  const [checkoutAccId, setCheckoutAccId] = useState(accounts[0]?.id ?? '');

  // Build 5-month historical "Egresos de Mercado" chart data
  const marketHistoryData = useMemo(() => {
    const now = new Date();
    const buckets: { key: string; label: string; usd: number }[] = [];

    for (let offset = 4; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({
        key,
        label: `${SHORT_MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
        usd: 0,
      });
    }

    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      const isMarket =
        tx.subcategoryId === 'sub-mercado' ||
        (tx.categoryId === 'cat-alimentacion' &&
          /(mercado|supermercado|automercado|abasto|compras)/i.test(tx.note));
      if (!isMarket) continue;

      const mKey = tx.date.slice(0, 7);
      const bucket = buckets.find((b) => b.key === mKey);
      if (bucket) {
        bucket.usd = Number((bucket.usd + tx.amountUsdEquivalent).toFixed(2));
      }
    }

    return buckets;
  }, [transactions]);

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    createShoppingList(newListTitle);
    setNewListTitle('');
  };

  const handleAddItem = (e: React.FormEvent, listId: string) => {
    e.preventDefault();
    const entry = itemInputs[listId];
    if (!entry) return;
    const num = Number.parseFloat(entry.amount);
    if (!entry.name.trim() || !Number.isFinite(num) || num <= 0) return;

    addShoppingListItem(listId, entry.name, num, entry.currency);
    setItemInputs((prev) => ({
      ...prev,
      [listId]: { name: '', amount: '', currency: entry.currency },
    }));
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
        <h1 className="text-sm font-bold text-[#162235]">Lista de Compras</h1>
        <span className="text-xs text-[#526480]">
          {shoppingLists.length} {shoppingLists.length === 1 ? 'lista' : 'listas'}
        </span>
      </div>

      {/* Historical Monthly Market Chart */}
      <SectionGuideBanner
        sectionId="compras"
        title="Listas de Compras e Histórico de Mercado"
        description="Organiza tus compras del súper con precios estimados en USD o Bs y convierte los ítems marcados en un gasto real al pasar por caja."
        steps={[
          'Crea una lista (ej. Mercado quincenal) y agrega productos con su precio estimado.',
          'Marca las casillas de lo que vas metiendo al carrito para ver el total en tiempo real.',
          'Al pagar, toca "Liquidar marcados" para registrar el gasto automáticamente en tu cuenta.',
        ]}
      />

      <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#162235]">
              Egresos de Mercado · Histórico Mensual
            </h2>
            <p className="text-[11px] text-[#526480]">
              Evolución de compras de supermercado (USD)
            </p>
          </div>
          <ShoppingCart className="w-4 h-4 text-[#30476B]" />
        </div>

        <div className="h-36 w-full pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={marketHistoryData}
              margin={{ top: 6, right: 4, left: -22, bottom: 0 }}
            >
              <XAxis
                dataKey="label"
                tick={{ fill: '#526480', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#526480', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#EDF2F8', opacity: 0.35 }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#DCE4F0',
                  borderRadius: '12px',
                  fontSize: '11px',
                  color: '#162235',
                }}
                formatter={(val: number) => [
                  formatCurrency(val, 'USD'),
                  'Mercado',
                ]}
              />
              <Bar dataKey="usd" fill="#30476B" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* New Checklist Creator */}
      <form onSubmit={handleCreateList} className="flex gap-2">
        <input
          type="text"
          value={newListTitle}
          onChange={(e) => setNewListTitle(e.target.value)}
          placeholder="Nueva lista (ej. Mercado Fin de Semana, Farmacia...)"
          className="flex-1 rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] px-3.5 py-2.5 text-xs text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
        />
        <button
          type="submit"
          className="min-h-[44px] px-4 rounded-2xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Crear
        </button>
      </form>

      {/* Interactive Checklists */}
      <div className="space-y-3.5">
        {shoppingLists.map((list) => {
          const totalUsd = list.items.reduce((s, i) => s + i.estimatedUsd, 0);
          const checkedUsd = list.items
            .filter((i) => i.checked)
            .reduce((s, i) => s + i.estimatedUsd, 0);
          const checkedVes = convertUsdToVes(
            checkedUsd,
            rates,
            rates.activeRateMode
          );
          const draft = itemInputs[list.id] ?? {
            name: '',
            amount: '',
            currency: 'USD' as const,
          };

          return (
            <section
              key={list.id}
              className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#162235]">
                    {list.title}
                  </h3>
                  <p className="text-[11px] text-[#526480]">
                    En carrito:{' '}
                    <strong className="tabular-nums text-[#1F6E58]">
                      {formatCurrency(checkedUsd, 'USD')}
                    </strong>{' '}
                    (≈ {formatCurrency(checkedVes, 'VES', true)}) · Total est.{' '}
                    {formatCurrency(totalUsd, 'USD')}
                  </p>
                </div>
                <button
                  onClick={() => deleteShoppingList(list.id)}
                  className="p-1.5 text-[#526480] hover:text-[#9E3B3B]"
                  title="Eliminar lista"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Checklist Items */}
              <ul className="space-y-1.5">
                {list.items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleShoppingListItem(list.id, item.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      {item.checked ? (
                        <CheckSquare className="w-4 h-4 text-[#30476B] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#526480] shrink-0" />
                      )}
                      <span
                        className={`text-xs truncate ${item.checked
                          ? 'line-through text-[#526480]'
                          : 'text-[#162235] font-medium'
                          }`}
                      >
                        {item.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs tabular-nums text-[#30476B]">
                        {formatCurrency(item.estimatedUsd, 'USD')}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeShoppingListItem(list.id, item.id)}
                        className="text-[#526480] hover:text-[#9E3B3B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Add Item Row */}
              <form
                onSubmit={(e) => handleAddItem(e, list.id)}
                className="grid grid-cols-12 gap-1.5"
              >
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) =>
                    setItemInputs((prev) => ({
                      ...prev,
                      [list.id]: { ...draft, name: e.target.value },
                    }))
                  }
                  placeholder="Producto..."
                  className="col-span-5 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1.5 text-xs text-[#162235]"
                />
                <input
                  type="number"
                  step="0.01"
                  value={draft.amount}
                  onChange={(e) =>
                    setItemInputs((prev) => ({
                      ...prev,
                      [list.id]: { ...draft, amount: e.target.value },
                    }))
                  }
                  placeholder="Precio"
                  className="col-span-3 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-1.5 text-xs tabular-nums text-[#162235]"
                />
                <select
                  value={draft.currency}
                  onChange={(e) =>
                    setItemInputs((prev) => ({
                      ...prev,
                      [list.id]: {
                        ...draft,
                        currency: e.target.value as 'USD' | 'VES',
                      },
                    }))
                  }
                  className="col-span-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-1.5 py-1.5 text-[11px] text-[#162235]"
                >
                  <option value="USD">USD</option>
                  <option value="VES">Bs</option>
                </select>
                <button
                  type="submit"
                  className="col-span-2 min-h-[42px] rounded-xl bg-[#30476B] hover:bg-[#243754] text-white flex items-center justify-center"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </form>

              {/* 1-Tap Market Checkout */}
              {checkedUsd > 0 && (
                <div className="pt-2 border-t border-[#DCE4F0] flex items-center gap-2">
                  <select
                    value={checkoutAccId}
                    onChange={(e) => setCheckoutAccId(e.target.value)}
                    className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-2 text-[11px] text-[#162235]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      checkoutCheckedShoppingItems(list.id, checkoutAccId)
                    }
                    className="flex-1 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold hover:brightness-110"
                  >
                    Registrar compra ({formatCurrency(checkedUsd, 'USD')})
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
