# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Personas y profesionales en Venezuela que manejan ingresos, gastos y ahorros en múltiples monedas (`VES`, `USD`, `USDT`, `EUR`) a través de cuentas bancarias nacionales (como BNC), billeteras digitales (Binance) y efectivo en divisas, y que utilizan líneas de financiamiento a cuotas sin interés (**Cashea**, tanto Línea Principal como Línea Cotidiana) liquidadas en Bolívares a tasa oficial BCV.

## Product Purpose

Kibanco es una Progressive Web App (PWA) offline-first y sincronizada en tiempo real que actúa como copiloto financiero diario. Permite conocer con claridad cuánto se puede gastar hoy sin comprometer gastos base semanales, cuotas de Cashea, pagos recurrentes ni metas de ahorro, reduciendo la carga cognitiva de convertir tasas (`BCV` vs `USDT`) y rastrear compromisos quincenales.

## Positioning

Combina en una sola herramienta multimoneda adaptada a Venezuela: cálculo diario de presupuesto libre (*Safe-to-Spend*), gestión dual de líneas Cashea (Principal de 3–12 cuotas y Cotidiana de 1 cuota, niveles 1–6 del Club Cashea Más, iniciales flexibles y cálculo de excedente en caja a tasa BCV), arbitraje cambiario y reconciliación bancaria rápida en 1 clic sin depender de integraciones bancarias invasivas.

## Operating Context

- Uso cotidiano desde teléfono móvil (en caja antes de pagar o al revisar compromisos de quincena) y escritorio, frecuentemente en varios dispositivos sincronizados mediante Firebase Auth y Cloud Firestore con caché offline persistente.
- Ciclo financiero regido por quincenas (`Q1`: días 1–14, `Q2`: días 15–fin de mes) y vencimientos de cuotas cada 14 días.
- Coexistencia permanente de dos referencias cambiarias (`BCV` oficial para pagos formales/cuotas Cashea y `USDT` mercado para liquidez digital).

## Capabilities and Constraints

- Gestión de cuentas multimoneda (`VES`, `USD`, `USDT`, `EUR`) con reconciliación directa (con o sin movimiento de ajuste) y eliminación reversible de movimientos.
- Gestor Cashea completo: catálogo real de los 6 niveles del Club Cashea Más (Semilla, Raíz, Hoja, Tronco, Árbol, Araguaney), iniciales reducidas/flexibles (`0%` a `90%`), cupos separados de Línea Principal y Línea Cotidiana, registro de compras nuevas o ya iniciadas (sin debitar hoy), pago/adelanto a tasa BCV, marcado histórico ("Ya pagada") y reversión en 1 clic.
- Restricción de claridad: evitar exceso de detalles simultáneos, números repetidos o formularios largos abiertos a la vez; priorizar lectura inmediata de lo pendiente por pagar y cupo libre.

## Brand Commitments

- Nombre: **Kibanco** (con asistente financiero **Kiba AI**).
- Identidad visual establecida en `DESIGN.md` (Private Banking / Editorial Finance en modo *Operate*): paleta institucional de 5 colores (`#30476B` Deep Slate Navy, `#6B5830` Burnished Bronze, `#788BAB` Steel Blue, `#C0B296` Warm Sand, `#C7D5EB` Ice Periwinkle), soporte completo de modo claro y modo oscuro ejecutivo, y tríada tipográfica SF Pro + New York + SF Mono (`tabular-nums`).

## Evidence on Hand

- Aplicación en producción desplegada en Firebase Hosting (`https://kibanco.web.app`) con código fuente en `src/`, reglas de seguridad por usuario en `firestore.rules` y sistema visual documentado en `DESIGN.md`.
- Aviso de independencia: Kibanco no posee afiliación oficial con entidades bancarias ni comerciales mencionadas por el usuario en sus registros (BNC, Cashea, Binance).

## Product Principles

1. **Claridad operativa en segundos:** cada pantalla responde primero la pregunta urgente del usuario (cuánto puedo gastar hoy, qué cuota vence pronto, cuánto cupo me queda) sin duplicar cifras ni obligar a hacer scroll entre formularios.
2. **Fidelidad a la mecánica venezolana real:** respetar las reglas reales de tasas BCV/USDT, quincenas y niveles/líneas de Cashea, incluyendo registro de deudas ya iniciadas y correcciones sin ensuciar el flujo de caja del día.
3. **Sincronización confiable y offline-first:** los datos del usuario deben mantenerse consistentes en tiempo real entre dispositivos conectados y seguir operativos sin conexión.
4. **Progresión de detalle bajo demanda:** mostrar por defecto solo los compromisos activos y el resumen esencial, dejando historiales pagados, desgloses y editores de configuración accesibles en un toque.
