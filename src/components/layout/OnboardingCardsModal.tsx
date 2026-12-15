import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarRange,
  Check,
  ChevronLeft,
  Landmark,
  Mic,
  PawPrint,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';

interface TutorialCard {
  badge: string;
  title: string;
  description: string;
  tip: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const TUTORIAL_CARDS: TutorialCard[] = [
  {
    badge: 'Paso 1 de 4 · Cuentas y Bancos',
    title: 'Carga tus bancos, wallets y efectivo',
    description:
      'Agrega cualquier banco venezolano (BDV, BNC, Mercantil, Banesco, Provincial...) o wallet (Binance, Zelle, Zinli, Efectivo). Toca "Actualizar saldo real" para cuadrar tu saldo en 1 clic.',
    tip: 'Cada cuenta recuerda si usa tasa BCV o USDT/Paralelo.',
    icon: Landmark,
    accent: '#38BDF8',
  },
  {
    badge: 'Paso 2 de 4 · Registro Rápido y Voz',
    title: 'Anota gastos por voz, SMS o teclado',
    description:
      'Toca el botón verde "+" en el centro: puedes dictar con el micrófono ("Gasté 850 Bs en pasaje desde Mercantil"), pegar un SMS de Pago Móvil o buscar tu categoría al instante.',
    tip: 'Elige también el tipo de pago (Pago Móvil, Punto, Zelle, Efectivo) y personaliza tus categorías.',
    icon: Mic,
    accent: '#10B981',
  },
  {
    badge: 'Paso 3 de 4 · Safe-to-Spend y Plan',
    title: 'Descubre cuánto puedes gastar HOY',
    description:
      'En Inicio y Plan, Kibanco descuenta tus gastos semanales en Bs o USD, tus cuotas de Cashea y tus metas/regalos para mostrarte tu saldo libre diario real.',
    tip: 'Puedes pausar o posponer una meta en 1 toque cuando necesites liquidez.',
    icon: ShieldCheck,
    accent: '#34D399',
  },
  {
    badge: 'Paso 4 de 4 · Kiba AI + Herramientas',
    title: 'Tu copiloto financiero y arbitraje VE',
    description:
      'Pregúntale a Kiba AI "¿Puedo gastar $35 hoy?" (también por voz), usa la calculadora de Arbitraje Bs vs Divisas o revisa tus cuotas y excedentes en Gestor Cashea.',
    tip: 'En cualquier sección verás un recuadro azul de guía rápida que puedes abrir o cerrar cuando quieras.',
    icon: PawPrint,
    accent: '#FBBF24',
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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#111827] border border-[#1F2937] p-5 shadow-2xl space-y-4">
        {/* Top Row */}
        <div className="flex items-center justify-between">
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border"
            style={{
              backgroundColor: `${card.accent}1A`,
              borderColor: `${card.accent}55`,
              color: card.accent,
            }}
          >
            {card.badge}
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="text-xs text-[#9CA3AF] hover:text-[#F9FAFB] inline-flex items-center gap-1"
          >
            Saltar <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Icon + Card Body */}
        <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-5 space-y-3 text-center">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border"
            style={{
              backgroundColor: `${card.accent}1A`,
              borderColor: `${card.accent}44`,
              color: card.accent,
            }}
          >
            <Icon className="w-7 h-7" />
          </div>

          <h2 className="text-base font-extrabold text-[#F9FAFB]">
            {card.title}
          </h2>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            {card.description}
          </p>

          <div className="rounded-xl bg-[#111827] border border-[#1F2937] px-3 py-2 text-[11px] text-[#38BDF8] flex items-center justify-center gap-1.5">
            <CalendarRange className="w-3.5 h-3.5 shrink-0" />
            <span>{card.tip}</span>
          </div>
        </div>

        {/* Progress Dots */}
        <div className="flex items-center justify-center gap-1.5">
          {TUTORIAL_CARDS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              aria-label={`Ir a tarjeta ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === step ? 'w-6 bg-[#10B981]' : 'w-2 bg-[#1F2937]'
              }`}
            />
          ))}
        </div>

        {/* Footer Buttons */}
        <div className="flex gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-4 py-2.5 rounded-xl bg-[#090D16] border border-[#1F2937] text-xs font-bold text-[#9CA3AF] flex items-center gap-1"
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
            className="flex-1 py-2.5 rounded-xl bg-[#10B981] text-[#090D16] text-xs font-extrabold flex items-center justify-center gap-1.5 hover:brightness-110"
          >
            {isLast ? (
              <>
                <Check className="w-4 h-4" />
                ¡Empezar a usar Kibanco!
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
