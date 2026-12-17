---
version: 1
slug: "src-pages-tools-casheapage-tsx"
primary_target: "src/pages/tools/CasheaPage.tsx"
related_targets: []
---

# Surface Brief — Gestor Cashea

## Mode

Operate

## Scope

`src/pages/tools/CasheaPage.tsx` (sub-view `cashea` under Herramientas).

## Audience & Task

Usuario de Kibanco revisando sus líneas de crédito Cashea (Principal y Cotidiana), pagando o adelantando próximas cuotas en Bs a tasa BCV, o simulando/registrando una compra nueva o ya iniciada sin saturación visual.

## Direction contract

THESIS: Una mesa de liquidación quincenal limpia donde el cupo disponible de ambas líneas y el cronograma cronológico de cuotas pendientes lideran el primer vistazo, rechazando el apilamiento vertical de tres formularios largos abiertos al mismo tiempo.

OWN-WORLD: Hereda íntegramente el sistema Private Banking / Editorial Finance de Kibanco (`#30476B` Navy, `#6B5830` Bronze para acciones y compromisos Cashea, `#C0B296` Sand, `#C7D5EB` Periwinkle, `#1F6E58` positivo, con modo oscuro ejecutivo), paneles arquitectónicos `rounded-2xl` sin tarjetas anidadas, divisores horizontales de `1px` y cifras tabulares en `SF Mono`.

STORY: En menos de tres segundos el usuario lee cuánto cupo libre tiene en su Línea Principal y su Línea Cotidiana, cuál es su nivel del Club Cashea Más, qué cuotas vencen a continuación en USD y Bs (BCV) y desde qué cuenta las liquidará; con un cambio de pestaña pasa al simulador de caja y registro de compras (nuevas o ya iniciadas).

FIRST VIEWPORT: Barra superior de retorno + tasa BCV; panel compacto dual de cupos (Línea Principal y Línea Cotidiana lado a lado con barras de ocupación y botón de edición desplegable); control segmentado de dos pestañas (`Mis Cuotas` activa por defecto | `Simular / Registrar`); y en `Mis Cuotas`, selector de cuenta de pago + cronograma cronológico de próximas cuotas pendientes con acción directa (`Pagar` y `Ya pagada`), seguido por las compras agrupadas con sus cuotas pagadas colapsadas bajo demanda.

FORM: Estructura operativa por pestañas con cronograma cronológico de vencimientos y compras colapsables (#1 confirmada por el usuario). `seed: none (unavailable)`

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
