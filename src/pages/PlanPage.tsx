import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Settings2,
} from 'lucide-react';
import { BaselineExpensesConfigurator } from '../components/budgets/BaselineExpensesConfigurator';
import { QuincenaOverviewCard } from '../components/budgets/QuincenaOverviewCard';
import { DevaluationAlertBanner } from '../components/budgets/DevaluationAlertBanner';
import { SavingsGoalsManager } from '../components/budgets/SavingsGoalsManager';
import { QuincenaCasheaBlock } from '../components/budgets/QuincenaCasheaBlock';
import { CategoryBudgetBars } from '../components/budgets/CategoryBudgetBars';
import { SectionGuideBanner } from '../components/layout/SectionGuideBanner';
import {
  buildQuincenaKey,
  getDaysInMonth,
  getQuincenaInfo,
} from '../utils/quincena';

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const PlanPage: React.FC = () => {
  const initialQ = getQuincenaInfo();
  const [selectedYear, setSelectedYear] = useState(initialQ.year);
  const [selectedMonth, setSelectedMonth] = useState(initialQ.month); // 1-12
  const [selectedHalf, setSelectedHalf] = useState<1 | 2>(initialQ.half);
  const [showBaselineConfig, setShowBaselineConfig] = useState(false);

  const activeQuincenaKey = buildQuincenaKey(
    selectedYear,
    selectedMonth,
    selectedHalf
  );
  const daysInSelectedMonth = getDaysInMonth(selectedYear, selectedMonth);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  return (
    <div className="space-y-4">
      <SectionGuideBanner
        sectionId="plan"
        title="Plan Quincenal, Metas y Gastos Base"
        description="Organiza tu quincena (1–14 o 15–31), controla tus cuotas Cashea, aparta dinero para regalos/eventos y configura tus gastos semanales en Bs o USD."
        steps={[
          'Abre "Configurar Ingresos y Gastos Semanales Base" abajo para cargar tu sueldo y gastos semanales.',
          'Crea metas o regalos en "Metas, Eventos y Regalos" para que Kibanco aparte su cuota.',
          'Toca el lápiz ✎ en el Semáforo por Categoría para fijar topes quincenales en USD.',
        ]}
      />
      {/* 1. Month Selector + Segmented Switch (1 — 14 | 15 — 31) */}
      <div className="rounded-3xl bg-[#111827] border border-[#1F2937] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mes anterior"
            className="w-8 h-8 rounded-xl bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF] hover:text-[#F9FAFB]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="text-center">
            <h1 className="text-sm font-extrabold text-[#F9FAFB]">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </h1>
            <p className="text-[10px] font-mono text-[#9CA3AF]">
              {activeQuincenaKey}
            </p>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Mes siguiente"
            className="w-8 h-8 rounded-xl bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF] hover:text-[#F9FAFB]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Quincena Switch: 1 — 14 and 15 — 31 (or actual end day of month) */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#090D16] p-1 rounded-2xl border border-[#1F2937]">
          <button
            type="button"
            onClick={() => setSelectedHalf(1)}
            className={`py-2 rounded-xl text-xs font-bold transition-all ${
              selectedHalf === 1
                ? 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/40 shadow-sm'
                : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
            }`}
          >
            1 — 14 <span className="text-[10px] opacity-75">(Q1)</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedHalf(2)}
            className={`py-2 rounded-xl text-xs font-bold transition-all ${
              selectedHalf === 2
                ? 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/40 shadow-sm'
                : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
            }`}
          >
            15 — {daysInSelectedMonth}{' '}
            <span className="text-[10px] opacity-75">(Q2)</span>
          </button>
        </div>
      </div>

      {/* 2. Card Principal de Quincena */}
      <QuincenaOverviewCard quincenaKey={activeQuincenaKey} />

      {/* 3. Alerta de Pérdida Cambiaria */}
      <DevaluationAlertBanner />

      {/* 4. Bloque Compromisos Cashea de la Quincena */}
      <QuincenaCasheaBlock quincenaKey={activeQuincenaKey} />

      {/* 5. Gestor Visual de Metas, Eventos y Regalos */}
      <SavingsGoalsManager />

      {/* 6. Semáforo Dinámico por Categoría */}
      <CategoryBudgetBars quincenaKey={activeQuincenaKey} />

      {/* 7. Configurador de Ingreso Base y Gastos Semanales Estimados */}
      <div className="rounded-3xl bg-[#111827] border border-[#1F2937] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowBaselineConfig((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#090D16]/40 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <Settings2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#F9FAFB]">
                Configurar Ingresos y Gastos Semanales Base
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                Pasaje, comidas semanales en Bs/USD y ahorro meta mensual
              </p>
            </div>
          </div>
          {showBaselineConfig ? (
            <ChevronUp className="w-4 h-4 text-[#9CA3AF]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#9CA3AF]" />
          )}
        </button>

        {showBaselineConfig && (
          <div className="p-3 pt-0 border-t border-[#1F2937]/70">
            <BaselineExpensesConfigurator />
          </div>
        )}
      </div>
    </div>
  );
};
