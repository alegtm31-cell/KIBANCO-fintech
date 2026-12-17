---
version: 1
slug: "src-components-dashboard-accountdetailsheet-tsx"
primary_target: "src/components/dashboard/AccountDetailSheet.tsx"
related_targets: []
---

# Surface Brief — Detalle de Cuenta (AccountDetailSheet)

## Mode

Operate

## Scope

`src/components/dashboard/AccountDetailSheet.tsx` (interactive bottom sheet opened from `AccountsCarousel`).

## Audience & Task

Usuario tocando una de sus cuentas (BNC, Binance, Divisas) para revisar al instante su saldo, entradas/salidas y cada movimiento de esa cuenta, con acceso en 1 toque a registrar un movimiento o actualizar el saldo real.

## Direction contract

THESIS: Una libreta de movimientos por cuenta limpia y sin cajas anidadas, con filtro rápido (`Todos | Entradas | Salidas`) y acciones directas integradas en la cabecera.

OWN-WORLD: Hereda íntegramente Kibanco (`#30476B` Navy, `#1F6E58` entradas, `#9E3B3B` salidas, divisores `1px` en `#EDF2F8`, tipografía `SF Pro` + `New York` + `SF Mono` `tabular-nums`, soporte claro y oscuro).

STORY: Al tocar la tarjeta de una cuenta, el usuario lee arriba su saldo exacto, cuánto entró y salió, y recorre o filtra sus movimientos debajo, pudiendo registrar un movimiento o cuadrar el saldo en un toque.

FIRST VIEWPORT: Cabecera con nombre de cuenta, etiqueta de moneda/tasa, saldo principal tabular e indicadores inline de Entradas/Salidas; fila de dos acciones directas (`Registrar` | `Actualizar saldo`); selector segmentado compacto (`Todos | Entradas | Salidas`) sobre la lista cronológica de movimientos con divisores de `1px`.

FORM: Bottom sheet plano de libreta bancaria sin tarjetas ni cajas anidadas. `seed: none (unavailable)`

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
