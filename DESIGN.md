# Kibanco — Sistema de Diseño (Private Banking / Editorial Finance)

Interfaz en modo **Operate** (impeccable): sobria, escaneable, sin ruido visual de IA, sin textos en gradiente ni halos neón. Todos los neutros están teñidos desde la paleta institucional provista.

## Paleta Base (5 colores exactos)

| Swatch | Hex | Rol Principal |
|---|---|---|
| Deep Slate Navy | `#30476B` | Botones primarios, navegación activa, foco, serie principal de gráficas, énfasis estructural |
| Burnished Bronze | `#6B5830` | Acciones cálidas (Cashea / cuotas), alertas de precaución y porcentajes en ritmo acelerado |
| Steel Blue | `#788BAB` | Íconos secundarios, etiquetas de metadatos, bordes medios, serie secundaria |
| Warm Sand | `#C0B296` | Superficies cálidas suaves, separadores cálidos, barras de compromiso/reserva |
| Ice Periwinkle | `#C7D5EB` | Botones secundarios, pastillas seleccionadas, fondos de acento suave, rellenos de gráfica |

## Mapa Semántico por Componente

### 1. Superficies y Texto
- **Fondo de aplicación (canvas):** `#F4F7FB` (tinte ultra suave de `#C7D5EB`)
- **Tarjetas / Superficies principales:** `#FFFFFF` con borde `1px solid #DCE4F0`
- **Superficies secundarias (inputs, tabs inactivos, barras):** `#EDF2F8`
- **Texto primario:** `#162235` (contraste > 14:1 sobre blanco)
- **Texto secundario:** `#526480` (derivado de `#788BAB`, contraste > 5.7:1)

### 2. Botones
- **Primario (Guardar, Confirmar, `+`, Continuar):** fondo `#30476B`, texto `#FFFFFF`, hover `#253856`.
- **Secundario (Actualizar tasa, Editar, Filtros activos):** fondo `#E6EEF9` (`#C7D5EB`/50%), texto `#30476B`, borde `#C7D5EB`.
- **Acción Cálida / Cashea (Pagar cuota, Adelantar, Editar cupo):** fondo `#6B5830`, texto `#FFFFFF`, hover `#574725`.
- **Terciario / Fantasma:** transparente con texto `#526480`, hover `#EDF2F8` y `#162235`.
- **Destructivo:** texto `#9E3B3B`, hover fondo `#FBECEC`.

### 3. Porcentajes y Estados Financieros
- **Positivo / Ingreso / Ahorro / En meta (`+X%`):** texto `#1F6E58` sobre `#E7F4F0` (borde `#C2E2D8`).
- **Informativo / Avance de quincena / Tasa (`X%`):** texto `#30476B` sobre `#E8EFFA` (borde `#C7D5EB`).
- **Advertencia / Ritmo acelerado / Brecha / Devaluación (`+X%`):** texto `#6B5830` sobre `#F5F0E5` (borde `#C0B296`).
- **Crítico / Excedido / Egreso (`-X%` / `>100%`):** texto `#9E3B3B` sobre `#FBECEC` (borde `#ECCACA`).

### 4. Tipografía (Tríada Apple + Fallbacks Multiplataforma)
- **Base UI (`--font-sans`):** **SF Pro** (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", system-ui, sans-serif`) para cuerpo, etiquetas, botones y navegación.
- **Títulos y Marca (`--font-serif`):** **New York** (`"New York", ui-serif, "Newsreader", Georgia, serif`) para el logotipo **Kibanco** y encabezados `h1` / `h2` con autoridad editorial.
- **Cifras, Tasas y Porcentajes (`--font-mono` / `.tabular-nums`):** **SF Mono** (`"SF Mono", ui-monospace, "JetBrains Mono", Menlo, monospace`) con `font-variant-numeric: tabular-nums` para alinear montos, tasas BCV/USDT y porcentajes con precisión.
