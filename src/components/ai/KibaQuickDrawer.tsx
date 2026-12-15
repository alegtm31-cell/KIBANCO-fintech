import React, { useState } from 'react';
import { PawPrint, Send, Sparkles, X } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { tryLocalKibaAnswer } from '../../services/aiService';

interface ChatMessage {
  id: string;
  role: 'user' | 'kiba';
  text: string;
  badge?: string;
}

const QUICK_PROMPTS = [
  '¿Cuánto puedo gastar hoy?',
  'Tasas y brecha de hoy',
  '¿Cómo está mi cupo Cashea?',
  'Resumen de mi saldo total',
];

export const KibaQuickDrawer: React.FC = () => {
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
  } = useFinanceStore();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'kiba',
      text: '¡Hola! Soy Kiba AI, tu guardián financiero en Venezuela. Mi Capa 0 local ya está lista (0 tokens) para responder tus métricas clave en tiempo real.',
      badge: 'Capa 0 · $0.00',
    },
  ]);

  if (!isKibaOpen) return null;

  const ask = (question: string) => {
    const clean = question.trim();
    if (!clean) return;
    const reply = tryLocalKibaAnswer(clean, {
      accounts,
      rates,
      profile: financialProfile,
      casheaProfile,
      casheaPurchases,
      savingsGoals,
      transactions,
    });
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: clean },
      {
        id: `k-${Date.now() + 1}`,
        role: 'kiba',
        text: reply.text,
        badge: reply.answeredLocally ? 'Capa 0 Local · 0 tokens' : 'Fase 5 IA',
      },
    ]);
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center">
      <div className="w-full max-w-md h-[78dvh] bg-[#111827] border-t border-x border-[#1F2937] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Drawer Header */}
        <div className="px-4 py-3.5 border-b border-[#1F2937] flex items-center justify-between bg-[#090D16]/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#10B981]">
              <PawPrint className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-[#F9FAFB]">Kiba AI</h2>
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                Copiloto Financiero · Coste $0.00
              </p>
            </div>
          </div>
          <button
            onClick={() => setKibaOpen(false)}
            className="w-8 h-8 rounded-full bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#10B981] text-[#090D16] font-medium rounded-br-sm'
                    : 'bg-[#090D16] border border-[#1F2937] text-[#F9FAFB] rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
              {m.badge && (
                <span className="text-[10px] text-[#38BDF8] mt-1 px-1">
                  {m.badge}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Quick Chips */}
        <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_PROMPTS.map((chip) => (
            <button
              key={chip}
              onClick={() => ask(chip)}
              className="shrink-0 text-[11px] px-3 py-1.5 rounded-full bg-[#090D16] border border-[#1F2937] text-[#9CA3AF] hover:text-[#38BDF8] hover:border-[#38BDF8]/50 transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="p-3 border-t border-[#1F2937] bg-[#090D16] flex gap-2 pb-safe"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregúntale a Kiba AI..."
            className="flex-1 bg-[#111827] border border-[#1F2937] rounded-xl px-3.5 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />
          <button
            type="submit"
            className="px-3.5 rounded-xl bg-[#10B981] text-[#090D16] flex items-center justify-center hover:brightness-110"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
