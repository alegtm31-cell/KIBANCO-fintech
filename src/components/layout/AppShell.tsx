import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarRange,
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
import { FloatingToolsLauncher } from './FloatingToolsLauncher';
import { DeleteConfirmAndUndoOverlay } from '../ui/DeleteConfirmAndUndoOverlay';
import { AccountDetailSheet } from '../dashboard/AccountDetailSheet';

interface AppShellProps {
  children: React.ReactNode;
}

const LEFT_TABS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'movimientos', label: 'Movimientos', icon: ArrowLeftRight },
];

const RIGHT_TABS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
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
    isLoadingRates,
    isQuickAddOpen,
    isKibaOpen,
    isSmsModalOpen,
    isRatesModalOpen,
    isTutorialOpen,
    pendingDelete,
    accountSheetId,
  } = useFinanceStore();

  const [exitToastVisible, setExitToastVisible] = useState(false);
  const exitArmedRef = useRef(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlingPopRef = useRef(false);
  const depthRef = useRef(0);

  // Initialize history sentinel for Android/iOS back-swipe navigation
  useEffect(() => {
    window.history.replaceState({ kbSentinel: 'base' }, '');
    window.history.pushState({ kbSentinel: 'guard' }, '');

    const onPopState = () => {
      const s = useFinanceStore.getState();
      handlingPopRef.current = true;

      if (s.pendingDelete) {
        s.cancelPendingDelete();
      } else if (s.isQuickAddOpen) {
        s.setQuickAddOpen(false);
      } else if (s.accountSheetId) {
        s.setAccountSheetId(null);
      } else if (s.isKibaOpen) {
        s.setKibaOpen(false);
      } else if (s.isSmsModalOpen) {
        s.setSmsModalOpen(false);
      } else if (s.isRatesModalOpen) {
        s.setRatesModalOpen(false);
      } else if (s.isTutorialOpen) {
        s.setTutorialOpen(false);
      } else if (s.subView !== 'none') {
        s.closeSubView();
      } else if (s.activeTab !== 'inicio') {
        s.setActiveTab('inicio');
      } else {
        // At root (Inicio): require double back-swipe/press to exit
        if (exitArmedRef.current) {
          exitArmedRef.current = false;
          setExitToastVisible(false);
          if (exitTimerRef.current) {
            clearTimeout(exitTimerRef.current);
            exitTimerRef.current = null;
          }
          handlingPopRef.current = false;
          window.history.back();
          return;
        }

        exitArmedRef.current = true;
        setExitToastVisible(true);
        window.history.pushState({ kbSentinel: 'guard' }, '');
        if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
        exitTimerRef.current = setTimeout(() => {
          exitArmedRef.current = false;
          setExitToastVisible(false);
          exitTimerRef.current = null;
        }, 2500);
      }

      queueMicrotask(() => {
        handlingPopRef.current = false;
      });
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  // Push history entry whenever user navigates deeper inside the app
  const currentDepth =
    (activeTab !== 'inicio' ? 1 : 0) +
    (subView !== 'none' ? 1 : 0) +
    (isQuickAddOpen ||
    isKibaOpen ||
    isSmsModalOpen ||
    isRatesModalOpen ||
    isTutorialOpen ||
    pendingDelete ||
    accountSheetId
      ? 1
      : 0);

  useEffect(() => {
    if (handlingPopRef.current) {
      depthRef.current = currentDepth;
      return;
    }
    if (currentDepth > depthRef.current) {
      window.history.pushState({ kbDepth: currentDepth }, '');
    }
    depthRef.current = currentDepth;
  }, [currentDepth]);

  const currentRateNumber =
    rates.activeRateMode === 'BCV' ? rates.bcvUsd : rates.parallelUsdt;

  return (
    <div className="min-h-dvh bg-[#F4F7FB] text-[#162235] flex flex-col items-center">
      <div className="w-full max-w-xl min-h-dvh flex flex-col relative bg-[#F4F7FB] sm:border-x sm:border-[#DCE4F0]">
        {/* Top Executive Header */}
        <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#DCE4F0] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            {/* Brand Mark */}
            <button
              onClick={() => setActiveTab('inicio')}
              className="flex items-center gap-2 text-left group"
              aria-label="Ir al inicio de Kibanco"
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="shrink-0 transition-transform duration-200 group-active:scale-95"
              >
                <rect width="32" height="32" rx="9" fill="#30476B" />
                <rect x="9" y="8" width="3" height="16" rx="1.5" fill="#FFFFFF" />
                <path
                  d="M22 8.5L13.5 16L22 23.5"
                  stroke="#C0B296"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-serif font-semibold text-[19px] tracking-[-0.025em] text-[#162235] leading-none">
                Kibanco
              </span>
            </button>

            {/* Right Controls: Rate Selector + Help + Assistant */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[#EDF2F8] border border-[#DCE4F0] rounded-xl p-0.5">
                <button
                  onClick={() => setActiveRateMode('BCV')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    rates.activeRateMode === 'BCV'
                      ? 'bg-[#30476B] text-white'
                      : 'text-[#526480] hover:text-[#162235]'
                  }`}
                >
                  BCV
                </button>
                <button
                  onClick={() => setActiveRateMode('PARALLEL')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    rates.activeRateMode === 'PARALLEL'
                      ? 'bg-[#6B5830] text-white'
                      : 'text-[#526480] hover:text-[#162235]'
                  }`}
                >
                  USDT
                </button>
                <button
                  onClick={() => setRatesModalOpen(true)}
                  title="Ver o ajustar tasas de cambio"
                  className="pl-2 pr-2 py-1 text-[11px] font-semibold tabular-nums text-[#30476B] flex items-center gap-1 hover:text-[#162235]"
                >
                  <span>{formatRate(currentRateNumber)}</span>
                  {isLoadingRates && <RefreshCw className="w-3 h-3 animate-spin" />}
                </button>
              </div>

              <button
                onClick={() => setKibaOpen(true)}
                className="h-9 px-2.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] flex items-center gap-1.5 text-[#30476B] hover:bg-[#DCE7F7] transition-colors"
                title="Abrir Kiba AI"
                aria-label="Abrir Kiba AI"
              >
                <PawPrint className="w-4 h-4" />
                <span className="text-xs font-semibold hidden sm:inline">
                  Kiba AI
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 pt-4 pb-28 overflow-x-hidden">
          {children}
        </main>

        {/* 5-Slot Navigation Dock */}
        <nav
          aria-label="Navegación principal"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-xl z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#DCE4F0] px-2 pt-2 pb-safe"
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
                    isActive
                      ? 'text-[#30476B] font-semibold'
                      : 'text-[#788BAB] hover:text-[#30476B]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px]">{tab.label}</span>
                </button>
              );
            })}

            {/* Center Primary '+' Action */}
            <div className="flex flex-col items-center justify-center -mt-6">
              <button
                onClick={() => setQuickAddOpen(true)}
                aria-label="Registrar movimiento"
                className="w-14 h-14 rounded-2xl bg-[#30476B] hover:bg-[#243754] text-white flex items-center justify-center shadow-[0_8px_20px_-4px_rgba(48,71,107,0.42)] border-4 border-[#FFFFFF] active:scale-95 transition-all"
              >
                <Plus className="w-7 h-7 stroke-[2.5]" />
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
                    isActive
                      ? 'text-[#30476B] font-semibold'
                      : 'text-[#788BAB] hover:text-[#30476B]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px]">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Floating Tools FAB & Global Delete Safety Net */}
        <FloatingToolsLauncher />
        <DeleteConfirmAndUndoOverlay />

        {/* Double-Back-to-Exit Toast */}
        {exitToastVisible && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[86px] z-50 flex justify-center px-4">
            <div
              role="status"
              aria-live="polite"
              className="kb-toast-enter rounded-xl bg-[#162235] text-white px-4 py-2.5 text-xs font-semibold"
            >
              Desliza o presiona atrás otra vez para salir
            </div>
          </div>
        )}

        {/* Modals & Drawers */}
        <AccountDetailSheet />
        <OnboardingCardsModal />
        <RatesOverrideModal />
        <AiAdvisorDrawer />
        <QuickAddSheet />
        <SmsParserModal />
      </div>
    </div>
  );
};
