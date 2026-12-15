import React from 'react';
import { SafeToSpendCard } from '../components/dashboard/SafeToSpendCard';
import { KibaDailyBriefingCard } from '../components/ai/KibaDailyBriefingCard';
import { NetWorthCard } from '../components/dashboard/NetWorthCard';
import { AccountsCarousel } from '../components/dashboard/AccountsCarousel';
import { MonthlyPulseCard } from '../components/dashboard/MonthlyPulseCard';

export const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-4">
      <SafeToSpendCard />
      <KibaDailyBriefingCard />
      <NetWorthCard />
      <AccountsCarousel />
      <MonthlyPulseCard />
    </div>
  );
};
