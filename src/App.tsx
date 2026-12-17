import React, { Suspense, lazy, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { KibancoLogo } from './components/ui/KibancoLogo';
import { DashboardPage } from './pages/DashboardPage';
import { useFinanceStore } from './store/useFinanceStore';
import { isFirebaseConfigured, listenAuthState } from './services/firebase';

const AuthGateScreen = lazy(() =>
  import('./components/layout/AuthGateScreen').then((m) => ({
    default: m.AuthGateScreen,
  }))
);
const PlanPage = lazy(() =>
  import('./pages/PlanPage').then((m) => ({ default: m.PlanPage }))
);
const TransactionsPage = lazy(() =>
  import('./pages/TransactionsPage').then((m) => ({
    default: m.TransactionsPage,
  }))
);
const ToolsPage = lazy(() =>
  import('./pages/ToolsPage').then((m) => ({ default: m.ToolsPage }))
);
const AccountsPage = lazy(() =>
  import('./pages/tools/AccountsPage').then((m) => ({
    default: m.AccountsPage,
  }))
);
const CasheaPage = lazy(() =>
  import('./pages/tools/CasheaPage').then((m) => ({ default: m.CasheaPage }))
);
const ArbitragePage = lazy(() =>
  import('./pages/tools/ArbitragePage').then((m) => ({
    default: m.ArbitragePage,
  }))
);
const DebtsPage = lazy(() =>
  import('./pages/tools/DebtsPage').then((m) => ({ default: m.DebtsPage }))
);
const ShoppingListsPage = lazy(() =>
  import('./pages/tools/ShoppingListsPage').then((m) => ({
    default: m.ShoppingListsPage,
  }))
);
const RecurringPage = lazy(() =>
  import('./pages/tools/RecurringPage').then((m) => ({
    default: m.RecurringPage,
  }))
);
const CategoriesPage = lazy(() =>
  import('./pages/tools/CategoriesPage').then((m) => ({
    default: m.CategoriesPage,
  }))
);
const IntegrationsPage = lazy(() =>
  import('./pages/tools/IntegrationsPage').then((m) => ({
    default: m.IntegrationsPage,
  }))
);

const ViewFallback: React.FC = () => (
  <div className="py-16 flex items-center justify-center">
    <Loader2 className="w-5 h-5 animate-spin text-[#30476B]" />
  </div>
);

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
      <div className="min-h-dvh bg-[#F4F7FB] text-[#162235] flex flex-col items-center justify-center gap-4 px-4">
        <KibancoLogo
          variant="mark"
          theme="dark"
          badge
          size={48}
        />
        <div className="flex items-center gap-2 text-xs text-[#526480]">
          <Loader2 className="w-4 h-4 animate-spin text-[#30476B]" />
          <span>Conectando tu espacio Kibanco...</span>
        </div>
      </div>
    );
  }

  if (isFirebaseConfigured && !authUser && !hasChosenDemo) {
    return (
      <Suspense fallback={<ViewFallback />}>
        <AuthGateScreen />
      </Suspense>
    );
  }

  const viewKey = subView !== 'none' ? `sub-${subView}` : `tab-${activeTab}`;

  return (
    <AppShell>
      <ErrorBoundary key={viewKey}>
        <Suspense fallback={<ViewFallback />}>
          <div className="kb-view-enter">{renderContent()}</div>
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  );
};

export default App;
