---
version: 1
slug: "src-components-layout-appshell-tsx"
primary_target: "src/components/layout/AppShell.tsx"
related_targets: ["src/components/layout/FloatingToolsLauncher.tsx","src/components/ui/DeleteConfirmAndUndoOverlay.tsx","src/pages/ToolsPage.tsx"]
---

# Surface Brief — AppShell Overlays (FAB Herramientas & Borrado Seguro)

## Mode

Operate

## Scope

`src/components/layout/AppShell.tsx` (with `src/components/layout/FloatingToolsLauncher.tsx`, `src/components/ui/DeleteConfirmAndUndoOverlay.tsx`, and `src/pages/ToolsPage.tsx`).

## Audience & Task

Usuario operando Kibanco desde cualquier vista que necesita saltar en un toque a módulos operativos frecuentes (Cuentas/Sync, Gestor Cashea, Pagar/Cobrar, Compras, Recurrentes) o eliminar un registro con protección contra toques accidentales y opción inmediata de deshacer.

## Direction contract

THESIS: Acceso operativo flotante en la esquina inferior derecha que se expande hacia arriba bajo demanda y red de seguridad universal en dos tiempos (confirmación compacta + barra temporal de Deshacer) para toda acción destructiva.

OWN-WORLD: Sistema Private Banking / Editorial Finance de Kibanco (`#30476B` Navy, `#6B5830` Bronze, `#9E3B3B` destructivo, `#1F6E58` positivo, modo claro y oscuro ejecutivo), paneles `rounded-2xl` con borde `1px` sin tarjetas anidadas y tipografía `SF Pro` + `SF Mono` (`tabular-nums`).

STORY: Desde cualquier pestaña el usuario abre el botón flotante inferior derecho, que despliega hacia arriba sus 5 herramientas operativas con métricas vivas; y cada vez que toca eliminar cualquier elemento, confirma en un diálogo limpio y dispone de una barra emergente con botón Deshacer que restaura el dato y el saldo al instante.

FIRST VIEWPORT: Botón flotante `48x48` anclado en la esquina inferior derecha sobre la barra de navegación principal (`origin-bottom-right`), que al activarse despliega hacia arriba un panel compacto con divisores de `1px` para Cuentas/Sync, Gestor Cashea, Pagar/Cobrar, Compras y Recurrentes; diálogo centrado para confirmar eliminaciones y barra emergente inferior (a la izquierda del FAB, sin solaparse) con acción `Deshacer`.

FORM: FAB inferior derecho con expansión vertical ascendente + confirmación modal compacta y toast temporal de reversión confirmados por el usuario. `seed: none (unavailable)`

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
