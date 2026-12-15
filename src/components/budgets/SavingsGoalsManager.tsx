import React, { useState } from 'react';
import {
  CalendarPlus,
  Check,
  Gift,
  PartyPopper,
  PiggyBank,
  Plane,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { GoalCategory, GoalPriority, SavingsGoal } from '../../types/finance';
import {
  convertToUsd,
  convertUsdToVes,
  formatCurrency,
} from '../../utils/currency';
import { formatShortDate } from '../../utils/quincena';

const GOAL_CATEGORY_META: Record<
  GoalCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  gift: { label: 'Regalo', icon: Gift, color: '#F472B6' },
  party: { label: 'Fiesta', icon: PartyPopper, color: '#A78BFA' },
  event: { label: 'Viaje / Evento', icon: Plane, color: '#38BDF8' },
  general_savings: {
    label: 'Ahorro general',
    icon: PiggyBank,
    color: '#34D399',
  },
};

function computeGoalCadence(goal: SavingsGoal, now: Date = new Date()) {
  const remainingUsd = Math.max(0, goal.targetAmountUsd - goal.savedAmountUsd);
  if (remainingUsd <= 0) {
    return { remainingUsd: 0, perWeekUsd: 0, perQuincenaUsd: 0, daysLeft: 0 };
  }
  if (!goal.targetDate) {
    // Continuous general savings: 8-week / 4-quincena steady pace
    return {
      remainingUsd,
      perWeekUsd: remainingUsd / 8,
      perQuincenaUsd: remainingUsd / 4,
      daysLeft: null,
    };
  }
  const target = new Date(goal.targetDate);
  const daysLeft = Math.max(
    1,
    Math.ceil((target.getTime() - now.getTime()) / 86400000)
  );
  const weeksLeft = Math.max(1, daysLeft / 7);
  const quincenasLeft = Math.max(1, daysLeft / 15);

  return {
    remainingUsd,
    perWeekUsd: remainingUsd / weeksLeft,
    perQuincenaUsd: remainingUsd / quincenasLeft,
    daysLeft,
  };
}

export const SavingsGoalsManager: React.FC = () => {
  const {
    savingsGoals,
    accounts,
    rates,
    addSavingsGoal,
    contributeToSavingsGoal,
    postponeSavingsGoal,
    toggleGoalInSafeToSpend,
    deleteSavingsGoal,
  } = useFinanceStore();

  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GoalCategory>('gift');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'VES'>('USD');
  const [targetDate, setTargetDate] = useState('');
  const [priority, setPriority] = useState<GoalPriority>('medium');

  // Active card action panel ('contribute' | 'postpone')
  const [activeAction, setActiveAction] = useState<{
    goalId: string;
    mode: 'contribute' | 'postpone';
  } | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribCurrency, setContribCurrency] = useState<'USD' | 'VES' | 'USDT'>(
    'USD'
  );
  const [contribAccountId, setContribAccountId] = useState<string>('VIRTUAL');
  const [customPostponeDate, setCustomPostponeDate] = useState('');

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseFloat(amountStr);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return;

    addSavingsGoal({
      name: name.trim(),
      category,
      amount: num,
      currency,
      targetDate: targetDate
        ? new Date(`${targetDate}T12:00:00`).toISOString()
        : null,
      priority,
    });

    setName('');
    setAmountStr('');
    setTargetDate('');
    setIsCreating(false);
  };

  const handleContribute = (e: React.FormEvent, goalId: string) => {
    e.preventDefault();
    const num = Number.parseFloat(contribAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    contributeToSavingsGoal({
      goalId,
      amount: num,
      currency: contribCurrency,
      accountId: contribAccountId === 'VIRTUAL' ? null : contribAccountId,
    });
    setContribAmount('');
    setActiveAction(null);
  };

  const shiftDateByDays = (goal: SavingsGoal, daysToAdd: number) => {
    const base = goal.targetDate ? new Date(goal.targetDate) : new Date();
    const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
    safeBase.setDate(safeBase.getDate() + daysToAdd);
    postponeSavingsGoal(goal.id, safeBase.toISOString());
    setActiveAction(null);
  };

  const previewUsdOnCreate =
    currency === 'VES' && Number.parseFloat(amountStr) > 0
      ? convertToUsd(
          Number.parseFloat(amountStr),
          'VES',
          rates,
          rates.activeRateMode
        )
      : 0;

  return (
    <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[#34D399]" />
          <div>
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Metas, Eventos y Regalos
            </h2>
            <p className="text-[11px] text-[#9CA3AF]">
              Bóvedas con cuota quincenal/semanal dinámica
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreating((v) => !v)}
          className="px-2.5 py-1.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 text-xs font-bold text-[#34D399] flex items-center gap-1 hover:bg-[#10B981]/25 transition-colors"
        >
          {isCreating ? (
            <>
              <X className="w-3.5 h-3.5" /> Cerrar
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" /> Nueva Meta
            </>
          )}
        </button>
      </div>

      {/* Create Goal Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateGoal}
          className="rounded-2xl bg-[#090D16] border border-[#10B981]/35 p-3.5 space-y-2.5"
        >
          <p className="text-xs font-bold text-[#F9FAFB]">
            Crear Bóveda de Evento o Ahorro
          </p>

          {/* Category Pills */}
          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(GOAL_CATEGORY_META) as GoalCategory[]).map((catKey) => {
              const meta = GOAL_CATEGORY_META[catKey];
              const Icon = meta.icon;
              const selected = category === catKey;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => setCategory(catKey)}
                  className={`py-2 px-1 rounded-xl border text-[10px] font-bold flex flex-col items-center gap-1 transition-all ${
                    selected
                      ? 'bg-[#111827] border-[#10B981] text-[#F9FAFB]'
                      : 'bg-[#111827]/50 border-[#1F2937] text-[#9CA3AF]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="truncate max-w-full">{meta.label}</span>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre (ej. Regalo aniversario, Viaje Mérida...)"
            className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-[10px] text-[#9CA3AF] block mb-1">
                Monto objetivo
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-3 py-2 text-xs font-mono text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#9CA3AF] block mb-1">
                Moneda
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'USD' | 'VES')}
                className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
              >
                <option value="USD">USD</option>
                <option value="VES">Bs (VES)</option>
              </select>
            </div>
          </div>

          {previewUsdOnCreate > 0 && (
            <p className="text-[11px] font-mono text-[#38BDF8]">
              Se guardará protegida en USD: ≈{' '}
              {formatCurrency(previewUsdOnCreate, 'USD')}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[#9CA3AF] block mb-1">
                Fecha límite (opcional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#9CA3AF] block mb-1">
                Prioridad
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as GoalPriority)}
                className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
              >
                <option value="high">Alta</option>
                <option value="medium">Media</option>
                <option value="low">Baja</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#090D16] text-xs font-extrabold flex items-center justify-center gap-1.5 hover:brightness-110"
          >
            <Check className="w-4 h-4" />
            Guardar Meta de Ahorro
          </button>
        </form>
      )}

      {/* Goals Cards */}
      {savingsGoals.length === 0 ? (
        <div className="rounded-2xl bg-[#090D16]/70 border border-dashed border-[#1F2937] p-5 text-center text-xs text-[#9CA3AF]">
          Aún no tienes metas o eventos programados. Crea uno para que Kibanco aparte la cuota automáticamente.
        </div>
      ) : (
        <div className="space-y-3">
          {savingsGoals.map((goal) => {
            const meta =
              GOAL_CATEGORY_META[goal.category] ??
              GOAL_CATEGORY_META.general_savings;
            const Icon = meta.icon;
            const pct =
              goal.targetAmountUsd > 0
                ? Math.min(
                    100,
                    (goal.savedAmountUsd / goal.targetAmountUsd) * 100
                  )
                : 0;
            const cadence = computeGoalCadence(goal);
            const remainingVes = convertUsdToVes(
              cadence.remainingUsd,
              rates,
              rates.activeRateMode
            );
            const isCompleted =
              goal.status === 'completed' || cadence.remainingUsd <= 0;

            const isContributing =
              activeAction?.goalId === goal.id &&
              activeAction.mode === 'contribute';
            const isPostponing =
              activeAction?.goalId === goal.id &&
              activeAction.mode === 'postpone';

            return (
              <div
                key={goal.id}
                className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3.5 space-y-2.5"
              >
                {/* Card Top */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border border-[#1F2937]"
                      style={{
                        backgroundColor: `${meta.color}1A`,
                        color: meta.color,
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#F9FAFB] truncate">
                          {goal.name}
                        </p>
                        {isCompleted && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#34D399]/20 text-[#34D399]">
                            Lograda
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9CA3AF]">
                        {meta.label}
                        {goal.targetDate
                          ? ` · ${formatShortDate(goal.targetDate)} (${cadence.daysLeft}d)`
                          : ' · Continua'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-extrabold font-mono text-[#F9FAFB]">
                        {formatCurrency(goal.savedAmountUsd, 'USD')}{' '}
                        <span className="text-[#9CA3AF] font-normal">
                          / {formatCurrency(goal.targetAmountUsd, 'USD')}
                        </span>
                      </p>
                      {!isCompleted && (
                        <p className="text-[10px] font-mono text-[#38BDF8]">
                          Faltan {formatCurrency(remainingVes, 'VES', true)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSavingsGoal(goal.id)}
                      title="Eliminar meta"
                      className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F87171]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 rounded-full bg-[#111827] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isCompleted ? '#34D399' : meta.color,
                    }}
                  />
                </div>

                {/* Required Quota per Quincena / Week */}
                {!isCompleted && (
                  <div className="rounded-xl bg-[#111827]/80 border border-[#1F2937] px-3 py-2 flex items-center justify-between text-[11px]">
                    <span className="text-[#9CA3AF]">Cuota requerida:</span>
                    <span className="font-mono font-bold text-[#34D399]">
                      {formatCurrency(cadence.perQuincenaUsd, 'USD')}/quincena ·{' '}
                      <span className="text-[#38BDF8]">
                        {formatCurrency(cadence.perWeekUsd, 'USD')}/sem
                      </span>
                    </span>
                  </div>
                )}

                {/* Fast Action Buttons: Abonar | Posponer fecha */}
                {!isCompleted && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveAction(
                          isContributing
                            ? null
                            : { goalId: goal.id, mode: 'contribute' }
                        )
                      }
                      className={`py-1.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 transition-colors ${
                        isContributing
                          ? 'bg-[#10B981] text-[#090D16] border-[#10B981]'
                          : 'bg-[#111827] border-[#1F2937] text-[#34D399] hover:border-[#10B981]/50'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Abonar
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveAction(
                          isPostponing
                            ? null
                            : { goalId: goal.id, mode: 'postpone' }
                        )
                      }
                      className={`py-1.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 transition-colors ${
                        isPostponing
                          ? 'bg-[#38BDF8] text-[#090D16] border-[#38BDF8]'
                          : 'bg-[#111827] border-[#1F2937] text-[#38BDF8] hover:border-[#38BDF8]/50'
                      }`}
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Posponer fecha
                    </button>
                  </div>
                )}

                {/* Inline Panel: Abonar */}
                {isContributing && (
                  <form
                    onSubmit={(e) => handleContribute(e, goal.id)}
                    className="rounded-xl bg-[#111827] border border-[#10B981]/40 p-2.5 space-y-2"
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="number"
                        step="0.01"
                        required
                        autoFocus
                        value={contribAmount}
                        onChange={(e) => setContribAmount(e.target.value)}
                        placeholder="Monto"
                        className="col-span-2 rounded-lg bg-[#090D16] border border-[#1F2937] px-2.5 py-1.5 text-xs font-mono text-[#F9FAFB]"
                      />
                      <select
                        value={contribCurrency}
                        onChange={(e) =>
                          setContribCurrency(
                            e.target.value as 'USD' | 'VES' | 'USDT'
                          )
                        }
                        className="rounded-lg bg-[#090D16] border border-[#1F2937] px-2 py-1.5 text-xs text-[#F9FAFB]"
                      >
                        <option value="USD">USD</option>
                        <option value="USDT">USDT</option>
                        <option value="VES">Bs</option>
                      </select>
                    </div>

                    <select
                      value={contribAccountId}
                      onChange={(e) => setContribAccountId(e.target.value)}
                      className="w-full rounded-lg bg-[#090D16] border border-[#1F2937] px-2.5 py-1.5 text-[11px] text-[#F9FAFB]"
                    >
                      <option value="VIRTUAL">
                        Solo apartar en meta (sin debitar cuenta)
                      </option>
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          Debitar de {acc.name} (
                          {formatCurrency(acc.balance, acc.currency, true)})
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      className="w-full py-1.5 rounded-lg bg-[#10B981] text-[#090D16] text-xs font-bold"
                    >
                      Confirmar Abono
                    </button>
                  </form>
                )}

                {/* Inline Panel: Posponer Fecha */}
                {isPostponing && (
                  <div className="rounded-xl bg-[#111827] border border-[#38BDF8]/40 p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => shiftDateByDays(goal, 15)}
                        className="py-1.5 rounded-lg bg-[#090D16] border border-[#1F2937] text-[11px] font-semibold text-[#38BDF8] hover:border-[#38BDF8]"
                      >
                        +15 días (1 quincena)
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftDateByDays(goal, 30)}
                        className="py-1.5 rounded-lg bg-[#090D16] border border-[#1F2937] text-[11px] font-semibold text-[#38BDF8] hover:border-[#38BDF8]"
                      >
                        +1 mes (30 días)
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="date"
                        value={customPostponeDate}
                        onChange={(e) => setCustomPostponeDate(e.target.value)}
                        className="flex-1 rounded-lg bg-[#090D16] border border-[#1F2937] px-2.5 py-1 text-xs text-[#F9FAFB]"
                      />
                      <button
                        type="button"
                        disabled={!customPostponeDate}
                        onClick={() => {
                          if (!customPostponeDate) return;
                          postponeSavingsGoal(
                            goal.id,
                            new Date(`${customPostponeDate}T12:00:00`).toISOString()
                          );
                          setCustomPostponeDate('');
                          setActiveAction(null);
                        }}
                        className="px-3 py-1 rounded-lg bg-[#38BDF8] text-[#090D16] text-xs font-bold disabled:opacity-40"
                      >
                        Aplicar
                      </button>
                    </div>
                  </div>
                )}

                {/* Switch: Considerar en mi disponible */}
                <label className="flex items-center justify-between pt-1.5 border-t border-[#1F2937]/70 cursor-pointer">
                  <span className="text-[11px] text-[#9CA3AF]">
                    Considerar en mi disponible (Safe-to-Spend)
                  </span>
                  <input
                    type="checkbox"
                    checked={goal.includeInSafeToSpend}
                    onChange={() => toggleGoalInSafeToSpend(goal.id)}
                    className="accent-[#10B981] w-4 h-4"
                  />
                </label>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
