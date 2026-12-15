import React, { useEffect } from 'react';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { PlanPage } from './pages/PlanPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ToolsPage } from './pages/ToolsPage';
import { AccountsPage } from './pages/tools/AccountsPage';
import { CasheaPage } from './pages/tools/CasheaPage';
import { ArbitragePage } from './pages/tools/ArbitragePage';
import { DebtsPage } from './pages/tools/DebtsPage';
import { ShoppingListsPage } from './pages/tools/ShoppingListsPage';
import { RecurringPage } from './pages/tools/RecurringPage';
import { CategoriesPage } from './pages/tools/CategoriesPage';
import { useFinanceStore } from './store/useFinanceStore';
import { isFirebaseConfigured, listenAuthState } from './services/firebase';

export const App: React.FC = () => {
  const {
    activeTab,
    subView,
    rates,
    refreshLiveRates,
    hydrateFirebaseUser,
    ensureDailyBriefing,
  } = useFinanceStore();

  // Auto-fetch live DolarApi rates and generate once-per-day Kiba AI Briefing on app mount
  useEffect(() => {
    const init = async () => {
      if (!rates.isManualOverride) {
        await refreshLiveRates();
      }
      await ensureDailyBriefing(false);
    };
    void init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen to Firebase Auth state when Firebase env is configured
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = listenAuthState((user) => {
      void hydrateFirebaseUser(
        user
          ? {
              uid: user.uid,
              displayName: user.displayName,
              email: user.email,
              photoURL: user.photoURL,
            }
          : null
      );
    });
    return () => unsub();
  }, [hydrateFirebaseUser]);

  const renderContent = () => {
    switch (subView) {
      case 'cuentas':
        return <AccountsPage />;
      case 'cashea':
        return <CasheaPage />;
      case 'arbitraje':
        return <ArbitragePage />;
      case 'deudas':
        return <DebtsPage />;
      case 'compras':
        return <ShoppingListsPage />;
      case 'recurrentes':
        return <RecurringPage />;
      case 'categorias':
        return <CategoriesPage />;
      case 'none':
      default:
        break;
    }

    switch (activeTab) {
      case 'inicio':
        return <DashboardPage />;
      case 'movimientos':
        return <TransactionsPage />;
      case 'plan':
        return <PlanPage />;
      case 'herramientas':
        return <ToolsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <AppShell>{renderContent()}</AppShell>;
};

export default App;
