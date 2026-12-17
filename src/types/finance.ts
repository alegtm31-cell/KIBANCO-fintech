export type CurrencyCode = 'VES' | 'USD' | 'EUR' | 'USDT';
export type DisplayCurrency = 'USD' | 'EUR' | 'USDT';
export type RateMode = 'BCV' | 'PARALLEL';
export type IncomeFrequency = 'weekly' | 'biweekly' | 'monthly';
export type BaselineFrequency = 'daily' | 'weekly' | 'monthly';
export type SubscriptionPlan = 'free' | 'founder' | 'pro';
export type GoalCategory = 'event' | 'gift' | 'party' | 'general_savings';
export type GoalPriority = 'high' | 'medium' | 'low';
export type GoalStatus = 'active' | 'postponed' | 'completed';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type TransactionSource =
  | 'manual'
  | 'sms_parser'
  | 'bank_sync'
  | 'ai_nlp'
  | 'voice'
  | 'cashea';

export interface RatesSettings {
  bcvUsd: number;
  parallelUsdt: number;
  eurBcv: number;
  lastUpdated: string; // ISO string (stored as Timestamp or ISO in Firestore)
  activeDisplayCurrency: DisplayCurrency;
  activeRateMode: RateMode;
  isManualOverride?: boolean;
}

export interface WeeklyBaselineExpense {
  id: string;
  name: string;
  amount: number;
  currency: 'VES' | 'USD' | 'USDT';
  categoryId: string;
  frequency?: BaselineFrequency;
}

export interface FinancialProfile {
  expectedIncomeAmount: number;
  expectedIncomeCurrency: 'VES' | 'USD' | 'USDT';
  incomeFrequency: IncomeFrequency;
  targetEndOfMonthSavings: number;
  weeklyBaselineExpenses: WeeklyBaselineExpense[];
}

export type CasheaLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type CasheaLineType = 'principal' | 'cotidiana';
export type CasheaInstallmentCount = 1 | 3 | 6 | 9 | 12;

export interface CasheaProfile {
  creditLineUsd: number;
  dailyLineUsd?: number; // Línea Cotidiana (1 cuota)
  defaultDownPaymentPct: number;
  level?: CasheaLevel;
}

export interface SubscriptionSettings {
  plan: SubscriptionPlan;
  dailyAiQueriesUsed: number;
  lastQueryDate: string; // YYYY-MM-DD
}

export interface SavingsGoal {
  id: string;
  name: string;
  category: GoalCategory;
  targetAmountUsd: number;
  savedAmountUsd: number;
  targetDate: string | null; // ISO date string or null
  priority: GoalPriority;
  status: GoalStatus;
  includeInSafeToSpend: boolean;
}

export interface Account {
  id: string;
  name: string;
  currency: CurrencyCode;
  balance: number;
  isPrimary: boolean;
  rateType: RateMode;
  icon: string;
  color: string;
  costBasisUsd: number;
}

export interface RatesSnapshot {
  bcv: number;
  parallel: number;
  eur: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountOriginal: number;
  currencyOriginal: CurrencyCode;
  ratesSnapshot: RatesSnapshot;
  amountUsdEquivalent: number;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  goalId: string | null;
  paymentMethod?: string | null;
  note: string;
  source: TransactionSource;
  date: string; // ISO string
  quincenaKey: string; // YYYY-MM-Q1 | YYYY-MM-Q2
}

export interface CasheaInstallment {
  number: number;
  dueDate: string; // ISO string
  amountUsd: number;
  status: 'pending' | 'paid';
  quincenaKey: string;
  paidDate?: string;
}

export interface CasheaPurchase {
  id: string;
  merchant: string;
  lineType?: CasheaLineType;
  totalAmountUsd: number;
  downPaymentUsd: number;
  financedAmountUsd: number;
  installmentsCount: CasheaInstallmentCount;
  purchaseDate: string; // ISO string
  installments: CasheaInstallment[];
}

export interface Subcategory {
  id: string;
  name: string;
  icon: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  subcategories: Subcategory[];
}

export interface QuincenaBudget {
  quincenaKey: string;
  allocations: Record<string, number>; // categoryId -> USD
}

export interface BankInboxMessage {
  id: string;
  rawText: string;
  amount: number;
  type: 'income' | 'expense';
  reference: string;
  processed: boolean;
  date: string; // ISO string
  bank?: string;
}

export interface DailyBriefingCache {
  dateKey: string; // YYYY-MM-DD
  briefingText: string;
  safeToSpendToday: number;
}

export interface ShoppingListItem {
  id: string;
  name: string;
  estimatedUsd: number;
  checked: boolean;
}

export interface ShoppingList {
  id: string;
  title: string;
  createdAt: string;
  items: ShoppingListItem[];
}

export interface RecurringPayment {
  id: string;
  name: string;
  amount: number;
  currency: CurrencyCode;
  dayOfMonth: number;
  categoryId: string;
  active: boolean;
}

export interface DebtItem {
  id: string;
  person: string;
  direction: 'payable' | 'receivable';
  totalAmountUsd: number;
  paidAmountUsd: number;
  note: string;
  dueDate: string | null;
  status: 'open' | 'settled';
}

export interface SafeToSpendResult {
  totalLiquidUsd: number;
  projectedRemainingIncomeUsd: number;
  remainingBaselineExpensesUsd: number;
  upcomingCasheaUsd: number;
  remainingRecurringUsd: number;
  reservedGoalsUsd: number;
  targetEndOfMonthSavingsUsd: number;
  freeToSpendMonthUsd: number;
  safeToSpendTodayUsd: number;
  safeToSpendTodayVes: number;
  projectedEndOfMonthUsd: number;
  daysLeftInMonth: number;
  weeksLeftInMonth: number;
  weeklyBaselineTotalUsd: number;
  monthlyBaselineTotalUsd: number;
}

export type AppTab = 'inicio' | 'movimientos' | 'plan' | 'herramientas';

export const TAB_BACK_LABELS: Record<AppTab, string> = {
  inicio: 'Inicio',
  movimientos: 'Movimientos',
  plan: 'Plan',
  herramientas: 'Herramientas',
};
export type SubView =
  | 'none'
  | 'cuentas'
  | 'cashea'
  | 'arbitraje'
  | 'deudas'
  | 'compras'
  | 'recurrentes'
  | 'categorias'
  | 'integraciones';

export interface BinanceIntegrationConfig {
  proxyUrl: string;
  apiKey: string;
  apiSecret: string;
  targetAccountId: string;
  lastSyncedAt: string | null;
  lastSpotUsdt: number;
  lastFundingUsdt: number;
}

export interface KibancoBackupPayload {
  app: 'kibanco';
  version: number;
  exportedAt: string;
  rates: RatesSettings;
  financialProfile: FinancialProfile;
  casheaProfile: CasheaProfile;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  casheaPurchases: CasheaPurchase[];
  budgets: Record<string, QuincenaBudget>;
  debts: DebtItem[];
  shoppingLists: ShoppingList[];
  recurringPayments: RecurringPayment[];
}
