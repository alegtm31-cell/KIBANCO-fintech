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
  X,
} from 'lucide-react';
import {
  askKibaAi,
  type BudgetAuditSuggestion,
  type PurchaseSimulationPayload,
} from '../../services/aiService';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency } from '../../utils/currency';
import {
  isSpeechRecognitionSupported,
  startSpanishVoiceRecognition,
} from '../../utils/voiceParser';

interface UiChatMessage {
  id: string;
  role: 'user' | 'kiba';
  text: string;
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
];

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
      text: 'Hola. Puedo evaluar si te conviene una compra sin afectar tus metas, registrar metas o gastos semanales por texto/voz, recomendar con qué moneda pagar según la brecha cambiaria o auditar tu quincena.',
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
          calibrationAppliedLabel = `Meta creada: ${response.autoCalibration.name}`;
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

      setMessages((prev) => [
        ...prev,
        {
          id: `k-${Date.now() + 1}`,
          role: 'kiba',
          text: response.text,
          simulation: response.simulation,
          auditSuggestions: response.auditSuggestions,
          calibrationAppliedLabel,
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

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
        text: `Meta "${sim.primaryGoalName}" pospuesta 15 días. Tu margen libre se actualizó para evaluar "${sim.concept}".`,
      },
    ]);
  };

  const handleRecalcWithoutGoals = (
    msgId: string,
    sim: PurchaseSimulationPayload
  ) => {
    const remainingAfter = sim.freeMonthWithoutGoalsUsd - sim.amountUsd;
    const reply =
      remainingAfter >= 0
        ? `Excluyendo metas para esta compra, tu disponible mensual es ${formatCurrency(sim.freeMonthWithoutGoalsUsd, 'USD')}. Tras gastar ${formatCurrency(sim.amountUsd, 'USD')} en "${sim.concept}", te quedarían ${formatCurrency(remainingAfter, 'USD')} libres.`
        : `Incluso sin descontar metas (${formatCurrency(sim.freeMonthWithoutGoalsUsd, 'USD')} libres), "${sim.concept}" supera tu margen por ${formatCurrency(Math.abs(remainingAfter), 'USD')}.`;

    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              simulationResolved: 'Recalculado excluyendo metas',
            }
          : m
      ),
      { id: `k-nogoal-${Date.now()}`, role: 'kiba', text: reply },
    ]);
  };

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
      note: sim.concept,
    });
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
        text: `Registrado: ${formatCurrency(sim.amountOriginal, sim.currencyOriginal)} descontado de ${sim.suggestedAccountName} bajo "${sim.concept}".`,
      },
    ]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kb-kiba-title"
      className="fixed inset-0 z-50 bg-[#162235]/45 backdrop-blur-xs flex items-end justify-center"
    >
      <div className="w-full max-w-xl h-[84dvh] bg-[#FFFFFF] border-t border-x border-[#DCE4F0] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Calm Executive Header */}
        <div className="px-4 py-3.5 border-b border-[#DCE4F0] flex items-center justify-between gap-2 bg-[#FFFFFF]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#30476B] flex items-center justify-center text-white shrink-0">
              <PawPrint className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="kb-kiba-title" className="text-sm font-bold text-[#162235]">Kiba AI</h2>
              <p className="text-[11px] text-[#526480] truncate">
                Copiloto financiero · simulador y auditoría
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void sendPrompt('Auditar mi quincena')}
              disabled={isThinking}
              className="px-2.5 py-1.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] flex items-center gap-1 hover:bg-[#DCE7F7] disabled:opacity-50 transition-colors"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Auditar
            </button>
            <button
              type="button"
              onClick={() => setKibaOpen(false)}
              aria-label="Cerrar asistente Kiba AI"
              className="w-8 h-8 rounded-full bg-[#EDF2F8] flex items-center justify-center text-[#526480] hover:text-[#162235]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Daily Summary Strip */}
        {dailyBriefing && (
          <div className="px-4 py-2.5 bg-[#F4F7FB] border-b border-[#DCE4F0] flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-[#30476B]">
                Resumen de hoy ({dailyBriefing.dateKey})
              </span>
              <p className="text-xs text-[#526480] leading-snug mt-0.5">
                {dailyBriefing.briefingText}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void ensureDailyBriefing(true)}
              disabled={isGeneratingBriefing}
              title="Actualizar resumen"
              className="p-1.5 rounded-lg text-[#788BAB] hover:text-[#30476B] shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isGeneratingBriefing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F4F7FB]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-[#30476B] text-white rounded-br-sm'
                    : 'bg-[#FFFFFF] border border-[#DCE4F0] text-[#162235] rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>

              {m.calibrationAppliedLabel && (
                <div className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E7F4F0] border border-[#C2E2D8] text-[11px] font-semibold text-[#1F6E58]">
                  <Check className="w-3.5 h-3.5" />
                  {m.calibrationAppliedLabel}
                </div>
              )}

              {m.simulation && !m.simulationResolved && (
                <div className="mt-2 w-full max-w-[88%] rounded-2xl bg-[#FFFFFF] border border-[#C7D5EB] p-3 space-y-2">
                  <p className="text-[11px] font-semibold text-[#30476B]">
                    Acciones disponibles
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {m.simulation.primaryGoalId && (
                      <button
                        type="button"
                        onClick={() =>
                          m.simulation &&
                          handlePostponeGoalFromSim(m.id, m.simulation)
                        }
                        className="px-2.5 py-1.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] flex items-center gap-1 hover:bg-[#DCE7F7]"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Posponer meta
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        m.simulation &&
                        handleRecalcWithoutGoals(m.id, m.simulation)
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#F5F0E5] border border-[#C0B296] text-xs font-semibold text-[#6B5830] flex items-center gap-1"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      Excluir metas esta vez
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        m.simulation &&
                        handleConfirmSimulatedExpense(m.id, m.simulation)
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#30476B] text-white text-xs font-semibold flex items-center gap-1 hover:bg-[#243754]"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Registrar gasto ({formatCurrency(m.simulation.amountUsd, 'USD')})
                    </button>
                  </div>
                </div>
              )}

              {m.simulationResolved && (
                <span className="mt-1 text-[11px] font-medium text-[#1F6E58] px-1">
                  {m.simulationResolved}
                </span>
              )}

              {m.auditSuggestions && m.auditSuggestions.length > 0 && (
                <div className="mt-2 w-full max-w-[88%] rounded-2xl bg-[#FFFFFF] border border-[#C0B296] p-3 space-y-2">
                  <p className="text-[11px] font-semibold text-[#6B5830]">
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
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1 ${
                            done
                              ? 'bg-[#E7F4F0] border-[#C2E2D8] text-[#1F6E58]'
                              : 'bg-[#F5F0E5] border-[#C0B296] text-[#6B5830]'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          {done
                            ? `${sug.categoryName} → ${formatCurrency(sug.suggestedLimitUsd, 'USD')}`
                            : `Ajustar ${sug.categoryName} a ${formatCurrency(sug.suggestedLimitUsd, 'USD')}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}

          {isThinking && (
            <div className="flex items-center gap-2 text-xs text-[#526480] px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#30476B]" />
              <span>Calculando respuesta...</span>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-4 py-2 flex gap-1.5 overflow-x-auto no-scrollbar border-t border-[#DCE4F0] bg-[#FFFFFF]">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void sendPrompt(chip)}
              disabled={isThinking}
              className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-[#EDF2F8] border border-[#DCE4F0] text-[#30476B] hover:bg-[#E8EFFA] transition-colors disabled:opacity-50"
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
          className="p-3 border-t border-[#DCE4F0] bg-[#FFFFFF] flex gap-2 pb-safe"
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
            title="Dictar consulta por voz"
            className={`px-3 rounded-xl border flex items-center justify-center transition-colors ${
              isListeningVoice
                ? 'bg-[#FBECEC] border-[#9E3B3B] text-[#9E3B3B]'
                : 'bg-[#EDF2F8] border-[#DCE4F0] text-[#30476B] hover:bg-[#E8EFFA]'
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
                ? 'Escuchando...'
                : 'Escribe tu consulta (ej. "¿Puedo gastar $35 hoy?")'
            }
            className="flex-1 bg-[#F4F7FB] border border-[#DCE4F0] rounded-xl px-3.5 py-2.5 text-xs text-[#162235] placeholder:text-[#788BAB] focus:outline-none focus:border-[#30476B]"
          />
          <button
            type="submit"
            disabled={isThinking || !input.trim()}
            className="px-3.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white flex items-center justify-center disabled:opacity-40 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
