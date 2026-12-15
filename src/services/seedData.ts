import type {
  Account,
  BankInboxMessage,
  CasheaProfile,
  CasheaPurchase,
  Category,
  FinancialProfile,
  QuincenaBudget,
  RatesSettings,
  SavingsGoal,
  SubscriptionSettings,
  Transaction,
} from '../types/finance';
import { buildQuincenaKey, getQuincenaKey } from '../utils/quincena';

export const DEFAULT_RATES: RatesSettings = {
  bcvUsd: 52.45,
  parallelUsdt: 61.8,
  eurBcv: 56.9,
  lastUpdated: new Date().toISOString(),
  activeDisplayCurrency: 'USD',
  activeRateMode: 'BCV',
  isManualOverride: false,
};

export const DEFAULT_SUBSCRIPTION: SubscriptionSettings = {
  plan: 'founder',
  dailyAiQueriesUsed: 0,
  lastQueryDate: new Date().toISOString().slice(0, 10),
};

export const DEFAULT_CASHEA_PROFILE: CasheaProfile = {
  creditLineUsd: 300,
  defaultDownPaymentPct: 40,
};

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'cat-casa',
    name: 'Casa',
    type: 'expense',
    icon: 'Home',
    color: '#38BDF8',
    subcategories: [
      { id: 'sub-alquiler', name: 'Alquiler / Condominio', icon: 'Building2' },
      { id: 'sub-hogar', name: 'Artículos del hogar', icon: 'Lamp' },
    ],
  },
  {
    id: 'cat-alimentacion',
    name: 'Alimentación',
    type: 'expense',
    icon: 'Utensils',
    color: '#10B981',
    subcategories: [
      { id: 'sub-mercado', name: 'Mercado / Supermercado', icon: 'ShoppingCart' },
      { id: 'sub-comida-calle', name: 'Comida fuera', icon: 'Coffee' },
    ],
  },
  {
    id: 'cat-transporte',
    name: 'Transporte',
    type: 'expense',
    icon: 'Bus',
    color: '#FBBF24',
    subcategories: [
      { id: 'sub-pasaje', name: 'Pasaje / Transporte público', icon: 'Bus' },
      { id: 'sub-gasolina', name: 'Gasolina / Rides', icon: 'Fuel' },
    ],
  },
  {
    id: 'cat-bienestar',
    name: 'Bienestar',
    type: 'expense',
    icon: 'HeartPulse',
    color: '#F472B6',
    subcategories: [
      { id: 'sub-farmacia', name: 'Farmacia / Salud', icon: 'Pill' },
      { id: 'sub-gym', name: 'Deporte / Cuidado personal', icon: 'Dumbbell' },
    ],
  },
  {
    id: 'cat-entretenimiento',
    name: 'Entretenimiento',
    type: 'expense',
    icon: 'Sparkles',
    color: '#A78BFA',
    subcategories: [
      { id: 'sub-salidas', name: 'Salidas / Cine', icon: 'Ticket' },
      { id: 'sub-streaming', name: 'Suscripciones', icon: 'Tv' },
    ],
  },
  {
    id: 'cat-servicios',
    name: 'Servicios',
    type: 'expense',
    icon: 'Zap',
    color: '#60A5FA',
    subcategories: [
      { id: 'sub-internet', name: 'Internet / Datos', icon: 'Wifi' },
      { id: 'sub-luz-agua', name: 'Luz / Agua / Aseo', icon: 'Lightbulb' },
    ],
  },
  {
    id: 'cat-cashea',
    name: 'Cuotas Cashea',
    type: 'expense',
    icon: 'CreditCard',
    color: '#FBBF24',
    subcategories: [
      { id: 'sub-cashea-inicial', name: 'Inicial Cashea', icon: 'Wallet' },
      { id: 'sub-cashea-cuota', name: 'Pago de cuota', icon: 'CalendarCheck' },
    ],
  },
  {
    id: 'cat-metas',
    name: 'Metas y Eventos',
    type: 'expense',
    icon: 'Target',
    color: '#34D399',
    subcategories: [
      { id: 'sub-regalos', name: 'Regalos', icon: 'Gift' },
      { id: 'sub-eventos', name: 'Fiestas / Eventos', icon: 'PartyPopper' },
    ],
  },
  {
    id: 'cat-salario',
    name: 'Ingreso Base',
    type: 'income',
    icon: 'Briefcase',
    color: '#34D399',
    subcategories: [
      { id: 'sub-quincena', name: 'Quincena / Nómina', icon: 'Banknote' },
      { id: 'sub-bono', name: 'Bonificación', icon: 'Award' },
    ],
  },
  {
    id: 'cat-extra',
    name: 'Ingresos Extras',
    type: 'income',
    icon: 'TrendingUp',
    color: '#38BDF8',
    subcategories: [
      { id: 'sub-freelance', name: 'Freelance / Ventas', icon: 'Laptop' },
    ],
  },
];

export const NEW_USER_ACCOUNTS: Account[] = [
  {
    id: 'acc-bnc',
    name: 'BNC',
    currency: 'VES',
    balance: 0,
    isPrimary: true,
    rateType: 'BCV',
    icon: 'Landmark',
    color: '#38BDF8',
    costBasisUsd: 0,
  },
  {
    id: 'acc-efectivo-bs',
    name: 'Efectivo Bs',
    currency: 'VES',
    balance: 0,
    isPrimary: false,
    rateType: 'BCV',
    icon: 'Banknote',
    color: '#60A5FA',
    costBasisUsd: 0,
  },
  {
    id: 'acc-binance',
    name: 'Binance USDT',
    currency: 'USDT',
    balance: 0,
    isPrimary: false,
    rateType: 'PARALLEL',
    icon: 'Coins',
    color: '#FBBF24',
    costBasisUsd: 0,
  },
  {
    id: 'acc-efectivo-usd',
    name: 'Efectivo USD',
    currency: 'USD',
    balance: 0,
    isPrimary: false,
    rateType: 'BCV',
    icon: 'DollarSign',
    color: '#10B981',
    costBasisUsd: 0,
  },
];

export const NEW_USER_FINANCIAL_PROFILE: FinancialProfile = {
  expectedIncomeAmount: 0,
  expectedIncomeCurrency: 'USD',
  incomeFrequency: 'biweekly',
  targetEndOfMonthSavings: 0,
  weeklyBaselineExpenses: [],
};

// ============================================================
// Demo / Local Preview Data (active when Firebase env is empty)
// ============================================================
function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function daysFromNowIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export const DEMO_ACCOUNTS: Account[] = [
  {
    id: 'acc-bnc',
    name: 'BNC',
    currency: 'VES',
    balance: 14850,
    isPrimary: true,
    rateType: 'BCV',
    icon: 'Landmark',
    color: '#38BDF8',
    costBasisUsd: 298.5, // slightly higher than current USD value -> realistic devaluation delta
  },
  {
    id: 'acc-efectivo-bs',
    name: 'Efectivo Bs',
    currency: 'VES',
    balance: 1950,
    isPrimary: false,
    rateType: 'BCV',
    icon: 'Banknote',
    color: '#60A5FA',
    costBasisUsd: 38.2,
  },
  {
    id: 'acc-binance',
    name: 'Binance USDT',
    currency: 'USDT',
    balance: 245.5,
    isPrimary: false,
    rateType: 'PARALLEL',
    icon: 'Coins',
    color: '#FBBF24',
    costBasisUsd: 245.5,
  },
  {
    id: 'acc-efectivo-usd',
    name: 'Efectivo USD',
    currency: 'USD',
    balance: 160,
    isPrimary: false,
    rateType: 'BCV',
    icon: 'DollarSign',
    color: '#10B981',
    costBasisUsd: 160,
  },
];

export const DEMO_FINANCIAL_PROFILE: FinancialProfile = {
  expectedIncomeAmount: 320,
  expectedIncomeCurrency: 'USD',
  incomeFrequency: 'biweekly',
  targetEndOfMonthSavings: 100,
  weeklyBaselineExpenses: [
    {
      id: 'wbe-1',
      name: 'Pasaje semanal',
      amount: 1400,
      currency: 'VES',
      categoryId: 'cat-transporte',
    },
    {
      id: 'wbe-2',
      name: 'Comida / Almuerzos calle',
      amount: 2600,
      currency: 'VES',
      categoryId: 'cat-alimentacion',
    },
    {
      id: 'wbe-3',
      name: 'Salidas / Café fin de semana',
      amount: 15,
      currency: 'USD',
      categoryId: 'cat-entretenimiento',
    },
  ],
};

export const DEMO_SAVINGS_GOALS: SavingsGoal[] = [
  {
    id: 'goal-1',
    name: 'Regalo cumpleaños mamá',
    category: 'gift',
    targetAmountUsd: 60,
    savedAmountUsd: 25,
    targetDate: daysFromNowIso(12),
    priority: 'high',
    status: 'active',
    includeInSafeToSpend: true,
  },
  {
    id: 'goal-2',
    name: 'Fondo de emergencia',
    category: 'general_savings',
    targetAmountUsd: 400,
    savedAmountUsd: 180,
    targetDate: null,
    priority: 'medium',
    status: 'active',
    includeInSafeToSpend: true,
  },
];

export const DEMO_CASHEA_PURCHASES: CasheaPurchase[] = [
  {
    id: 'cashea-1',
    merchant: 'Farmatodo',
    totalAmountUsd: 90,
    downPaymentUsd: 36,
    financedAmountUsd: 54,
    installmentsCount: 3,
    purchaseDate: daysAgoIso(10),
    installments: [
      {
        number: 1,
        dueDate: daysFromNowIso(4),
        amountUsd: 18,
        status: 'pending',
        quincenaKey: getQuincenaKey(new Date(Date.now() + 4 * 86400000)),
      },
      {
        number: 2,
        dueDate: daysFromNowIso(18),
        amountUsd: 18,
        status: 'pending',
        quincenaKey: getQuincenaKey(new Date(Date.now() + 18 * 86400000)),
      },
      {
        number: 3,
        dueDate: daysFromNowIso(32),
        amountUsd: 18,
        status: 'pending',
        quincenaKey: getQuincenaKey(new Date(Date.now() + 32 * 86400000)),
      },
    ],
  },
];

export const DEMO_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    type: 'income',
    amountOriginal: 320,
    currencyOriginal: 'USDT',
    ratesSnapshot: { bcv: 52.45, parallel: 61.8, eur: 56.9 },
    amountUsdEquivalent: 320,
    accountId: 'acc-binance',
    toAccountId: null,
    categoryId: 'cat-salario',
    subcategoryId: 'sub-quincena',
    goalId: null,
    note: 'Pago quincenal',
    source: 'manual',
    date: daysAgoIso(5),
    quincenaKey: getQuincenaKey(new Date(Date.now() - 5 * 86400000)),
  },
  {
    id: 'tx-2',
    type: 'expense',
    amountOriginal: 3420,
    currencyOriginal: 'VES',
    ratesSnapshot: { bcv: 52.45, parallel: 61.8, eur: 56.9 },
    amountUsdEquivalent: 65.2,
    accountId: 'acc-bnc',
    toAccountId: null,
    categoryId: 'cat-alimentacion',
    subcategoryId: 'sub-mercado',
    goalId: null,
    note: 'Mercado semanal Gama',
    source: 'bank_sync',
    date: daysAgoIso(3),
    quincenaKey: getQuincenaKey(new Date(Date.now() - 3 * 86400000)),
  },
  {
    id: 'tx-3',
    type: 'expense',
    amountOriginal: 36,
    currencyOriginal: 'USD',
    ratesSnapshot: { bcv: 52.45, parallel: 61.8, eur: 56.9 },
    amountUsdEquivalent: 36,
    accountId: 'acc-efectivo-usd',
    toAccountId: null,
    categoryId: 'cat-cashea',
    subcategoryId: 'sub-cashea-inicial',
    goalId: null,
    note: 'Inicial Cashea — Farmatodo',
    source: 'cashea',
    date: daysAgoIso(2),
    quincenaKey: getQuincenaKey(new Date(Date.now() - 2 * 86400000)),
  },
  {
    id: 'tx-4',
    type: 'expense',
    amountOriginal: 680,
    currencyOriginal: 'VES',
    ratesSnapshot: { bcv: 52.45, parallel: 61.8, eur: 56.9 },
    amountUsdEquivalent: 12.96,
    accountId: 'acc-bnc',
    toAccountId: null,
    categoryId: 'cat-transporte',
    subcategoryId: 'sub-pasaje',
    goalId: null,
    note: 'Recarga pasaje + traslado',
    source: 'sms_parser',
    date: daysAgoIso(1),
    quincenaKey: getQuincenaKey(new Date(Date.now() - 1 * 86400000)),
  },
  {
    id: 'tx-5',
    type: 'expense',
    amountOriginal: 25,
    currencyOriginal: 'USDT',
    ratesSnapshot: { bcv: 52.45, parallel: 61.8, eur: 56.9 },
    amountUsdEquivalent: 25,
    accountId: 'acc-binance',
    toAccountId: null,
    categoryId: 'cat-servicios',
    subcategoryId: 'sub-internet',
    goalId: null,
    note: 'Fibra óptica mensual',
    source: 'manual',
    date: daysAgoIso(0),
    quincenaKey: getQuincenaKey(new Date()),
  },
];

export const DEMO_BANK_INBOX: BankInboxMessage[] = [
  {
    id: 'inbox-1',
    rawText:
      'BNC Informa: Pago Móvil enviado por Bs. 845,00 a 0414-***8821 Ref: 00482910. Gracias por usar BNC.',
    amount: 845,
    type: 'expense',
    reference: '00482910',
    processed: false,
    date: daysAgoIso(0),
    bank: 'BNC',
  },
  {
    id: 'inbox-2',
    rawText:
      'BNC Informa: Recibiste un Pago Móvil por Bs. 2.150,00 Ref: 00482994 en tu cuenta corriente.',
    amount: 2150,
    type: 'income',
    reference: '00482994',
    processed: false,
    date: daysAgoIso(0),
    bank: 'BNC',
  },
];

const _now = new Date();
const _q1Key = buildQuincenaKey(_now.getFullYear(), _now.getMonth() + 1, 1);
const _q2Key = buildQuincenaKey(_now.getFullYear(), _now.getMonth() + 1, 2);

export const DEMO_BUDGETS: Record<string, QuincenaBudget> = {
  [_q1Key]: {
    quincenaKey: _q1Key,
    allocations: {
      'cat-alimentacion': 110,
      'cat-transporte': 35,
      'cat-servicios': 30,
      'cat-entretenimiento': 35,
      'cat-cashea': 40,
    },
  },
  [_q2Key]: {
    quincenaKey: _q2Key,
    allocations: {
      'cat-alimentacion': 120,
      'cat-transporte': 35,
      'cat-servicios': 35,
      'cat-entretenimiento': 40,
      'cat-cashea': 36,
      'cat-metas': 35,
    },
  },
};
