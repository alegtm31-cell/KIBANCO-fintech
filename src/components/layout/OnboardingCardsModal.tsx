import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Landmark,
  MessageSquare,
  Mic,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';

interface TutorialCard {
  title: string;
  description: string;
  tip: string;
  icon: React.ComponentType<{ className?: string }>;
  accentBg: string;
  accentFg: string;
}

const TUTORIAL_CARDS: TutorialCard[] = [
  {
    title: 'Carga tus bancos, wallets y efectivo',
    description:
      'Agrega cualquier banco venezolano (BDV, BNC, Mercantil, Banesco, Provincial...) o billetera (Binance, Zelle, Zinli, Efectivo). Usa "Actualizar saldo real" para cuadrar tu saldo en 1 clic.',
    tip: 'Cada cuenta guarda si calcula su equivalente a tasa BCV o USDT.',
    icon: Landmark,
    accentBg: '#E8EFFA',
    accentFg: '#30476B',
  },
  {
    title: 'Registra movimientos por voz, SMS o teclado',
    description:
      'Toca el botón central "+": puedes dictar con el micrófono, pegar un comprobante SMS de Pago Móvil o buscar tu categoría y tipo de pago en segundos.',
    tip: 'Puedes editar, crear o borrar cualquier categoría y forma de pago.',
    icon: Mic,
    accentBg: '#E7F4F0',
    accentFg: '#1F6E58',
  },
  {
    title: 'Conoce tu saldo libre diario real',
    description:
      'En Inicio y Plan, Kibanco descuenta tus gastos semanales en Bs o USD, cuotas Cashea y metas activas para mostrarte cuánto puedes gastar hoy con tranquilidad.',
    tip: 'Incluye o pausa cualquier meta temporalmente cuando necesites liquidez.',
    icon: ShieldCheck,
    accentBg: '#F5F0E5',
    accentFg: '#6B5830',
  },
  {
    title: 'Asistente financiero y calculadoras VE',
    description:
      'Abre el Asistente para simular compras ("¿Puedo gastar $35 hoy?"), compara Bs vs Divisas en Arbitraje o calcula excedentes de tu línea Cashea.',
    tip: 'Cada pantalla incluye una guía rápida desplegable por si necesitas ayuda.',
    icon: MessageSquare,
    accentBg: '#E8EFFA',
    accentFg: '#30476B',
  },
];

export const OnboardingCardsModal: React.FC = () => {
  const { hasCompletedOnboarding, isTutorialOpen, completeOnboarding } =
    useFinanceStore();
  const [step, setStep] = useState(0);

  const visible = !hasCompletedOnboarding || isTutorialOpen;
  if (!visible) return null;

  const card = TUTORIAL_CARDS[step];
  const Icon = card.icon;
  const isLast = step === TUTORIAL_CARDS.length - 1;

  const handleClose = () => {
    setStep(0);
    completeOnboarding();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kb-onboarding-title"
      className="fixed inset-0 z-50 bg-[#162235]/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#526480] tabular-nums">
            Paso {step + 1} de {TUTORIAL_CARDS.length}
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="text-xs text-[#788BAB] hover:text-[#162235] inline-flex items-center gap-1"
          >
            Omitir <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-center py-2">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ backgroundColor: card.accentBg, color: card.accentFg }}
          >
            <Icon className="w-7 h-7" />
          </div>

          <h2 id="kb-onboarding-title" className="text-lg font-bold text-[#162235]">{card.title}</h2>
          <p className="text-xs text-[#526480] leading-relaxed">
            {card.description}
          </p>

          <div className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3.5 py-2.5 text-xs text-[#30476B]">
            {card.tip}
          </div>
        </div>

        {/* Stepper dots */}
        <div className="flex items-center justify-center gap-1.5">
          {TUTORIAL_CARDS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              aria-label={`Paso ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === step ? 'w-6 bg-[#30476B]' : 'w-2 bg-[#C7D5EB]'
              }`}
            />
          ))}
        </div>

        <div className="flex gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-4 py-2.5 rounded-xl bg-[#EDF2F8] text-xs font-semibold text-[#30476B] flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Atrás
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isLast) handleClose();
              else setStep((s) => s + 1);
            }}
            className="flex-1 py-2.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            {isLast ? (
              <>
                <Check className="w-4 h-4" />
                Comenzar
              </>
            ) : (
              <>
                Siguiente
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
