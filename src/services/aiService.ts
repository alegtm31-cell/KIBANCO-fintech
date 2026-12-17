import { GoogleGenAI } from '@google/genai';
import type {
  Account,
  CasheaProfile,
  CasheaPurchase,
  Category,
  CurrencyCode,
  DailyBriefingCache,
  FinancialProfile,
  GoalCategory,
  QuincenaBudget,
  RatesSettings,
  RecurringPayment,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { buildCompactAiContext } from '../utils/aiContextBuilder';
import { calculateCasheaSummary } from '../utils/casheaCalculator';
import {
  convertToUsd,
  formatCurrency,
  formatRate,
  getExchangeGapPct,
  getVesDevaluationLossUsd,
} from '../utils/currency';
import { calculateSafeToSpend } from '../utils/financeAdvisor';
import { getQuincenaInfo, getQuincenaWindowByKey } from '../utils/quincena';

export interface KibaChatHistoryItem {
  role: 'user' | 'kiba';
  text: string;
}

export interface PurchaseSimulationPayload {
  concept: string;
  amountOriginal: number;
  currencyOriginal: CurrencyCode;
  amountUsd: number;
  canAffordToday: boolean;
  canAffordMonthKeepingGoals: boolean;
  shortfallKeepingGoalsUsd: number;
  freeMonthKeepingGoalsUsd: number;
  freeMonthWithoutGoalsUsd: number;
  canAffordExcludingGoals: boolean;
  primaryGoalId: string | null;
  primaryGoalName: string | null;
  suggestedAccountId: string;
  suggestedAccountName: string;
}

export type KibaAutoCalibration =
  | {
      kind: 'create_goal';
      name: string;
      category: GoalCategory;
      amount: number;
      currency: 'USD' | 'VES';
      targetDate: string | null;
    }
  | {
      kind: 'add_weekly_expense';
      name: string;
      amount: number;
      currency: 'VES' | 'USD' | 'USDT';
      categoryId: string;
    };

export interface BudgetAuditSuggestion {
  quincenaKey: string;
  categoryId: string;
  categoryName: string;
  currentLimitUsd: number;
  suggestedLimitUsd: number;
}

export interface KibaResponse {
  text: string;
  modelUsed:
    | 'capa-0-local'
    | 'gemini-3.8-flash'
    | 'gemini-3.1-flash-lite'
    | 'gemini-4-hydrogen'
    | 'gemini-2.5-flash'
    | 'gemini-2.5-flash-lite'
    | 'openrouter-free'
    | 'groq-gpt-oss-120b'
    | 'kiba-resilient-local';
  simulation?: PurchaseSimulationPayload;
  autoCalibration?: KibaAutoCalibration;
  auditSuggestions?: BudgetAuditSuggestion[];
}

export interface FullAdvisorState {
  accounts: Account[];
  rates: RatesSettings;
  profile: FinancialProfile;
  casheaProfile: CasheaProfile;
  casheaPurchases: CasheaPurchase[];
  savingsGoals: SavingsGoal[];
  transactions: Transaction[];
  categories: Category[];
  budgets: Record<string, QuincenaBudget>;
  recurringPayments?: RecurringPayment[];
}

const GEMINI_CASCADE_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
] as const;

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODEL = 'openrouter/free';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'openai/gpt-oss-120b';

const DEFAULT_AI_PROXY_URL = 'https://kibanco-fintech.vercel.app/api/ai';

async function callKibaServerProxy(
  userPrompt: string
): Promise<{ text: string; modelUsed: KibaResponse['modelUsed'] } | null> {
  const proxyUrl = (
    (import.meta.env.VITE_AI_PROXY_URL as string | undefined) ||
    DEFAULT_AI_PROXY_URL
  ).trim();
  if (!proxyUrl) return null;

  try {
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: userPrompt }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      text?: string;
      modelUsed?: KibaResponse['modelUsed'];
    };
    if (data?.ok && data.text) {
      return {
        text: data.text.trim(),
        modelUsed: data.modelUsed ?? 'gemini-2.5-flash',
      };
    }
    return null;
  } catch {
    return null;
  }
}

const KIBA_SYSTEM_PROMPT = `Eres Kiba AI, el copiloto financiero venezolano de la app Kibanco.
Reglas estrictas:
1. Responde siempre en español claro, cercano, directo y conciso (máximo 110 palabras).
2. Usa exclusivamente las cifras del JSON de contexto del usuario; no inventes saldos ni tasas.
3. En Venezuela: comercios formales y cuotas Cashea cobran en Bs a tasa BCV; si hay brecha cambiaria positiva entre USDT y BCV, pagar en Bs cambiando USDT rinde más que entregar dólares físicos a tasa BCV, salvo que el comercio dé descuento en divisas.
4. Si el usuario evalúa una compra, indica claramente si entra en su disponible protegiendo sus metas activas o cuánto le faltaría.`;

function parseFlexibleNumber(raw: string): number {
  let clean = raw.trim();
  if (clean.includes(',') && clean.includes('.')) {
    if (clean.lastIndexOf(',') > clean.lastIndexOf('.')) {
      clean = clean.replace(/\./g, '').replace(',', '.');
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (clean.includes(',')) {
    const parts = clean.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      clean = `${parts[0].replace(/\./g, '')}.${parts[1]}`;
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) {
    clean = clean.replace(/\./g, '');
  }
  return Number.parseFloat(clean);
}

function extractMoneyFromQuery(
  query: string
): { amount: number; currency: CurrencyCode } | null {
  // Match "$35", "35$", "35 usd", "35 dólares", "40 usdt", "Bs 5.000", "5000 bs"
  const prefixMatch = query.match(
    /(?:\$|USD|USDT|EUR|BS\.?|BOL[IÍ]VARES|VES)\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)/i
  );
  if (prefixMatch) {
    const token = prefixMatch[0].toUpperCase();
    const amount = parseFlexibleNumber(prefixMatch[1]);
    if (Number.isFinite(amount) && amount > 0) {
      const currency: CurrencyCode =
        token.includes('BS') || token.includes('BOL') || token.includes('VES')
          ? 'VES'
          : token.includes('USDT')
            ? 'USDT'
            : token.includes('EUR')
              ? 'EUR'
              : 'USD';
      return { amount, currency };
    }
  }

  const suffixMatch = query.match(
    /([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)\s*(\$|USD|USDT|D[OÓ]LARES|EUR|EUROS|BS\.?|BOL[IÍ]VARES|VES)\b/i
  );
  if (suffixMatch) {
    const unit = suffixMatch[2].toUpperCase();
    const amount = parseFlexibleNumber(suffixMatch[1]);
    if (Number.isFinite(amount) && amount > 0) {
      const currency: CurrencyCode =
        unit.includes('BS') || unit.includes('BOL') || unit.includes('VES')
          ? 'VES'
          : unit.includes('USDT')
            ? 'USDT'
            : unit.includes('EUR')
              ? 'EUR'
              : 'USD';
      return { amount, currency };
    }
  }

  return null;
}

function inferCategoryIdFromText(text: string): string {
  const lower = text.toLowerCase();
  if (/(pasaje|transporte|gasolina|bus|metro|uber|yummy|ridery)/.test(lower)) {
    return 'cat-transporte';
  }
  if (/(comida|almuerzo|cena|mercado|desayuno|caf[eé]|restaurante)/.test(lower)) {
    return 'cat-alimentacion';
  }
  if (/(gym|farmacia|medicina|salud|corte)/.test(lower)) {
    return 'cat-bienestar';
  }
  if (/(internet|luz|agua|datos|saldo|servicio)/.test(lower)) {
    return 'cat-servicios';
  }
  if (/(salida|cine|fiesta|juego|streaming)/.test(lower)) {
    return 'cat-entretenimiento';
  }
  return 'cat-alimentacion';
}

/**
 * Detects natural-language conversational calibration requests:
 * - "Necesito guardar $50 para un regalo el 28 de este mes"
 * - "Gasto como Bs 5.000 semanales en pasaje"
 */
export function detectConversationalCalibration(
  question: string
): KibaAutoCalibration | null {
  const clean = question.trim();
  const money = extractMoneyFromQuery(clean);
  if (!money) return null;

  // 1. Weekly baseline expense calibration
  if (
    /(gasto|semanal|semanales|a la semana|por semana|cada semana)/i.test(
      clean
    ) &&
    /(semanal|semanales|semana)/i.test(clean)
  ) {
    const conceptMatch = clean.match(
      /(?:en|de|para)\s+([a-záéíóúñ0-9\s]{3,32})$/i
    );
    const rawConcept = conceptMatch ? conceptMatch[1].trim() : 'Gasto semanal';
    const capitalized =
      rawConcept.charAt(0).toUpperCase() + rawConcept.slice(1);
    const cur: 'VES' | 'USD' | 'USDT' =
      money.currency === 'VES'
        ? 'VES'
        : money.currency === 'USDT'
          ? 'USDT'
          : 'USD';

    return {
      kind: 'add_weekly_expense',
      name: capitalized,
      amount: money.amount,
      currency: cur,
      categoryId: inferCategoryIdFromText(clean),
    };
  }

  // 2. Savings goal / event calibration
  if (
    /(guardar|ahorrar|apartar|reservar|meta|reunir)\b/i.test(clean) &&
    !/\?/.test(clean)
  ) {
    const lower = clean.toLowerCase();
    let category: GoalCategory = 'general_savings';
    if (/(regalo|cumplea[ñn]os|detalle)/.test(lower)) category = 'gift';
    else if (/(fiesta|rumba|celebraci[oó]n)/.test(lower)) category = 'party';
    else if (/(viaje|evento|concierto|salida)/.test(lower)) category = 'event';

    const nameMatch = clean.match(
      /(?:para\s+(?:un|una|el|la)?\s*)([a-záéíóúñ0-9\s]{3,34}?)(?=\s+(?:el\s+\d|antes|para\s+el|$))/i
    );
    const rawName = nameMatch
      ? nameMatch[1].trim()
      : category === 'gift'
        ? 'Regalo programado'
        : 'Meta de ahorro';
    const goalName = rawName.charAt(0).toUpperCase() + rawName.slice(1);

    // Detect "el 28 de este mes" or "el 15/01/2027"
    let targetDate: string | null = null;
    const now = new Date();
    const dayOfMonthMatch = clean.match(
      /\bel\s+([0-3]?\d)(?:\s+de\s+este\s+mes|\s+del\s+mes)?\b/i
    );
    const fullDateMatch = clean.match(/\b(\d{4})-([01]\d)-([0-3]\d)\b/);
    if (fullDateMatch) {
      targetDate = new Date(`${fullDateMatch[0]}T12:00:00`).toISOString();
    } else if (dayOfMonthMatch) {
      const day = Number.parseInt(dayOfMonthMatch[1], 10);
      if (day >= 1 && day <= 31) {
        const candidate = new Date(
          now.getFullYear(),
          now.getMonth(),
          day,
          12,
          0,
          0
        );
        if (candidate.getTime() < now.getTime()) {
          candidate.setMonth(candidate.getMonth() + 1);
        }
        targetDate = candidate.toISOString();
      }
    }

    return {
      kind: 'create_goal',
      name: goalName,
      category,
      amount: money.amount,
      currency: money.currency === 'VES' ? 'VES' : 'USD',
      targetDate,
    };
  }

  return null;
}

/**
 * Detects purchase simulator questions ("¿Puedo gastar $35 en una cena hoy?", "¿Me lo puedo permitir?")
 */
export function buildPurchaseSimulation(
  question: string,
  state: FullAdvisorState
): PurchaseSimulationPayload | null {
  const isPurchaseIntent =
    /(puedo\s+(?:gastar|comprar|pagar)|me\s+(?:lo\s+)?puedo\s+permitir|me\s+alcanza|deber[ií]a\s+(?:comprar|gastar)|vale\s+la\s+pena\s+gastar)/i.test(
      question
    );
  if (!isPurchaseIntent) return null;

  const money = extractMoneyFromQuery(question);
  if (!money) return null;

  const amountUsd = convertToUsd(
    money.amount,
    money.currency,
    state.rates,
    state.rates.activeRateMode
  );

  const safeWithGoals = calculateSafeToSpend({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
    recurringPayments: state.recurringPayments,
    includeGoalsOverride: true,
  });

  const safeNoGoals = calculateSafeToSpend({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
    recurringPayments: state.recurringPayments,
    includeGoalsOverride: false,
  });

  const activeIncludedGoals = state.savingsGoals
    .filter((g) => g.status === 'active' && g.includeInSafeToSpend)
    .sort((a, b) => {
      if (a.targetDate && b.targetDate) {
        return new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime();
      }
      return a.targetDate ? -1 : 1;
    });

  const primaryGoal = activeIncludedGoals[0] ?? null;

  const conceptMatch = question.match(
    /(?:en\s+(?:un|una|unos|unas)?\s*|comprar\s+)([a-záéíóúñ0-9\s]{3,28}?)(?=\s+(?:hoy|por|de|\?|$)|\?)/i
  );
  const rawConcept = conceptMatch ? conceptMatch[1].trim() : 'Compra consultada';
  const concept = rawConcept.charAt(0).toUpperCase() + rawConcept.slice(1);

  // Recommend best payment account based on exchange gap
  const gap = getExchangeGapPct(state.rates);
  const vesAcc =
    state.accounts.find((a) => a.currency === 'VES' && a.isPrimary) ??
    state.accounts.find((a) => a.currency === 'VES');
  const usdAcc =
    state.accounts.find((a) => a.currency === 'USD' || a.currency === 'USDT') ??
    state.accounts[0];

  const preferVes =
    gap > 4 &&
    vesAcc &&
    convertToUsd(vesAcc.balance, 'VES', state.rates, 'BCV') >= amountUsd;
  const chosenAcc = (preferVes ? vesAcc : usdAcc) ?? state.accounts[0];

  const freeWithGoals = Math.max(0, safeWithGoals.freeToSpendMonthUsd);
  const freeWithoutGoals = Math.max(0, safeNoGoals.freeToSpendMonthUsd);

  return {
    concept,
    amountOriginal: money.amount,
    currencyOriginal: money.currency,
    amountUsd: Number(amountUsd.toFixed(2)),
    canAffordToday: safeWithGoals.safeToSpendTodayUsd >= amountUsd,
    canAffordMonthKeepingGoals: freeWithGoals >= amountUsd,
    shortfallKeepingGoalsUsd: Number(
      Math.max(0, amountUsd - freeWithGoals).toFixed(2)
    ),
    freeMonthKeepingGoalsUsd: Number(freeWithGoals.toFixed(2)),
    freeMonthWithoutGoalsUsd: Number(freeWithoutGoals.toFixed(2)),
    canAffordExcludingGoals: freeWithoutGoals >= amountUsd,
    primaryGoalId: primaryGoal?.id ?? null,
    primaryGoalName: primaryGoal?.name ?? null,
    suggestedAccountId: chosenAcc?.id ?? 'acc-bnc',
    suggestedAccountName: chosenAcc?.name ?? 'BNC',
  };
}

/**
 * Layer 0 deterministic interceptor (0 tokens).
 * Handles exact balance, today's safe-to-spend, exchange rates/gap, Cashea credit,
 * and multi-currency payment strategy without touching external APIs.
 */
export function tryLayer0Interceptor(
  question: string,
  state: FullAdvisorState
): string | null {
  const q = question.toLowerCase().trim();

  // Do not intercept complex simulations, audits, or open-ended "por qué / cómo ahorro" questions
  if (
    /(puedo\s+(?:gastar|comprar)|permitir|me\s+alcanza|audita|auditar)/i.test(q)
  ) {
    return null;
  }

  const qInfo = getQuincenaInfo();
  const safe = calculateSafeToSpend({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
    recurringPayments: state.recurringPayments,
  });
  const cashea = calculateCasheaSummary(
    state.casheaProfile,
    state.casheaPurchases,
    qInfo.quincenaKey
  );
  const gap = getExchangeGapPct(state.rates);

  if (
    /^(?:¿)?(?:cu[aá]nto puedo gastar(?: hoy)?|disponible hoy|safe[- ]to[- ]spend)(?:\?)?$/i.test(
      q
    ) ||
    /(cu[aá]nto puedo gastar hoy)/i.test(q)
  ) {
    return `Hoy puedes gastar de forma segura hasta ${formatCurrency(safe.safeToSpendTodayUsd, 'USD')} (${formatCurrency(safe.safeToSpendTodayVes, 'VES')}). Tu colchón libre del resto del mes es ${formatCurrency(safe.freeToSpendMonthUsd, 'USD')} tras proteger tus gastos semanales (${formatCurrency(safe.remainingBaselineExpensesUsd, 'USD')}), Cashea (${formatCurrency(safe.upcomingCasheaUsd, 'USD')}) y tus metas activas (${formatCurrency(safe.reservedGoalsUsd, 'USD')}).`;
  }

  if (
    /(tasa hoy|tasas y brecha|brecha cambiaria|a cu[aá]nto est[aá] el bcv|a cu[aá]nto est[aá] el paralelo)/i.test(
      q
    )
  ) {
    const strategy =
      gap >= 8
        ? `Con una brecha de +${gap.toFixed(1)}%, te conviene pagar en comercios formales en Bolívares a tasa BCV (cambiando solo lo necesario desde USDT) y evitar entregar USD en efectivo sin descuento.`
        : `La brecha está moderada (+${gap.toFixed(1)}%), por lo que puedes alternar Bs y divisas sin gran penalización.`;
    return `Tasas hoy: BCV Bs ${formatRate(state.rates.bcvUsd)} | USDT Bs ${formatRate(state.rates.parallelUsdt)} | EUR BCV Bs ${formatRate(state.rates.eurBcv)}. ${strategy}`;
  }

  if (/(con qu[eé] moneda pagar|estratega de pagos|pagar con bs o divisas)/i.test(q)) {
    const vesLoss = getVesDevaluationLossUsd(state.accounts, state.rates);
    return gap >= 6
      ? `Estrategia multimoneda hoy (brecha +${gap.toFixed(1)}%): 1) En supermercados, farmacias y cuotas Cashea que cobran a BCV (${formatRate(state.rates.bcvUsd)}), paga en Bolívares desde BNC; te ahorras ~${((1 - state.rates.bcvUsd / state.rates.parallelUsdt) * 100).toFixed(1)}% frente a pagar en USD físicos. 2) Mantén tu liquidez fuerte en USDT y cambia a Bs solo lo de 2-3 días (tus Bs actuales acumulan ${formatCurrency(vesLoss, 'USD')} de devaluación).`
      : `Hoy la brecha BCV vs USDT es baja (+${gap.toFixed(1)}%). Usa primero tus Bolívares disponibles para evitar devaluación (${formatCurrency(vesLoss, 'USD')} perdida hasta ahora) y reserva divisas para ahorro o comercios con precio preferencial en USD.`;
  }

  if (/(cupo cashea|c[oó]mo est[aá] mi cupo cashea|disponible cashea)/i.test(q)) {
    const nextText = cashea.nextInstallment
      ? ` Próxima cuota: ${cashea.nextInstallment.merchant} por ${formatCurrency(cashea.nextInstallment.amountUsd, 'USD')} (≈ ${formatCurrency(cashea.nextInstallment.amountUsd * state.rates.bcvUsd, 'VES')} a BCV).`
      : '';
    return `Línea Cashea: ${formatCurrency(cashea.availableUsd, 'USD')} disponible de ${formatCurrency(cashea.creditLineUsd, 'USD')} (${formatCurrency(cashea.committedUsd, 'USD')} ocupado). En ${qInfo.quincenaKey} vencen ${formatCurrency(cashea.dueThisQuincenaUsd, 'USD')}.${nextText}`;
  }

  if (/(saldo total|resumen de mi saldo|cu[aá]nto tengo en total)/i.test(q)) {
    return `Liquidez consolidada: ${formatCurrency(safe.totalLiquidUsd, 'USD')} en ${state.accounts.length} cuentas. Proyectas cerrar el mes con ${formatCurrency(safe.projectedEndOfMonthUsd, 'USD')} después de cubrir compromisos.`;
  }

  return null;
}

/**
 * Generates deterministic Quincena Audit suggestions & summary.
 */
export function buildQuincenaAuditReport(state: FullAdvisorState): {
  summaryText: string;
  suggestions: BudgetAuditSuggestion[];
} {
  const qInfo = getQuincenaInfo();
  const win = getQuincenaWindowByKey(qInfo.quincenaKey);
  const allocations = state.budgets[qInfo.quincenaKey]?.allocations ?? {};

  const spentByCat = state.transactions
    .filter((tx) => tx.type === 'expense' && tx.quincenaKey === qInfo.quincenaKey)
    .reduce<Record<string, number>>((acc, tx) => {
      const cid = tx.categoryId ?? 'other';
      acc[cid] = (acc[cid] ?? 0) + tx.amountUsdEquivalent;
      return acc;
    }, {});

  const suggestions: BudgetAuditSuggestion[] = [];
  const findings: string[] = [];

  for (const cat of state.categories.filter((c) => c.type === 'expense')) {
    const limit = allocations[cat.id] ?? 0;
    const spent = spentByCat[cat.id] ?? 0;
    if (limit > 0) {
      const spentPct = (spent / limit) * 100;
      if (spentPct >= 100 || spentPct > win.elapsedPct + 12) {
        const projectedNeed =
          win.elapsedPct > 15
            ? Math.ceil((spent / (win.elapsedPct / 100)) / 5) * 5
            : Math.ceil((spent * 1.25) / 5) * 5;
        const suggested = Math.max(limit + 10, projectedNeed);
        suggestions.push({
          quincenaKey: qInfo.quincenaKey,
          categoryId: cat.id,
          categoryName: cat.name,
          currentLimitUsd: limit,
          suggestedLimitUsd: suggested,
        });
        findings.push(
          `• ${cat.name}: consumió ${spentPct.toFixed(0)}% del tope (${formatCurrency(spent, 'USD')}/${formatCurrency(limit, 'USD')}) con ${win.elapsedPct.toFixed(0)}% de la quincena transcurrida.`
        );
      }
    }
  }

  // Check VES weekly baselines exposure
  const vesBaselines = state.profile.weeklyBaselineExpenses.filter(
    (w) => w.currency === 'VES'
  );
  const gap = getExchangeGapPct(state.rates);
  let vesNote = '';
  if (vesBaselines.length > 0) {
    const totalVesMonthly = vesBaselines.reduce((s, w) => {
      const freq = w.frequency ?? 'weekly';
      if (freq === 'daily') return s + w.amount * 30;
      if (freq === 'monthly') return s + w.amount;
      return s + w.amount * 4.33;
    }, 0);
    const totalVesWeekly = totalVesMonthly / 4.33;
    const totalVesInUsd = convertToUsd(
      totalVesWeekly,
      'VES',
      state.rates,
      state.rates.activeRateMode
    );
    vesNote = `Tus rubros base en Bolívares (${formatCurrency(totalVesWeekly, 'VES')}/sem ≈ ${formatCurrency(totalVesInUsd, 'USD')}) están calculados a tasa ${state.rates.activeRateMode}; con una brecha de +${gap.toFixed(1)}%, conviene revisarlos cada 15 días si los precios en calle suben al ritmo USDT.`;
  }

  const header =
    findings.length > 0
      ? `Auditoría de ${qInfo.quincenaKey} (Día ${win.elapsedDays}/${win.totalDays}): detecté ${findings.length} categoría(s) con ritmo acelerado:\n${findings.join('\n')}`
      : `Auditoría de ${qInfo.quincenaKey} (Día ${win.elapsedDays}/${win.totalDays}): ¡Excelente control! Ninguna categoría supera el ritmo esperado del ${win.elapsedPct.toFixed(0)}% del tiempo transcurrido.`;

  return {
    summaryText: [header, vesNote].filter(Boolean).join('\n\n'),
    suggestions,
  };
}

function buildLocalSimulationText(sim: PurchaseSimulationPayload): string {
  const priceLabel =
    sim.currencyOriginal === 'USD'
      ? formatCurrency(sim.amountUsd, 'USD')
      : `${formatCurrency(sim.amountOriginal, sim.currencyOriginal)} (≈ ${formatCurrency(sim.amountUsd, 'USD')})`;

  if (sim.canAffordToday) {
    return `Sí puedes permitirte "${sim.concept}" por ${priceLabel} hoy mismo sin tocar tus metas ni cuotas Cashea. Entra holgadamente en tu disponible diario y te quedarían ${formatCurrency(sim.freeMonthKeepingGoalsUsd - sim.amountUsd, 'USD')} libres en el mes. Te sugiero pagarlo desde ${sim.suggestedAccountName}.`;
  }

  if (sim.canAffordMonthKeepingGoals) {
    return `Sí te alcanza para "${sim.concept}" (${priceLabel}) manteniendo todas tus metas intactas, aunque supera tu cuota ideal de un solo día. Consumiría parte del disponible libre del resto del mes (te quedarían ${formatCurrency(sim.freeMonthKeepingGoalsUsd - sim.amountUsd, 'USD')} libres). Cuenta sugerida: ${sim.suggestedAccountName}.`;
  }

  if (sim.canAffordExcludingGoals) {
    return `Si mantienes tus metas/eventos intactos, te faltarían ${formatCurrency(sim.shortfallKeepingGoalsUsd, 'USD')} para "${sim.concept}" (${priceLabel}). Sin embargo, excluyendo o posponiendo temporalmente tus metas (como "${sim.primaryGoalName ?? 'tu meta activa'}") tu disponible sube a ${formatCurrency(sim.freeMonthWithoutGoalsUsd, 'USD')} y sí podrías cubrirlo. Elige abajo cómo prefieres proceder:`;
  }

  return `Hoy no es recomendable gastar ${priceLabel} en "${sim.concept}": te faltarían ${formatCurrency(sim.shortfallKeepingGoalsUsd, 'USD')} respecto a tu saldo libre del mes, e incluso pausando tus metas solo tendrías ${formatCurrency(sim.freeMonthWithoutGoalsUsd, 'USD')} disponibles sin comprometer tus gastos semanales base o Cashea.`;
}

function isRetryableCascadeError(err: unknown): boolean {
  if (!err) return true;
  const msg = err instanceof Error ? err.message : String(err);
  // Rotate seamlessly on 429 (quota/RPM), 503 (overloaded), 404 (model preview unavailable in region/tier), or fetch/network failures
  return /(429|503|500|404|quota|rate|resource_exhausted|overloaded|unavailable|not found|fetch|network)/i.test(
    msg
  );
}

async function callGeminiModel(params: {
  apiKey: string;
  model: string;
  userPrompt: string;
}): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const response = await ai.models.generateContent({
    model: params.model,
    contents: params.userPrompt,
    config: {
      systemInstruction: KIBA_SYSTEM_PROMPT,
      temperature: 0.35,
    },
  });
  const text = response.text?.trim();
  if (!text) throw new Error('Empty Gemini response');
  return text;
}

async function callOpenRouterFallback(params: {
  apiKey: string;
  userPrompt: string;
}): Promise<string> {
  const res = await fetch(OPENROUTER_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
      'HTTP-Referer':
        typeof window !== 'undefined' ? window.location.origin : 'https://kibanco.app',
      'X-Title': 'Kibanco',
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      temperature: 0.35,
      max_tokens: 320,
      messages: [
        { role: 'system', content: KIBA_SYSTEM_PROMPT },
        { role: 'user', content: params.userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenRouter HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Empty OpenRouter response');
  return content;
}

async function callGroqFallback(params: {
  apiKey: string;
  userPrompt: string;
}): Promise<string> {
  const res = await fetch(GROQ_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.35,
      max_tokens: 320,
      messages: [
        { role: 'system', content: KIBA_SYSTEM_PROMPT },
        { role: 'user', content: params.userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Empty Groq response');
  return content;
}

/**
 * Multi-Model Cascade Router ($0.00 cost, 0 user-facing errors):
 * Layer 0 (Local 0 tokens) -> Gemini 3.8 Flash -> Gemini 3.1 Flash Lite -> Gemini 4 Hydrogen -> Groq gpt-oss-120b -> Resilient Local Fallback.
 */
export async function askKibaAi(params: {
  question: string;
  history: KibaChatHistoryItem[];
  state: FullAdvisorState;
}): Promise<KibaResponse> {
  const { question, history, state } = params;
  const cleanQ = question.trim();

  // Step A: Conversational Calibration (0 tokens, instant execution)
  const calibration = detectConversationalCalibration(cleanQ);
  if (calibration) {
    if (calibration.kind === 'create_goal') {
      const usdVal =
        calibration.currency === 'VES'
          ? convertToUsd(
              calibration.amount,
              'VES',
              state.rates,
              state.rates.activeRateMode
            )
          : calibration.amount;
      return {
        modelUsed: 'capa-0-local',
        autoCalibration: calibration,
        text: `¡Listo! Creé la meta "${calibration.name}" por ${formatCurrency(usdVal, 'USD')}${calibration.targetDate ? ` con fecha objetivo ${calibration.targetDate.slice(0, 10)}` : ''} y ya quedó integrada en tu cálculo de Safe-to-Spend.`,
      };
    }

    const usdWeekly = convertToUsd(
      calibration.amount,
      calibration.currency,
      state.rates,
      state.rates.activeRateMode
    );
    return {
      modelUsed: 'capa-0-local',
      autoCalibration: calibration,
      text: `¡Calibrado! Agregué "${calibration.name}" (${formatCurrency(calibration.amount, calibration.currency)}/sem ≈ ${formatCurrency(usdWeekly, 'USD')}/sem) a tu perfil de gastos semanales estimados.`,
    };
  }

  // Step B: Quincena Audit command
  if (/(auditar mi quincena|audita mi quincena|auditor[ií]a de quincena)/i.test(cleanQ)) {
    const audit = buildQuincenaAuditReport(state);
    return {
      modelUsed: 'capa-0-local',
      text: audit.summaryText,
      auditSuggestions: audit.suggestions,
    };
  }

  // Step C: Layer 0 deterministic fast answers (0 tokens)
  const layer0 = tryLayer0Interceptor(cleanQ, state);
  if (layer0) {
    return {
      modelUsed: 'capa-0-local',
      text: layer0,
    };
  }

  // Step D: Check if query is a "¿Me lo puedo permitir?" purchase simulation
  const simulation = buildPurchaseSimulation(cleanQ, state) ?? undefined;

  // Build compressed JSON payload (< 500 tokens) + last 6 messages sliding window
  const compactContext = buildCompactAiContext({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaProfile: state.casheaProfile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
    transactions: state.transactions,
    categories: state.categories,
    budgets: state.budgets,
  });

  const slidingHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'U' : 'K'}: ${m.text}`)
    .join('\n');

  const composedPrompt = [
    `CTX:${JSON.stringify(compactContext)}`,
    simulation ? `SIM:${JSON.stringify(simulation)}` : '',
    slidingHistory ? `HIST:\n${slidingHistory}` : '',
    `PREGUNTA:${cleanQ}`,
  ]
    .filter(Boolean)
    .join('\n');

  // Preferred Secure Path: Server-side Vercel Proxy (/api/ai) — keeps API keys out of the browser bundle
  const proxyResult = await callKibaServerProxy(composedPrompt);
  if (proxyResult) {
    return {
      text: proxyResult.text,
      modelUsed: proxyResult.modelUsed,
      simulation,
    };
  }

  const geminiKey = (
    import.meta.env.VITE_GEMINI_API_KEY as string | undefined
  )?.trim();
  const openRouterKey = (
    import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined
  )?.trim();
  const groqKey = (
    import.meta.env.VITE_GROQ_API_KEY as string | undefined
  )?.trim();

  // Layers 1-5: Gemini Cascade (independent free quotas)
  if (geminiKey) {
    for (const modelName of GEMINI_CASCADE_MODELS) {
      try {
        const aiText = await callGeminiModel({
          apiKey: geminiKey,
          model: modelName,
          userPrompt: composedPrompt,
        });
        return {
          text: aiText,
          modelUsed: modelName,
          simulation,
        };
      } catch (err) {
        if (!isRetryableCascadeError(err)) {
          break;
        }
        // Silently rotate to next model in cascade
      }
    }
  }

  // External Free Fallback A: OpenRouter (works from VE without VPN, auto-routes free models)
  if (openRouterKey) {
    try {
      const orText = await callOpenRouterFallback({
        apiKey: openRouterKey,
        userPrompt: composedPrompt,
      });
      return {
        text: orText,
        modelUsed: 'openrouter-free',
        simulation,
      };
    } catch {
      // Fall through to next fallback
    }
  }

  // External Free Fallback B: Groq (openai/gpt-oss-120b)
  if (groqKey) {
    try {
      const groqText = await callGroqFallback({
        apiKey: groqKey,
        userPrompt: composedPrompt,
      });
      return {
        text: groqText,
        modelUsed: 'groq-gpt-oss-120b',
        simulation,
      };
    } catch {
      // Fall through to resilient local engine
    }
  }

  // Resilient Local Engine (guarantees 100% uptime even offline or without API keys)
  if (simulation) {
    return {
      text: buildLocalSimulationText(simulation),
      modelUsed: 'kiba-resilient-local',
      simulation,
    };
  }

  const gap = getExchangeGapPct(state.rates);
  const safe = calculateSafeToSpend({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
    recurringPayments: state.recurringPayments,
  });

  return {
    modelUsed: 'kiba-resilient-local',
    text: `Según tu contexto actual: dispones de ${formatCurrency(safe.safeToSpendTodayUsd, 'USD')} hoy (${formatCurrency(safe.freeToSpendMonthUsd, 'USD')} libres en el mes) y una brecha cambiaria de +${gap.toFixed(1)}%. Puedes preguntarme "¿Puedo gastar $35 en una cena hoy?", decirme "Necesito guardar $50 para un regalo el 28 de este mes" o tocar "Auditar mi quincena".`,
  };
}

/**
 * Proactive Daily Briefing generator (cached per YYYY-MM-DD in ai_cache/daily_briefing).
 */
export async function buildDailyKibaBriefing(
  state: FullAdvisorState
): Promise<DailyBriefingCache> {
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const qInfo = getQuincenaInfo(now);
  const win = getQuincenaWindowByKey(qInfo.quincenaKey, now);

  const safe = calculateSafeToSpend({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
    now,
  });

  // 1. VES liquidity & devaluation check
  const vesTotal = state.accounts
    .filter((a) => a.currency === 'VES')
    .reduce((s, a) => s + a.balance, 0);
  const vesUsd = convertToUsd(vesTotal, 'VES', state.rates, 'BCV');
  const vesLoss = getVesDevaluationLossUsd(state.accounts, state.rates);

  // 2. Cashea installments due within 48h (or soonest in quincena)
  const urgentCashea = state.casheaPurchases
    .flatMap((p) =>
      p.installments
        .filter((i) => i.status === 'pending')
        .map((i) => ({
          merchant: p.merchant,
          amountUsd: i.amountUsd,
          hoursLeft: (new Date(i.dueDate).getTime() - now.getTime()) / 3600000,
        }))
    )
    .filter((i) => i.hoursLeft <= 96)
    .sort((a, b) => a.hoursLeft - b.hoursLeft)[0];

  // 3. Weekly real vs estimated comparison
  const quincenaSpentUsd = state.transactions
    .filter((t) => t.type === 'expense' && t.quincenaKey === qInfo.quincenaKey)
    .reduce((s, t) => s + t.amountUsdEquivalent, 0);
  const realWeeklyUsd = quincenaSpentUsd / Math.max(0.5, win.elapsedDays / 7);

  const pieces: string[] = [
    `Hoy tu gasto seguro es ${formatCurrency(safe.safeToSpendTodayUsd, 'USD')} (${formatCurrency(safe.safeToSpendTodayVes, 'VES')}) con metas protegidas.`,
  ];

  if (urgentCashea) {
    pieces.push(
      `Atención Cashea: cuota de ${urgentCashea.merchant} por ${formatCurrency(urgentCashea.amountUsd, 'USD')} vence pronto (≈ ${formatCurrency(urgentCashea.amountUsd * state.rates.bcvUsd, 'VES')} a BCV).`
    );
  }

  if (vesUsd > 120 || vesLoss > 3) {
    pieces.push(
      `Tienes ${formatCurrency(vesTotal, 'VES')} en Bolívares (pérdida acumulada ${formatCurrency(vesLoss, 'USD')}); prioriza usarlos en pagos a BCV.`
    );
  }

  pieces.push(
    `Ritmo semanal: real ${formatCurrency(realWeeklyUsd, 'USD')}/sem vs estimado ${formatCurrency(safe.weeklyBaselineTotalUsd, 'USD')}/sem.`
  );

  const deterministicBriefing = pieces.join(' ');

  // Optionally polish via secure server proxy (or dev-only Gemini key), falling back to deterministic text seamlessly
  const compactForBriefing = buildCompactAiContext({
    accounts: state.accounts,
    rates: state.rates,
    profile: state.profile,
    casheaProfile: state.casheaProfile,
    casheaPurchases: state.casheaPurchases,
    savingsGoals: state.savingsGoals,
    transactions: state.transactions,
    categories: state.categories,
    budgets: state.budgets,
  });
  const briefingPrompt = `Genera el briefing matutino de hoy (máx 75 palabras, un solo párrafo fluido) con: gasto seguro hoy, alerta de Bs si aplica, próxima cuota Cashea en Bs a BCV, y gasto semanal real vs estimado. Datos: ${JSON.stringify(compactForBriefing)}`;

  const proxyBriefing = await callKibaServerProxy(briefingPrompt);
  if (proxyBriefing?.text) {
    return {
      dateKey,
      briefingText: proxyBriefing.text,
      safeToSpendToday: Number(safe.safeToSpendTodayUsd.toFixed(2)),
    };
  }

  const geminiKey = (
    import.meta.env.VITE_GEMINI_API_KEY as string | undefined
  )?.trim();
  if (geminiKey) {
    try {
      const polished = await callGeminiModel({
        apiKey: geminiKey,
        model: GEMINI_CASCADE_MODELS[0],
        userPrompt: briefingPrompt,
      });
      return {
        dateKey,
        briefingText: polished,
        safeToSpendToday: Number(safe.safeToSpendTodayUsd.toFixed(2)),
      };
    } catch {
      // Fallback cleanly to deterministic briefing
    }
  }

  return {
    dateKey,
    briefingText: deterministicBriefing,
    safeToSpendToday: Number(safe.safeToSpendTodayUsd.toFixed(2)),
  };
}
