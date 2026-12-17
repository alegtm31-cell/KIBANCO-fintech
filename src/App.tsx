import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { AuthGateScreen } from './components/layout/AuthGateScreen';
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
import { IntegrationsPage } from './pages/tools/IntegrationsPage';
import { useFinanceStore } from './store/useFinanceStore';
import { isFirebaseConfigured, listenAuthState } from './services/firebase';

export const App: React.FC = () => {
  const {
    activeTab,
    subView,
    authUser,
    authResolved,
    hasChosenDemo,
    theme,
    rates,
    refreshLiveRates,
    hydrateFirebaseUser,
    ensureDailyBriefing,
  } = useFinanceStore();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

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
      case 'integraciones':
        return <IntegrationsPage />;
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

  if (isFirebaseConfigured && !authResolved) {
    return (
      <div className="min-h-dvh bg-[#F4F7FB] text-[#162235] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#30476B]" />
        <p className="text-xs text-[#526480]">Conectando tu espacio Kibanco...</p>
      </div>
    );
  }

  if (isFirebaseConfigured && !authUser && !hasChosenDemo) {
    return <AuthGateScreen />;
  }

  const viewKey = subView !== 'none' ? `sub-${subView}` : `tab-${activeTab}`;

  return (
    <AppShell>
      <div key={viewKey} className="kb-view-enter">
        {renderContent()}
      </div>
    </AppShell>
  );
};

export default App;
