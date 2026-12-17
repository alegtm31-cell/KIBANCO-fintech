import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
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
  const [planTab, setPlanTab] = useState<'resumen' | 'categorias' | 'metas'>(
    'resumen'
  );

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
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mes anterior"
            className="w-8 h-8 rounded-lg bg-[#EDF2F8] flex items-center justify-center text-[#526480] hover:text-[#162235]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <h1 className="text-sm font-bold text-[#162235]">
            {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
          </h1>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Mes siguiente"
            className="w-8 h-8 rounded-lg bg-[#EDF2F8] flex items-center justify-center text-[#526480] hover:text-[#162235]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Quincena Switch: 1 — 14 and 15 — 31 */}
        <div className="grid grid-cols-2 gap-1 bg-[#EDF2F8] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setSelectedHalf(1)}
            className={`py-1.5 rounded-lg text-xs font-bold transition-colors ${
              selectedHalf === 1
                ? 'bg-[#FFFFFF] text-[#30476B]'
                : 'text-[#526480] hover:text-[#162235]'
            }`}
          >
            1 — 14
          </button>
          <button
            type="button"
            onClick={() => setSelectedHalf(2)}
            className={`py-1.5 rounded-lg text-xs font-bold transition-colors ${
              selectedHalf === 2
                ? 'bg-[#FFFFFF] text-[#30476B]'
                : 'text-[#526480] hover:text-[#162235]'
            }`}
          >
            15 — {daysInSelectedMonth}
          </button>
        </div>
      </div>

      {/* 2. Card Principal de Quincena */}
      <QuincenaOverviewCard quincenaKey={activeQuincenaKey} />

      {/* 3. Alerta de Pérdida Cambiaria (solo si hay pérdida) */}
      <DevaluationAlertBanner />

      {/* 4. Pestañas de Plan para evitar scroll largo */}
      <div
        role="tablist"
        aria-label="Secciones de Plan"
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EDF2F8]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={planTab === 'resumen'}
          onClick={() => setPlanTab('resumen')}
          className={`py-2 rounded-lg text-xs font-bold transition-colors ${
            planTab === 'resumen'
              ? 'bg-[#FFFFFF] text-[#162235]'
              : 'text-[#526480] hover:text-[#162235]'
          }`}
        >
          Cashea
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={planTab === 'categorias'}
          onClick={() => setPlanTab('categorias')}
          className={`py-2 rounded-lg text-xs font-bold transition-colors ${
            planTab === 'categorias'
              ? 'bg-[#FFFFFF] text-[#162235]'
              : 'text-[#526480] hover:text-[#162235]'
          }`}
        >
          Categorías
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={planTab === 'metas'}
          onClick={() => setPlanTab('metas')}
          className={`py-2 rounded-lg text-xs font-bold transition-colors ${
            planTab === 'metas'
              ? 'bg-[#FFFFFF] text-[#162235]'
              : 'text-[#526480] hover:text-[#162235]'
          }`}
        >
          Metas y Base
        </button>
      </div>

      {planTab === 'resumen' && (
        <QuincenaCasheaBlock quincenaKey={activeQuincenaKey} />
      )}

      {planTab === 'categorias' && (
        <CategoryBudgetBars quincenaKey={activeQuincenaKey} />
      )}

      {planTab === 'metas' && (
        <div className="space-y-4">
          <SavingsGoalsManager />
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-3">
            <BaselineExpensesConfigurator />
          </div>
        </div>
      )}
    </div>
  );
};
