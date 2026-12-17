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
  gift: { label: 'Regalo', icon: Gift, color: '#6B5830' },
  party: { label: 'Fiesta', icon: PartyPopper, color: '#788BAB' },
  event: { label: 'Viaje / Evento', icon: Plane, color: '#30476B' },
  general_savings: {
    label: 'Ahorro general',
    icon: PiggyBank,
    color: '#1F6E58',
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
    <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[#1F6E58]" />
          <div>
            <h2 className="text-sm font-bold text-[#162235]">
              Metas, Eventos y Regalos
            </h2>
            <p className="text-[11px] text-[#526480]">
              Bóvedas con cuota quincenal/semanal dinámica
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreating((v) => !v)}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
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
          className="rounded-2xl bg-[#F4F7FB] border border-[#C7D5EB] p-3.5 space-y-2.5"
        >
          <p className="text-xs font-bold text-[#162235]">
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
                      ? 'bg-[#FFFFFF] border-[#30476B] text-[#162235]'
                      : 'bg-[#F4F7FB] border-[#DCE4F0] text-[#526480]'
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
            className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
          />

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-[10px] text-[#526480] block mb-1">
                Monto objetivo
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-3 py-2 text-xs tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#526480] block mb-1">
                Moneda
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'USD' | 'VES')}
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2 py-2 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
              >
                <option value="USD">USD</option>
                <option value="VES">Bs (VES)</option>
              </select>
            </div>
          </div>

          {previewUsdOnCreate > 0 && (
            <p className="text-[11px] tabular-nums text-[#30476B]">
              Se guardará protegida en USD: ≈{' '}
              {formatCurrency(previewUsdOnCreate, 'USD')}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[#526480] block mb-1">
                Fecha límite (opcional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-1.5 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#526480] block mb-1">
                Prioridad
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as GoalPriority)}
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DCE4F0] px-2.5 py-1.5 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
              >
                <option value="high">Alta</option>
                <option value="medium">Media</option>
                <option value="low">Baja</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 hover:brightness-110"
          >
            <Check className="w-4 h-4" />
            Guardar Meta de Ahorro
          </button>
        </form>
      )}

      {/* Goals Cards */}
      {savingsGoals.length === 0 ? (
        <div className="rounded-2xl bg-[#F4F7FB] border border-dashed border-[#DCE4F0] p-5 text-center space-y-3">
          <p className="text-xs text-[#526480]">
            Aún no tienes metas o eventos programados. Crea uno para que Kibanco aparte la cuota automáticamente.
          </p>
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="px-4 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Crear meta o evento
          </button>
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
                className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3.5 space-y-2.5"
              >
                {/* Card Top */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border border-[#DCE4F0]"
                      style={{
                        backgroundColor: `${meta.color}1A`,
                        color: meta.color,
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#162235] truncate">
                          {goal.name}
                        </p>
                        {isCompleted && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#E7F4F0] text-[#1F6E58]">
                            Lograda
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#526480]">
                        {meta.label}
                        {goal.targetDate
                          ? ` · ${formatShortDate(goal.targetDate)} (${cadence.daysLeft}d)`
                          : ' · Continua'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-extrabold tabular-nums text-[#162235]">
                        {formatCurrency(goal.savedAmountUsd, 'USD')}{' '}
                        <span className="text-[#526480] font-normal">
                          / {formatCurrency(goal.targetAmountUsd, 'USD')}
                        </span>
                      </p>
                      {!isCompleted && (
                        <p className="text-[10px] tabular-nums text-[#30476B]">
                          Faltan {formatCurrency(remainingVes, 'VES', true)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSavingsGoal(goal.id)}
                      title="Eliminar meta"
                      className="p-1.5 rounded-lg text-[#526480] hover:text-[#9E3B3B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 rounded-full bg-[#FFFFFF] overflow-hidden">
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
                  <div className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 flex items-center justify-between text-[11px]">
                    <span className="text-[#526480]">Cuota requerida:</span>
                    <span className="tabular-nums font-bold text-[#1F6E58]">
                      {formatCurrency(cadence.perQuincenaUsd, 'USD')}/quincena ·{' '}
                      <span className="text-[#30476B]">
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
                          ? 'bg-[#30476B] hover:bg-[#243754] text-white border-[#30476B]'
                          : 'bg-[#FFFFFF] border-[#DCE4F0] text-[#1F6E58] hover:border-[#788BAB]'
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
                          ? 'bg-[#30476B] hover:bg-[#243754] text-white border-[#30476B]'
                          : 'bg-[#FFFFFF] border-[#DCE4F0] text-[#30476B] hover:border-[#788BAB]'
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
                    className="rounded-xl bg-[#FFFFFF] border border-[#C7D5EB] p-2.5 space-y-2"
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
                        className="col-span-2 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1.5 text-xs tabular-nums text-[#162235]"
                      />
                      <select
                        value={contribCurrency}
                        onChange={(e) =>
                          setContribCurrency(
                            e.target.value as 'USD' | 'VES' | 'USDT'
                          )
                        }
                        className="rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-1.5 text-xs text-[#162235]"
                      >
                        <option value="USD">USD</option>
                        <option value="USDT">USDT</option>
                        <option value="VES">Bs</option>
                      </select>
                    </div>

                    <select
                      value={contribAccountId}
                      onChange={(e) => setContribAccountId(e.target.value)}
                      className="w-full rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1.5 text-[11px] text-[#162235]"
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
                      className="w-full py-1.5 rounded-lg bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold"
                    >
                      Confirmar Abono
                    </button>
                  </form>
                )}

                {/* Inline Panel: Posponer Fecha */}
                {isPostponing && (
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#C7D5EB] p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => shiftDateByDays(goal, 15)}
                        className="py-1.5 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] text-[11px] font-semibold text-[#30476B] hover:border-[#30476B]"
                      >
                        +15 días (1 quincena)
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftDateByDays(goal, 30)}
                        className="py-1.5 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] text-[11px] font-semibold text-[#30476B] hover:border-[#30476B]"
                      >
                        +1 mes (30 días)
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="date"
                        value={customPostponeDate}
                        onChange={(e) => setCustomPostponeDate(e.target.value)}
                        className="flex-1 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1 text-xs text-[#162235]"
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
                        className="px-3 py-1 rounded-lg bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold disabled:opacity-40"
                      >
                        Aplicar
                      </button>
                    </div>
                  </div>
                )}

                {/* Switch: Considerar en mi disponible */}
                <label className="flex items-center justify-between pt-1.5 border-t border-[#EDF2F8] cursor-pointer">
                  <span className="text-[11px] text-[#526480]">
                    Considerar en mi disponible (Safe-to-Spend)
                  </span>
                  <input
                    type="checkbox"
                    checked={goal.includeInSafeToSpend}
                    onChange={() => toggleGoalInSafeToSpend(goal.id)}
                    className="accent-[#30476B] w-4 h-4"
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
