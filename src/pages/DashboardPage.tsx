import React from 'react';
import { SafeToSpendCard } from '../components/dashboard/SafeToSpendCard';
import { NetWorthCard } from '../components/dashboard/NetWorthCard';
import { AccountsCarousel } from '../components/dashboard/AccountsCarousel';
import { MonthlyPulseCard } from '../components/dashboard/MonthlyPulseCard';

export const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-4">
      <SafeToSpendCard />
      <NetWorthCard />
      <AccountsCarousel />
      <MonthlyPulseCard />
    </div>
  );
};
