import React from 'react';
import {
  ArrowLeftRight,
  CalendarRange,
  HelpCircle,
  Home,
  PawPrint,
  Plus,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { AppTab } from '../../types/finance';
import { formatRate } from '../../utils/currency';
import { RatesOverrideModal } from './RatesOverrideModal';
import { OnboardingCardsModal } from './OnboardingCardsModal';
import { AiAdvisorDrawer } from '../ai/AiAdvisorDrawer';
import { QuickAddSheet } from '../transactions/QuickAddSheet';
import { SmsParserModal } from '../transactions/SmsParserModal';

interface AppShellProps {
  children: React.ReactNode;
}

const LEFT_TABS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'movimientos', label: 'Movimientos', icon: ArrowLeftRight },
];

const RIGHT_TABS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'plan', label: 'Plan', icon: CalendarRange },
  { id: 'herramientas', label: 'Herramientas', icon: Wrench },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    activeTab,
    subView,
    setActiveTab,
    rates,
    setActiveRateMode,
    setKibaOpen,
    setQuickAddOpen,
    setRatesModalOpen,
    setTutorialOpen,
    isLoadingRates,
    isDemoMode,
    subscription,
  } = useFinanceStore();

  const currentRateNumber =
    rates.activeRateMode === 'BCV' ? rates.bcvUsd : rates.parallelUsdt;

  return (
    <div className="min-h-dvh bg-[#090D16] text-[#F9FAFB] flex flex-col items-center">
      {/* Mobile-first native app frame */}
      <div className="w-full max-w-md min-h-dvh flex flex-col relative bg-[#090D16]">
        {/* Compact Top Header */}
        <header className="sticky top-0 z-30 bg-[#090D16]/90 backdrop-blur-xl border-b border-[#1F2937]/80 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            {/* Brand Logo */}
            <button
              onClick={() => setActiveTab('inicio')}
              className="flex items-center gap-2.5 text-left group"
              aria-label="Ir al inicio de Kibanco"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#10B981]/20 to-[#38BDF8]/20 border border-[#10B981]/40 flex items-center justify-center shadow-inner">
                <span className="font-black text-sm tracking-tight bg-gradient-to-tr from-[#10B981] to-[#38BDF8] bg-clip-text text-transparent">
                  K
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-base tracking-tight text-[#F9FAFB]">
                    Kibanco
                  </span>
                  <span className="text-[9px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30">
                    {subscription.plan}
                  </span>
                </div>
                <p className="text-[10px] text-[#9CA3AF] leading-none mt-0.5">
                  {isDemoMode ? 'Modo Local · Offline-First' : 'Sincronizado'}
                </p>
              </div>
            </button>

            {/* Right Controls: Quick Rate Switcher + Kiba AI Button */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[#111827] border border-[#1F2937] rounded-xl p-0.5">
                <button
                  onClick={() => setActiveRateMode('BCV')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    rates.activeRateMode === 'BCV'
                      ? 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/40'
                      : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
                  }`}
                >
                  BCV
                </button>
                <button
                  onClick={() => setActiveRateMode('PARALLEL')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    rates.activeRateMode === 'PARALLEL'
                      ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
                      : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
                  }`}
                >
                  USDT
                </button>
                <button
                  onClick={() => setRatesModalOpen(true)}
                  title="Ver o ajustar tasas de cambio"
                  className="pl-1.5 pr-2 py-1 text-[11px] font-mono text-[#38BDF8] flex items-center gap-1 hover:text-[#F9FAFB]"
                >
                  <span>{formatRate(currentRateNumber)}</span>
                  {isLoadingRates && <RefreshCw className="w-3 h-3 animate-spin" />}
                </button>
              </div>

              <button
                onClick={() => setTutorialOpen(true)}
                className="w-8 h-9 rounded-xl bg-[#111827] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF] hover:text-[#38BDF8] transition-colors"
                title="Ver tutorial de Kibanco"
                aria-label="Ver tutorial de Kibanco"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              <button
                onClick={() => setKibaOpen(true)}
                className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#10B981]/20 via-[#111827] to-[#38BDF8]/20 border border-[#10B981]/40 flex items-center justify-center text-[#10B981] hover:border-[#38BDF8] transition-all active:scale-95"
                title="Abrir copiloto Kiba AI"
                aria-label="Abrir copiloto Kiba AI"
              >
                <PawPrint className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#38BDF8] ring-2 ring-[#090D16]" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 pt-4 pb-28 overflow-x-hidden">{children}</main>

        {/* 5-Slot Native Dock Bar */}
        <nav
          aria-label="Navegación principal"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-[#090D16]/95 backdrop-blur-xl border-t border-[#1F2937] px-2 pt-2 pb-safe"
        >
          <div className="grid grid-cols-5 items-end">
            {LEFT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = subView === 'none' && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors ${
                    isActive ? 'text-[#10B981]' : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium">{tab.label}</span>
                </button>
              );
            })}

            {/* Elevated Center '+' Button */}
            <div className="flex flex-col items-center justify-center -mt-6">
              <button
                onClick={() => setQuickAddOpen(true)}
                aria-label="Registrar movimiento"
                className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#10B981] to-[#34D399] text-[#090D16] flex items-center justify-center shadow-[0_8px_28px_-4px_rgba(16,185,129,0.55)] border-4 border-[#090D16] hover:brightness-110 active:scale-95 transition-all"
              >
                <Plus className="w-7 h-7 stroke-[2.75]" />
              </button>
            </div>

            {RIGHT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = subView === 'none' && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors ${
                    isActive ? 'text-[#10B981]' : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Modals & Drawers */}
        <OnboardingCardsModal />
        <RatesOverrideModal />
        <AiAdvisorDrawer />
        <QuickAddSheet />
        <SmsParserModal />
      </div>
    </div>
  );
};
