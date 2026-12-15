# Tensor-Bitinvestment

**BitInvestment · Tensor Intelligence** es un módulo de investigación cuantitativa para criptoactivos. Modela el mercado como un tensor `X[activo, variable, tiempo, mercado]` y descubre factores latentes con CP y Tucker. Además estima regímenes, mide riesgo y evalúa señales con validación estricta. Cada resultado queda trazable y sujeto a aprobación humana.

> **SIMULACIÓN DEMO.** La aplicación publicada funciona con datos sintéticos generados por un simulador determinista. Sus precios, resultados y escenarios no son datos de mercado reales, ni rendimiento histórico, ni operaciones ejecutadas. La aplicación no envía órdenes y no promete rendimientos.

Marca: PAYMEX BTC (logos en `public/brand/`).

---

## 1. Diagnóstico inicial

El repositorio solo contenía un README de marcador y herramientas de Claude Code (`.claude/`). No había código de aplicación, conexiones de datos, esquema ni pruebas. Todo lo descrito abajo se construyó desde cero, siguiendo la especificación *BITINVESTMENT — Módulo Tensor Intelligence*.

## 2. Arquitectura

La aplicación es una SPA con Vite, React 18 y TypeScript en modo estricto.

- Toda la analítica es TypeScript puro y tipado, sin dependencias externas, en `src/core/`.
- La interfaz en `src/ui/` solo presenta resultados.
- Los cálculos pesados corren en un Web Worker para que la página siga respondiendo.

| Capa (spec) | Módulo | Qué hace |
|---|---|---|
| A · Ingesta | `core/data/adapters.ts`, `quality.ts`, `demo.ts` | Interfaz de adaptadores. Incluye simulador DEMO, velas públicas de Coinbase (REAL, sin verificar hasta que una llamada tiene éxito), importación CSV y adaptadores preparados pero no configurados (funding/OI, on-chain, libro L2) que declaran lo que necesitan. Valida alias de símbolos (XBT→BTC), duplicados, outliers robustos (MAD sobre log-diferencias), huecos, series congeladas, alineación UTC y frecuencia. |
| B · Motor tensorial | `core/engine/builder.ts`, `dense.ts`, `normalize.ts` | Tensor denso `[A,F,T,V]` con máscara de observación y procedencia por celda: valor, timestamp, activo, variable, venue/fuente, unidad, calidad, método y REAL/ESTIMADO/DEMO. Distingue *faltante* de *no aplica*. Se versiona por hash de contenido. La normalización no filtra información futura: z-score con estadísticas solo del tramo de entrenamiento, o expansiva. |
| C · Variables | `core/features/definitions.ts`, `compute.ts` | 13 variables documentadas con fórmula, ventana, unidad, transformación y disponibilidad. Las métricas on-chain no disponibles se declaran; no se inventan. |
| D · Investigación tensorial | `core/research/cp.ts`, `tucker.ts`, `baseline.ts`, `experiment.ts` | CP-ALS (MTTKRP, ridge, imputación EM, normalización de signo y orden) y Tucker-HOOI (inicio HOSVD). Cada corrida se compara con referencias no tensoriales: media y PCA sobre el desdoblamiento temporal con el mismo **presupuesto de parámetros**. También mide error en 5 % de celdas reservadas, estabilidad entre semillas (Factor Match Score) y un hash de reproducibilidad. |
| E · Regímenes | `core/regime/regime.ts` | Softmax probabilístico sobre z-scores expansivos, con suavizado EMA e histéresis. Reporta cambios brutos y suavizados, oscilaciones y permanencia. En DEMO también reporta exactitud y Brier contra el régimen verdadero del simulador. |
| F · Riesgo | `core/risk/risk.ts` | Volatilidad, VaR/ES histórico 95/99, VaR paramétrico, asimetría y curtosis, drawdown, HHI, beta, correlación temprana vs tardía, liquidez (ADV, días para liquidar, impacto raíz cuadrada) y exposición por venue. Los escenarios **históricos** y **SINTÉTICOS** se mantienen estrictamente separados. |
| G · Evaluación de señales | `core/backtest/*` | División cronológica warm-up / entrenamiento / validación / prueba. El walk-forward reajusta solo con etiquetas pasadas; una `PastView` lanza error ante cualquier acceso al futuro. Costos: comisión + medio spread + impacto raíz cuadrada. Referencias: buy & hold y momentum. El rango se elige solo en validación. Incluye malla de sensibilidad, folds, desglose por régimen, capacidad y una ficha de señal cuyas reglas impiden que DEMO llegue a `validada`. |
| H · Gobierno | `core/governance/governance.ts`, `core/agents/agents.ts` | Roles y permisos, aprobación de cuatro ojos (los agentes no aprueban), pausa general, versiones de configuración con rollback y bitácora encadenada por hash. Siete agentes deterministas con contratos declarados, revisados por un supervisor: misma versión de dataset, evidencia presente, bitácora íntegra y bandera DEMO propagada. |

Laboratorios (spec §4):

- **Quant Research OS**: Factor Discovery e Historial de experimentos.
- **FX Shield** (`core/fx/fxShield.ts`): exposición, VaR, forward por paridad cubierta, opción Garman–Kohlhagen y escenarios. Usa valores de ejemplo capturados por el usuario; no hay feed de FX en vivo.
- **Microstructure & Execution** (`core/execution/microstructure.ts`): reconstruye el libro a partir de spread y profundidad, lo recorre y compara venues.
- **Portfolio Decision Engine** (`core/portfolio/portfolio.ts`): propuesta inversa a la volatilidad, escalada a la volatilidad objetivo del perfil y dentro de límites. Una señal solo inclina la propuesta si está `validada` **y** aprobada. Toda propuesta queda marcada como "requiere revisión humana".

Secciones de la interfaz (mobile-first): Resumen, Explorador del tensor, Factor Discovery, Regímenes, Riesgo, Backtesting, Execution Lab, Portafolio (+ FX Shield), Historial de experimentos, Gobierno y auditoría. Las gráficas son SVG propias con tooltips, leyendas y vista de tabla. Los datos sintéticos siempre llevan la insignia **SIMULACIÓN DEMO**.

```
src/
  core/        lógica de dominio pura (sin React; sin red salvo los adaptadores)
  ui/          app React: store.tsx (estado + localStorage), worker.ts, charts.tsx, sections/*
  main.tsx
tests/         pruebas unitarias e integración (Vitest)
db/migrations  esquema PostgreSQL (up/down)
```

## 3. Modelo de datos y migraciones

`db/migrations/001_tensor_intelligence.up.sql` (PostgreSQL ≥ 14) define 17 tablas: assets, venues, data_sources, feature_definitions, market_observations, tensor_datasets, tensor_dimensions, model_versions, experiments, factor_results, regime_estimates, risk_reports, backtests, signal_hypotheses, approvals, config_versions y audit_events. También crea:

- índices por activo, timestamp, variable y fuente (más BRIN sobre el tiempo);
- reglas en la base de datos: una señal DEMO no puede ser `validada`; las aprobaciones exigen cuatro ojos y solo humanos deciden; una sola solicitud pendiente por señal y propósito; `audit_events` es de solo inserción (mediante un trigger).

Aplicar:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_tensor_intelligence.up.sql
```

Revertir. Esta migración es destructiva: borra todas las tablas del módulo.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_tensor_intelligence.down.sql
```

La demo publicada **no** usa base de datos. El estado de gobierno y el registro de experimentos viven en `localStorage` del navegador (claves `tbi.governance.v1` y `tbi.experiments.v1`). La interfaz `GovernanceRepository` es el punto de conexión para una implementación en servidor.

## 4. Instalar, ejecutar, probar, publicar

Requisito: Node ≥ 18 (desarrollado con Node 22).

```bash
npm ci
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run test:coverage
```

```bash
npm run build
```

- `npm test` ejecuta 65 pruebas unitarias y de integración.
- `npm run test:coverage` reporta la cobertura de `src/core`.
- `npm run build` verifica tipos y genera el paquete de producción en `dist/`.

Configuración: el modo DEMO no necesita ninguna, ni llaves de API. La prueba opcional de Coinbase llama al endpoint público sin autenticación `api.exchange.coinbase.com`, permitido por la CSP en `vercel.json`. No pongas secretos en variables `VITE_*`: se incluyen en el paquete del cliente.

Despliegue: Vercel compila el proyecto `tensor-bitinvestment` como app estática de Vite (`vercel.json`: build `npm run build`, salida `dist`, cabeceras de seguridad y CSP).

## 5. Resultados reproducibles con datos DEMO

Las cifras siguientes vienen del dataset DEMO por defecto: semilla 20240101, 5 activos × 13 variables × 730 días × 3 venues, versión `7a3c2c20`. Muestran que la mecánica funciona. **No dicen nada sobre mercados reales.**

**Experimento CP** (valores por defecto de Factor Discovery): últimos 120 días, 12 variables, R = 3, inicio HOSVD, ridge 1e-4.

- Error relativo en celdas observadas: 54.3 % con 423 parámetros. PCA de rango 1 con presupuesto comparable (300 parámetros): 72.3 %.
- En celdas reservadas el error es 51.4 %, contra 73.9 % de PCA.
- Estabilidad entre 2 reinicios aleatorios: FMS 0.79. ALS llegó a `maxIter` (80) sin alcanzar la tolerancia; la interfaz lo indica.
- Mismos parámetros + misma versión de dataset ⇒ mismo `resultHash`. Lo verifican el botón *Reproducir* del Historial y `tests/integration.test.ts`.

**Backtest** (factores CP → pronóstico ridge → top-2 solo largo, rebalanceo semanal, reajuste mensual sobre 180 días, comisión 10 bps + medio spread + impacto raíz cuadrada):

- La validación eligió R = 2 (Sharpe de validación 3.58).
- En el periodo de prueba (2025-04-05 → 2025-12-29, 269 días) el Sharpe fue **−1.32** (t = −1.13). Retorno neto −47.6 %, contra −47.7 % de buy & hold.
- Los costos consumieron 5.1 % del capital.
- Estado: **experimental / inconcluso**. Motivos: t < 2, no supera a todas las referencias, solo 33 % de los folds walk-forward superan a la referencia, y los datos son DEMO.
- La brecha entre validación y prueba ilustra por qué se selecciona en validación y se juzga solo fuera de muestra.

**Detector de regímenes**: 33 % de exactitud diaria contra el régimen verdadero del simulador (el azar da 20 %), Brier 0.93. No es confiable para decidir. Los pesos no se ajustaron a la verdad, para que esta cifra no esté sobreajustada.

## 6. Limitaciones

- Toda la analítica de la app publicada usa **datos DEMO sintéticos**. La única conexión real es una lectura opcional de velas diarias públicas de Coinbase, mostrada por separado. Los adaptadores de funding/OI, on-chain y libro L2 están preparados pero **no configurados**.
- El libro de órdenes está **reconstruido** a partir de spread y profundidad ±1 %. No es un libro L2 real.
- Costos e impacto son modelos (ley de raíz cuadrada, comisiones supuestas), no cotizaciones.
- El backtest supone ejecución al cierre sin latencia, solo largo, sin apalancamiento ni cortos. Su universo es fijo (riesgo de supervivencia) y sus listados son simulados.
- El modelo de regímenes es heurístico (puntajes lineales + softmax), no un HMM ajustado.
- El gobierno corre en el cliente: roles simulados, sin autenticación, y el usuario puede borrar `localStorage`. La cadena de hashes detecta manipulación; no la impide.
- La interfaz solo usa frecuencia diaria. El motor admite mallas `1m` y `1h`, pero no hay fuente intradía conectada.
- FX Shield usa entradas de ejemplo del usuario y precios teóricos. No ejecuta coberturas.

## 7. Siguientes pasos

1. Conectar un proveedor de datos verificado (funding/OI de derivados, libros L2, on-chain) mediante la interfaz de adaptadores existente. Guardar las observaciones crudas en `market_observations`.
2. Mover gobierno y registro de experimentos a un servidor con autenticación (interfaz `GovernanceRepository`). Aplicar permisos en el servidor.
3. Ejecutar el estudio con datos reales y paper trading antes de cualquier solicitud de aprobación. La activación queda bloqueada para DEMO por diseño.
4. Sustituir el modelo heurístico de regímenes por un HMM ajustado, manteniendo la evaluación fuera de muestra.
5. Agregar pruebas E2E con Playwright a CI para los flujos críticos (experimento → backtest → registrar señal → aprobación de cuatro ojos).

Las extensiones avanzadas que menciona la especificación **no están implementadas**. Conviene añadirlas solo cuando existan datos reales y validación: regímenes POMDP jerárquicos, asignación con meta-RL, redes neuronales de grafos entre venues y actualización tensorial en línea.

---

Herramienta de investigación; no es asesoría financiera.
