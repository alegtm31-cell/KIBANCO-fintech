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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] hover:text-[#F9FAFB]"
        >
          <ArrowLeft className="w-4 h-4" />
          Herramientas
        </button>
        <h1 className="text-sm font-bold text-[#F9FAFB]">
          Categorías y Pagos
        </h1>
        <button
          onClick={() => setIsCreating((v) => !v)}
          className="px-2.5 py-1.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 text-xs font-bold text-[#34D399] flex items-center gap-1"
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
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar categoría o subcategoría (ej. farmacia, delivery)..."
            className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] pl-9 pr-3 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[#111827] p-1 rounded-2xl border border-[#1F2937]">
          <button
            type="button"
            onClick={() => setTypeFilter('expense')}
            className={`py-2 rounded-xl text-xs font-bold transition-colors ${
              typeFilter === 'expense'
                ? 'bg-[#F87171]/20 text-[#F87171]'
                : 'text-[#9CA3AF]'
            }`}
          >
            Egresos ({categories.filter((c) => c.type === 'expense').length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('income')}
            className={`py-2 rounded-xl text-xs font-bold transition-colors ${
              typeFilter === 'income'
                ? 'bg-[#34D399]/20 text-[#34D399]'
                : 'text-[#9CA3AF]'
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
          className="rounded-3xl bg-[#111827] border border-[#10B981]/40 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-[#F9FAFB]">
            Nueva categoría de {typeFilter === 'expense' ? 'egreso' : 'ingreso'}
          </p>

          <input
            type="text"
            required
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nombre (ej. Vehículo, Emprendimiento, Suscripciones...)"
            className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB]"
          />

          <input
            type="text"
            value={newCatSubs}
            onChange={(e) => setNewCatSubs(e.target.value)}
            placeholder="Subcategorías separadas por coma (ej. Aceite, Cauchos, Seguro)"
            className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB]"
          />

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[#9CA3AF]">Color:</span>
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
            className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#090D16] text-xs font-extrabold flex items-center justify-center gap-1.5"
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
              className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3"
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
                      className="flex-1 rounded-xl bg-[#090D16] border border-[#38BDF8] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                    />
                    <button
                      type="submit"
                      className="p-1.5 rounded-xl bg-[#10B981] text-[#090D16]"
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
                    <h3 className="text-xs font-extrabold text-[#F9FAFB] truncate">
                      {cat.name}
                    </h3>
                    <span className="text-[10px] text-[#9CA3AF]">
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
                    className="p-1.5 rounded-lg bg-[#090D16] border border-[#1F2937] text-[#9CA3AF] hover:text-[#38BDF8]"
                    title="Editar nombre"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="p-1.5 rounded-lg bg-[#090D16] border border-[#1F2937] text-[#9CA3AF] hover:text-[#F87171]"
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#090D16] border border-[#1F2937] text-[11px] text-[#F9FAFB]"
                  >
                    <Tag className="w-2.5 h-2.5 text-[#38BDF8]" />
                    <span>{sub.name}</span>
                    <button
                      type="button"
                      onClick={() => removeSubcategory(cat.id, sub.id)}
                      className="text-[#9CA3AF] hover:text-[#F87171]"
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
                  className="flex-1 rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-1.5 text-[11px] text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-[#090D16] border border-[#10B981]/40 text-[#34D399] text-[11px] font-bold"
                >
                  Añadir
                </button>
              </form>
            </div>
          );
        })}
      </div>

      {/* Customizable Payment Methods */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#FBBF24]" />
          <div>
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Formas / Tipos de Pago Personalizables
            </h2>
            <p className="text-[11px] text-[#9CA3AF]">
              Aparecen al registrar cualquier ingreso o egreso
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {paymentMethods.map((pm) => (
            <span
              key={pm}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#090D16] border border-[#1F2937] text-[11px] text-[#F9FAFB]"
            >
              <span>{pm}</span>
              <button
                type="button"
                onClick={() => removePaymentMethod(pm)}
                className="text-[#9CA3AF] hover:text-[#F87171]"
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
            className="flex-1 rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#FBBF24] text-[#090D16] text-xs font-extrabold"
          >
            Agregar
          </button>
        </form>
      </section>
    </div>
  );
};
