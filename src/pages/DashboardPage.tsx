import React from 'react';
import { SafeToSpendCard } from '../components/dashboard/SafeToSpendCard';
import { KibaDailyBriefingCard } from '../components/ai/KibaDailyBriefingCard';
import { NetWorthCard } from '../components/dashboard/NetWorthCard';
import { AccountsCarousel } from '../components/dashboard/AccountsCarousel';
import { MonthlyPulseCard } from '../components/dashboard/MonthlyPulseCard';
import { SectionGuideBanner } from '../components/layout/SectionGuideBanner';

export const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-4">
      <SafeToSpendCard />
      <KibaDailyBriefingCard />
      <NetWorthCard />
      <AccountsCarousel />
      <MonthlyPulseCard />
      <SectionGuideBanner
        sectionId="inicio"
        title="Inicio · Tu centro de decisión diaria"
        description="Aquí ves cuánto puedes gastar HOY sin afectar tus metas, el diagnóstico de Kiba AI y tus saldos en tiempo real."
        steps={[
          'Usa el switch BCV / USDT arriba para ver equivalentes según la tasa que necesites.',
          'Toca "Tus Cuentas" para agregar bancos nuevos o cuadrar saldos reales en 1 clic.',
          'Toca el botón "+" en el centro para registrar por voz, SMS o manualmente.',
        ]}
      />
    </div>
  );
};
