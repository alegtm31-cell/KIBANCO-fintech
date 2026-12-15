import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ClipboardCheck,
  EyeOff,
  Loader2,
  Mic,
  MicOff,
  PawPrint,
  RefreshCw,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  isSpeechRecognitionSupported,
  startSpanishVoiceRecognition,
} from '../../utils/voiceParser';
import {
  askKibaAi,
  type BudgetAuditSuggestion,
  type KibaResponse,
  type PurchaseSimulationPayload,
} from '../../services/aiService';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency } from '../../utils/currency';

interface UiChatMessage {
  id: string;
  role: 'user' | 'kiba';
  text: string;
  badge?: string;
  simulation?: PurchaseSimulationPayload;
  simulationResolved?: string;
  auditSuggestions?: BudgetAuditSuggestion[];
  calibrationAppliedLabel?: string;
}

const QUICK_CHIPS = [
  '¿Puedo gastar $35 en una cena hoy?',
  'Con qué moneda pagar hoy',
  'Auditar mi quincena',
  'Necesito guardar $50 para un regalo el 28 de este mes',
  'Gasto como Bs 2.500 semanales en pasaje',
];

const MODEL_LABELS: Record<KibaResponse['modelUsed'], string> = {
  'capa-0-local': 'Capa 0 Local · 0 tokens',
  'gemini-3.8-flash': 'Gemini 3.8 Flash · $0.00',
  'gemini-3.1-flash-lite': 'Gemini 3.1 Flash Lite · $0.00',
  'gemini-4-hydrogen': 'Gemini 4 Hydrogen · $0.00',
  'gemini-2.5-flash': 'Gemini 2.5 Flash · $0.00',
  'gemini-2.5-flash-lite': 'Gemini 2.5 Flash Lite · $0.00',
  'openrouter-free': 'OpenRouter Free · Fallback $0.00',
  'groq-gpt-oss-120b': 'Groq OSS 120B · Fallback $0.00',
  'kiba-resilient-local': 'Kiba Motor Local · $0.00',
};

export const AiAdvisorDrawer: React.FC = () => {
  const {
    isKibaOpen,
    setKibaOpen,
    accounts,
    rates,
    financialProfile,
    casheaProfile,
    casheaPurchases,
    savingsGoals,
    transactions,
    categories,
    budgets,
    recurringPayments,
    dailyBriefing,
    isGeneratingBriefing,
    ensureDailyBriefing,
    recordAiQueryUsage,
    addSavingsGoal,
    addWeeklyBaselineExpense,
    postponeSavingsGoal,
    addQuickTransaction,
    setCategoryBudgetAllocation,
  } = useFinanceStore();

  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const stopVoiceRef = useRef<(() => void) | null>(null);
  const [appliedBudgets, setAppliedBudgets] = useState<Record<string, boolean>>(
    {}
  );
  const [messages, setMessages] = useState<UiChatMessage[]>([
    {
      id: 'kiba-init',
      role: 'kiba',
      text: '¡Hola! Soy Kiba AI. Puedo simular si te alcanza para una compra protegiendo tus metas ("¿Puedo gastar $35 en una cena hoy?"), calibrar tus metas o gastos semanales conversando, indicarte con qué moneda pagar según la brecha BCV/USDT o auditar tu quincena.',
      badge: 'Copiloto Activo · Coste $0.00',
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isKibaOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isThinking, isKibaOpen]);

  if (!isKibaOpen) return null;

  const sendPrompt = async (rawQuestion: string) => {
    const clean = rawQuestion.trim();
    if (!clean || isThinking) return;

    const userMsg: UiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    try {
      const historySlice = [...messages, userMsg]
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const response = await askKibaAi({
        question: clean,
        history: historySlice,
        state: {
          accounts,
          rates,
          profile: financialProfile,
          casheaProfile,
          casheaPurchases,
          savingsGoals,
          transactions,
          categories,
          budgets,
          recurringPayments,
        },
      });

      let calibrationAppliedLabel: string | undefined;
      if (response.autoCalibration) {
        if (response.autoCalibration.kind === 'create_goal') {
          addSavingsGoal({
            name: response.autoCalibration.name,
            category: response.autoCalibration.category,
            amount: response.autoCalibration.amount,
            currency: response.autoCalibration.currency,
            targetDate: response.autoCalibration.targetDate,
            priority: 'medium',
          });
          calibrationAppliedLabel = `Meta creada en Plan: ${response.autoCalibration.name}`;
        } else if (response.autoCalibration.kind === 'add_weekly_expense') {
          addWeeklyBaselineExpense({
            name: response.autoCalibration.name,
            amount: response.autoCalibration.amount,
            currency: response.autoCalibration.currency,
            categoryId: response.autoCalibration.categoryId,
          });
          calibrationAppliedLabel = `Rubro semanal agregado: ${response.autoCalibration.name}`;
        }
      }

      if (response.modelUsed !== 'capa-0-local') {
        recordAiQueryUsage();
      }

      const kibaMsg: UiChatMessage = {
        id: `k-${Date.now() + 1}`,
        role: 'kiba',
        text: response.text,
        badge: MODEL_LABELS[response.modelUsed],
        simulation: response.simulation,
        auditSuggestions: response.auditSuggestions,
        calibrationAppliedLabel,
      };

      setMessages((prev) => [...prev, kibaMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  // Interactive Action 1: Postpone closest active goal +15 days
  const handlePostponeGoalFromSim = (
    msgId: string,
    sim: PurchaseSimulationPayload
  ) => {
    if (!sim.primaryGoalId) return;
    const goal = savingsGoals.find((g) => g.id === sim.primaryGoalId);
    const baseDate = goal?.targetDate ? new Date(goal.targetDate) : new Date();
    const safeDate = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
    safeDate.setDate(safeDate.getDate() + 15);
    postponeSavingsGoal(sim.primaryGoalId, safeDate.toISOString());

    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              simulationResolved: `Meta "${sim.primaryGoalName}" pospuesta +15 días`,
            }
          : m
      ),
      {
        id: `k-post-${Date.now()}`,
        role: 'kiba',
        text: `Listo: pospuse "${sim.primaryGoalName}" por 15 días para aliviar la cuota de este mes. Tu margen libre subió y ahora tienes mucha más holgura para decidir sobre "${sim.concept}".`,
        badge: 'Ajuste aplicado · 0 tokens',
      },
    ]);
  };

  // Interactive Action 2: Recalculate decision excluding goals this time
  const handleRecalcWithoutGoals = (
    msgId: string,
    sim: PurchaseSimulationPayload
  ) => {
    const remainingAfter = sim.freeMonthWithoutGoalsUsd - sim.amountUsd;
    const reply =
      remainingAfter >= 0
        ? `Sin descontar la cuota de tus metas esta vez, tu disponible libre del mes pasa a ${formatCurrency(sim.freeMonthWithoutGoalsUsd, 'USD')}. Si realizas el gasto de ${formatCurrency(sim.amountUsd, 'USD')} en "${sim.concept}", aún te quedarían ${formatCurrency(remainingAfter, 'USD')} libres para terminar el mes.`
        : `Incluso sin descontar tus metas (${formatCurrency(sim.freeMonthWithoutGoalsUsd, 'USD')} libres), "${sim.concept}" (${formatCurrency(sim.amountUsd, 'USD')}) superaría tu margen por ${formatCurrency(Math.abs(remainingAfter), 'USD')}. Te recomiendo posponer la compra o pagarla fraccionada.`;

    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              simulationResolved: 'Recalculado excluyendo metas para esta decisión',
            }
          : m
      ),
      {
        id: `k-nogoal-${Date.now()}`,
        role: 'kiba',
        text: reply,
        badge: 'Simulación sin metas · 0 tokens',
      },
    ]);
  };

  // Interactive Action 3: Confirm and register expense directly
  const handleConfirmSimulatedExpense = (
    msgId: string,
    sim: PurchaseSimulationPayload
  ) => {
    addQuickTransaction({
      type: 'expense',
      amountOriginal: sim.amountOriginal,
      currencyOriginal: sim.currencyOriginal,
      accountId: sim.suggestedAccountId,
      categoryId: 'cat-entretenimiento',
      source: 'ai_nlp',
      note: `${sim.concept} (vía Kiba AI)`,
    });
    // Keep Kiba drawer open so user sees confirmation
    setKibaOpen(true);

    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              simulationResolved: `Gasto registrado en ${sim.suggestedAccountName}`,
            }
          : m
      ),
      {
        id: `k-conf-${Date.now()}`,
        role: 'kiba',
        text: `¡Registrado! Desconté ${formatCurrency(sim.amountOriginal, sim.currencyOriginal)} (≈ ${formatCurrency(sim.amountUsd, 'USD')}) de ${sim.suggestedAccountName} bajo "${sim.concept}" y actualicé tu Safe-to-Spend.`,
        badge: 'Movimiento guardado · Kiba AI',
      },
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center">
      <div className="w-full max-w-md h-[86dvh] bg-[#111827] border-t border-x border-[#1F2937] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Header + "Auditar mi quincena" CTA */}
        <div className="px-4 py-3 border-b border-[#1F2937] flex items-center justify-between gap-2 bg-[#090D16]/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#10B981]/20 to-[#38BDF8]/20 border border-[#10B981]/40 flex items-center justify-center text-[#10B981] shrink-0">
              <PawPrint className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-extrabold text-[#F9FAFB]">
                  Kiba AI
                </h2>
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
              </div>
              <p className="text-[10px] text-[#9CA3AF] truncate">
                Cascada Anti-Bloqueo · Coste $0.00
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void sendPrompt('Auditar mi quincena')}
              disabled={isThinking}
              className="px-2.5 py-1.5 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[11px] font-bold text-[#38BDF8] flex items-center gap-1 hover:bg-[#38BDF8]/25 disabled:opacity-50 transition-colors"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Auditar quincena
            </button>
            <button
              type="button"
              onClick={() => setKibaOpen(false)}
              className="w-8 h-8 rounded-full bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF] hover:text-[#F9FAFB]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Proactive Daily Briefing Strip */}
        {dailyBriefing && (
          <div className="px-4 py-2.5 bg-[#090D16]/90 border-b border-[#1F2937] flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                Briefing del día ({dailyBriefing.dateKey})
              </span>
              <p className="text-[11px] text-[#9CA3AF] leading-snug mt-0.5">
                {dailyBriefing.briefingText}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void ensureDailyBriefing(true)}
              disabled={isGeneratingBriefing}
              title="Actualizar diagnóstico del día"
              className="p-1.5 rounded-lg bg-[#111827] border border-[#1F2937] text-[#38BDF8] shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isGeneratingBriefing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        )}

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-[#10B981] text-[#090D16] font-semibold rounded-br-sm'
                    : 'bg-[#090D16] border border-[#1F2937] text-[#F9FAFB] rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>

              {/* Auto-Calibration Confirmation Chip */}
              {m.calibrationAppliedLabel && (
                <div className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#10B981]/15 border border-[#10B981]/35 text-[11px] font-semibold text-[#34D399]">
                  <Check className="w-3.5 h-3.5" />
                  {m.calibrationAppliedLabel}
                </div>
              )}

              {/* Interactive "¿Me lo puedo permitir?" Action Buttons */}
              {m.simulation && !m.simulationResolved && (
                <div className="mt-2 w-full max-w-[90%] rounded-2xl bg-[#090D16]/90 border border-[#38BDF8]/30 p-2.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                    Opciones rápidas de decisión
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {m.simulation.primaryGoalId && (
                      <button
                        type="button"
                        onClick={() =>
                          m.simulation &&
                          handlePostponeGoalFromSim(m.id, m.simulation)
                        }
                        className="px-2.5 py-1.5 rounded-xl bg-[#111827] border border-[#38BDF8]/40 text-[11px] font-bold text-[#38BDF8] flex items-center gap-1 hover:bg-[#38BDF8]/15"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Posponer evento/meta
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        m.simulation &&
                        handleRecalcWithoutGoals(m.id, m.simulation)
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#111827] border border-[#FBBF24]/40 text-[11px] font-bold text-[#FBBF24] flex items-center gap-1 hover:bg-[#FBBF24]/15"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      No descontar de mis metas esta vez
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        m.simulation &&
                        handleConfirmSimulatedExpense(m.id, m.simulation)
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#10B981] text-[#090D16] text-[11px] font-extrabold flex items-center gap-1 hover:brightness-110"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Confirmar gasto ({formatCurrency(m.simulation.amountUsd, 'USD')})
                    </button>
                  </div>
                </div>
              )}

              {m.simulationResolved && (
                <span className="mt-1 text-[10px] font-semibold text-[#34D399] px-1">
                  ✓ {m.simulationResolved}
                </span>
              )}

              {/* Interactive Quincena Audit Budget Adjustment Chips */}
              {m.auditSuggestions && m.auditSuggestions.length > 0 && (
                <div className="mt-2 w-full max-w-[90%] rounded-2xl bg-[#090D16]/90 border border-[#FBBF24]/30 p-2.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#FBBF24]">
                    Topes sugeridos para esta quincena
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {m.auditSuggestions.map((sug) => {
                      const key = `${m.id}-${sug.categoryId}`;
                      const done = Boolean(appliedBudgets[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={done}
                          onClick={() => {
                            setCategoryBudgetAllocation(
                              sug.quincenaKey,
                              sug.categoryId,
                              sug.suggestedLimitUsd
                            );
                            setAppliedBudgets((prev) => ({
                              ...prev,
                              [key]: true,
                            }));
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 ${
                            done
                              ? 'bg-[#10B981]/20 border-[#10B981]/40 text-[#34D399]'
                              : 'bg-[#111827] border-[#FBBF24]/40 text-[#FBBF24] hover:bg-[#FBBF24]/15'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          {done
                            ? `${sug.categoryName} → ${formatCurrency(sug.suggestedLimitUsd, 'USD')}`
                            : `Subir ${sug.categoryName} a ${formatCurrency(sug.suggestedLimitUsd, 'USD')}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {m.badge && (
                <span className="text-[10px] text-[#38BDF8] mt-1 px-1">
                  {m.badge}
                </span>
              )}
            </div>
          ))}

          {isThinking && (
            <div className="flex items-center gap-2 text-xs text-[#9CA3AF] px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10B981]" />
              <span>Kiba AI está analizando tus números...</span>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Quick Prompt Carousel */}
        <div className="px-4 pb-2 pt-1 flex gap-1.5 overflow-x-auto no-scrollbar border-t border-[#1F2937]/50">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void sendPrompt(chip)}
              disabled={isThinking}
              className="shrink-0 text-[11px] px-3 py-1.5 rounded-full bg-[#090D16] border border-[#1F2937] text-[#9CA3AF] hover:text-[#38BDF8] hover:border-[#38BDF8]/50 transition-colors disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="p-3 border-t border-[#1F2937] bg-[#090D16] flex gap-2 pb-safe"
        >
          <button
            type="button"
            onClick={() => {
              if (isListeningVoice) {
                stopVoiceRef.current?.();
                setIsListeningVoice(false);
                return;
              }
              if (!isSpeechRecognitionSupported()) return;
              setIsListeningVoice(true);
              stopVoiceRef.current = startSpanishVoiceRecognition({
                onResult: (transcript) => {
                  setIsListeningVoice(false);
                  void sendPrompt(transcript);
                },
                onError: () => setIsListeningVoice(false),
                onEnd: () => setIsListeningVoice(false),
              });
            }}
            title="Hablar con Kiba AI"
            className={`px-3 rounded-xl border flex items-center justify-center transition-all ${
              isListeningVoice
                ? 'bg-[#F87171]/20 border-[#F87171] text-[#F87171] animate-pulse'
                : 'bg-[#111827] border-[#1F2937] text-[#38BDF8] hover:border-[#38BDF8]'
            }`}
          >
            {isListeningVoice ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isListeningVoice
                ? 'Escuchando tu consulta...'
                : 'Ej. "¿Puedo gastar $35 hoy?" o "Guardar $50..."'
            }
            className="flex-1 bg-[#111827] border border-[#1F2937] rounded-xl px-3.5 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />
          <button
            type="submit"
            disabled={isThinking || !input.trim()}
            className="px-3.5 rounded-xl bg-[#10B981] text-[#090D16] flex items-center justify-center hover:brightness-110 disabled:opacity-40 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
