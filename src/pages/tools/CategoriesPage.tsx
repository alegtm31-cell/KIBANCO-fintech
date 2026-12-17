import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { TAB_BACK_LABELS } from '../../types/finance';
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

const COLOR_PALETTE = [
  '#10B981',
  '#38BDF8',
  '#FBBF24',
  '#F472B6',
  '#A78BFA',
  '#FB7185',
  '#2DD4BF',
  '#60A5FA',
];

export const CategoriesPage: React.FC = () => {
  const {
    categories,
    paymentMethods,
    activeTab,
    closeSubView,
    addCategory,
    updateCategory,
    deleteCategory,
    addSubcategory,
    removeSubcategory,
    addPaymentMethod,
    removePaymentMethod,
  } = useFinanceStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'expense' | 'income'>('expense');
  const [isCreating, setIsCreating] = useState(false);

  // New Category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0]);
  const [newCatSubs, setNewCatSubs] = useState('');

  // Edit category inline
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');

  // Add subcategory inline
  const [subInputs, setSubInputs] = useState<Record<string, string>>({});

  // Payment methods
  const [newPayMethod, setNewPayMethod] = useState('');

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      if (c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.subcategories.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [categories, typeFilter, search]);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory({
      name: newCatName,
      type: typeFilter,
      color: newCatColor,
      subcategories: newCatSubs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setNewCatName('');
    setNewCatSubs('');
    setIsCreating(false);
  };

  const handleAddSub = (e: React.FormEvent, catId: string) => {
    e.preventDefault();
    const val = subInputs[catId]?.trim();
    if (!val) return;
    addSubcategory(catId, val);
    setSubInputs((prev) => ({ ...prev, [catId]: '' }));
  };

  const handleAddPayMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPayMethod.trim()) return;
    addPaymentMethod(newPayMethod);
    setNewPayMethod('');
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
          Categorías y Pagos
        </h1>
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
              <Plus className="w-3.5 h-3.5" /> Nueva
            </>
          )}
        </button>
      </div>

      <SectionGuideBanner
        sectionId="categorias"
        title="Personaliza tus categorías y tipos de pago"
        description="Edita cualquier categoría, añade subcategorías específicas (ej. Delivery, Gasolina, Farmacia) o crea tus propios medios de pago."
        steps={[
          'Usa el buscador para encontrar rápido cualquier categoría o subcategoría.',
          'Toca ✎ para renombrar una categoría o + para añadir subcategorías.',
          'Abajo puedes personalizar tus formas de pago (Pago Móvil, Zelle, Biopago, etc.).',
        ]}
      />

      {/* Search + Expense/Income Switch */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[#526480] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar categoría o subcategoría (ej. farmacia, delivery)..."
            className="w-full rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] pl-9 pr-3 py-2.5 text-xs text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[#FFFFFF] p-1 rounded-2xl border border-[#DCE4F0]">
          <button
            type="button"
            onClick={() => setTypeFilter('expense')}
            className={`py-2 rounded-xl text-xs font-bold transition-colors ${
              typeFilter === 'expense'
                ? 'bg-[#FBECEC] text-[#9E3B3B]'
                : 'text-[#526480]'
            }`}
          >
            Egresos ({categories.filter((c) => c.type === 'expense').length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('income')}
            className={`py-2 rounded-xl text-xs font-bold transition-colors ${
              typeFilter === 'income'
                ? 'bg-[#E7F4F0] text-[#1F6E58]'
                : 'text-[#526480]'
            }`}
          >
            Ingresos ({categories.filter((c) => c.type === 'income').length})
          </button>
        </div>
      </div>

      {/* New Category Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateCategory}
          className="rounded-2xl bg-[#FFFFFF] border border-[#C7D5EB] p-4 space-y-3"
        >
          <p className="text-xs font-bold text-[#162235]">
            Nueva categoría de {typeFilter === 'expense' ? 'egreso' : 'ingreso'}
          </p>

          <input
            type="text"
            required
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nombre (ej. Vehículo, Emprendimiento, Suscripciones...)"
            className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
          />

          <input
            type="text"
            value={newCatSubs}
            onChange={(e) => setNewCatSubs(e.target.value)}
            placeholder="Subcategorías separadas por coma (ej. Aceite, Cauchos, Seguro)"
            className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
          />

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[#526480]">Color:</span>
            <div className="flex gap-1.5 flex-wrap">
              {COLOR_PALETTE.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setNewCatColor(col)}
                  className={`w-6 h-6 rounded-full border-2 ${
                    newCatColor === col ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Crear Categoría
          </button>
        </form>
      )}

      {/* Editable Category Cards */}
      <div className="space-y-3">
        {filteredCategories.map((cat) => {
          const isEditing = editingCatId === cat.id;

          return (
            <div
              key={cat.id}
              className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                {isEditing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (editCatName.trim()) {
                        updateCategory(cat.id, { name: editCatName.trim() });
                      }
                      setEditingCatId(null);
                    }}
                    className="flex-1 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editCatName}
                      onChange={(e) => setEditCatName(e.target.value)}
                      className="flex-1 rounded-xl bg-[#F4F7FB] border border-[#30476B] px-2.5 py-1.5 text-xs text-[#162235]"
                    />
                    <button
                      type="submit"
                      className="p-1.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <h3 className="text-xs font-extrabold text-[#162235] truncate">
                      {cat.name}
                    </h3>
                    <span className="text-[10px] text-[#526480]">
                      ({cat.subcategories.length})
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setEditCatName(cat.name);
                    }}
                    className="p-1.5 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] text-[#526480] hover:text-[#30476B]"
                    title="Editar nombre"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="p-1.5 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] text-[#526480] hover:text-[#9E3B3B]"
                    title="Eliminar categoría"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Subcategory Pills */}
              <div className="flex flex-wrap gap-1.5">
                {cat.subcategories.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F4F7FB] border border-[#DCE4F0] text-[11px] text-[#162235]"
                  >
                    <Tag className="w-2.5 h-2.5 text-[#30476B]" />
                    <span>{sub.name}</span>
                    <button
                      type="button"
                      onClick={() => removeSubcategory(cat.id, sub.id)}
                      className="text-[#526480] hover:text-[#9E3B3B]"
                      aria-label={`Eliminar subcategoría ${sub.name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              {/* Add Subcategory Row */}
              <form
                onSubmit={(e) => handleAddSub(e, cat.id)}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={subInputs[cat.id] ?? ''}
                  onChange={(e) =>
                    setSubInputs((prev) => ({
                      ...prev,
                      [cat.id]: e.target.value,
                    }))
                  }
                  placeholder="+ Agregar subcategoría..."
                  className="flex-1 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-1.5 text-[11px] text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#C7D5EB] text-[#1F6E58] text-[11px] font-bold"
                >
                  Añadir
                </button>
              </form>
            </div>
          );
        })}
      </div>

      {/* Customizable Payment Methods */}
      <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#6B5830]" />
          <div>
            <h2 className="text-sm font-bold text-[#162235]">
              Formas / Tipos de Pago Personalizables
            </h2>
            <p className="text-[11px] text-[#526480]">
              Aparecen al registrar cualquier ingreso o egreso
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {paymentMethods.map((pm) => (
            <span
              key={pm}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F4F7FB] border border-[#DCE4F0] text-[11px] text-[#162235]"
            >
              <span>{pm}</span>
              <button
                type="button"
                onClick={() => removePaymentMethod(pm)}
                className="text-[#526480] hover:text-[#9E3B3B]"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>

        <form onSubmit={handleAddPayMethod} className="flex gap-2">
          <input
            type="text"
            value={newPayMethod}
            onChange={(e) => setNewPayMethod(e.target.value)}
            placeholder="Ej. Cripto P2P, Tarjeta Internacional, Efectivo EUR..."
            className="flex-1 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-xs font-extrabold"
          >
            Agregar
          </button>
        </form>
      </section>
    </div>
  );
};
