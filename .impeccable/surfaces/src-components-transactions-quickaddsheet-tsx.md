---
version: 1
slug: "src-components-transactions-quickaddsheet-tsx"
primary_target: "src/components/transactions/QuickAddSheet.tsx"
related_targets: []
---

# Surface Brief — Nuevo Movimiento (QuickAddSheet)

## Mode

Operate

## Scope

`src/components/transactions/QuickAddSheet.tsx` (bottom sheet modal opened by `+` dock button).

## Audience & Task

Usuario registrando en pocos segundos un egreso, ingreso, cambio/transferencia multimoneda o compra Cashea (nueva o ya iniciada) desde el teléfono o escritorio, con soporte de voz y acceso rápido a SMS.

## Direction contract

THESIS: Una boleta operativa de registro rápido donde el monto y los 4 modos lideran arriba con jerarquía limpia, eliminando cajas anidadas y botones repetidos dentro del formulario.

OWN-WORLD: Hereda el sistema Private Banking / Editorial Finance de Kibanco (`#30476B` Navy, `#6B5830` Bronze para Cashea, `#1F6E58` positivo, `#9E3B3B` egreso, soporte de modo claro y oscuro ejecutivo), divisores de `1px`, sin tarjetas anidadas ni sombras exageradas.

STORY: Al abrir `+`, el usuario elige el modo (`Egreso | Ingreso | Cambiar | Cashea`), escribe o dicta el monto con conversión instantánea, selecciona cuenta, método y categoría en cuadrícula compacta de 2 columnas, y confirma con un CTA contextual exacto.

FIRST VIEWPORT: Cabecera limpia (`Nuevo movimiento` + accesos `Voz` / `SMS` + cerrar); selector segmentado de 4 modos; banda de monto en `SF Mono` tabular con selector de moneda integrado; formulario plano sin cajas anidadas; y botón fijo inferior adaptado al modo activo.

FORM: Bottom sheet operativo compacto con rejilla de 2 columnas y divisores de `1px`. `seed: none (unavailable)`

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
