# Kibanco — Copiloto Financiero Multimoneda VE + Kiba AI

**Kibanco** es una Progressive Web App (PWA) de finanzas personales diseñada para la realidad económica venezolana: conversión multimoneda en tiempo real (`VES`, `USD`, `EUR`, `USDT`), proyección de saldo libre diario (**Safe-to-Spend**), gestión de gastos semanales estimados en Bolívares/Divisas, bóvedas de ahorro y eventos, control de compras a cuotas (**Cashea**), pérdida cambiaria, sincronización bancaria en modo lectura (BNC) y copiloto **Kiba AI** con enrutamiento multi-modelo a coste \$0.00.

## Stack Tecnológico

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4
- **Iconos y Gráficas:** Lucide React + Recharts
- **Estado Global:** Zustand (con persistencia local de preferencias)
- **Backend & Offline-First:** Firebase Auth (Google Sign-In) + Cloud Firestore con `persistentLocalCache()` + Firebase Hosting
- **PWA:** `vite-plugin-pwa` (`display: standalone`)
- **IA (Coste \$0.00):** Motor determinista local + Google Gemini (`@google/genai`) + fallback gratuito a Groq (`openai/gpt-oss-120b`)

## Instalación y Desarrollo Local

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env.local
# Edita .env.local con tus credenciales de Firebase, Gemini y Groq.
# Nota: Si dejas .env.local vacío, Kibanco arranca en Modo Local/Demo interactivo.

# 3. Levantar entorno de desarrollo
npm run dev

# 4. Compilar para producción
npm run build
```

## Configuración de Firebase y Despliegue

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. Activa **Authentication -> Sign-in method -> Google**.
3. Activa **Cloud Firestore** en modo producción.
4. Instala Firebase CLI y despliega reglas + Hosting:

```bash
npm install -g firebase-tools
firebase login
firebase use --add   # Selecciona tu proyecto de Firebase
firebase deploy --only firestore:rules
npm run build
firebase deploy --only hosting
```

## Estructura del Proyecto

```text
src/
├── components/
│   ├── ai/            # Copiloto Kiba AI (AiAdvisorDrawer, simulador interactivo, auditoría y briefing diario)
│   ├── budgets/       # Plan Quincenal (1-14 / 15-31), metas/eventos, cuotas Cashea, pérdida cambiaria y semáforo por categoría
│   ├── dashboard/     # Safe-to-Spend, resumen patrimonial, carrusel de cuentas
│   ├── layout/        # AppShell Deep Midnight, Header y Dock Bar de 5 espacios
│   ├── tools/         # Cashea, arbitraje, cuentas BNC y utilidades
│   └── transactions/  # Movimientos (Lista/Calendario), Bottom Sheet 4 modos (Egreso/Ingreso/Cambio/Cashea) y Parser SMS VE
└── pages/
    └── tools/         # Cuentas/Sync BNC, Gestor Cashea, Arbitraje VE, Pagar/Cobrar, Lista de Compras y Recurrentes
├── services/          # firebase.ts, ratesService.ts, aiService.ts, exportService.ts
├── store/             # useFinanceStore.ts (Zustand + sync Firestore/Local)
├── types/             # finance.ts (Esquema completo Firestore)
└── utils/             # currency.ts, quincena.ts, financeAdvisor.ts, casheaCalculator.ts, smsParser.ts, aiContextBuilder.ts
```

## Aviso Legal e Independencia

Kibanco es una herramienta independiente de gestión financiera personal. No tiene afiliación, patrocinio ni integración oficial directa con entidades bancarias ni plataformas comerciales (BNC, Cashea, Binance, etc.).
