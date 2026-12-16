# Venture N4 · Tensor Intelligence

Experiencia de venture para inversionistas y fundadores, agregada **arriba** de la portada existente sin quitar contenido, rutas ni funcionalidades.

| Venture | Marca | Capa | Rama de contenido | URL |
|---|---|---|---|---|
| 07 · Tensor Intelligence | Digital Asset Factor Research | BITINVESTMENT | `main` | https://tensor-bitinvestment.vercel.app |

## Qué muestra

- **Encabezado:** logotipo oficial PAYMEX BTC (`PayMexTriple/brand/paymex-btc-logotipo-blanco.svg`) junto a la marca nominativa KIILONOVA (no hay logotipo oficial de KIILONOVA en los repositorios; se sustituye cuando exista).
- **Producto (diseño de los videos de referencia):** grafo oscuro con coordinador maestro, agentes AG-xx, validador, aprobación humana, auditoría y sistemas externos tenues; leyenda del paso activo arriba, contador de nodos/vínculos y zoom. Teléfono con pantalla de inicio (banner, chips y tarjetas) y pantalla de operación en curso (progreso, reloj, controles y documentos del expediente con ✓). Columna de cifras grandes: agentes, nodos, ARR objetivo y LTV/CAC (estas dos, simuladas).
- **Hoja 2 · Plano de arquitectura (abajo del teléfono):** espacio de trabajo tipo CAD que se dibuja en vivo con trazos de luz: vista frontal con un compartimento por agente, sección A-A de la cadena de control, detalle del coordinador maestro, validador, expediente y rótulo con los datos de la venture. Debajo, la lista de piezas y la orquestación literal paso a paso: qué contexto recibe cada agente, qué hace, qué entrega y con qué permiso.
- **Links nuevos de PAY MEX y afines:** basta con copiar `venture-n4.js` y agregar `<venture-n4 venture="ID">` con un ID nuevo en `V` de la fuente canónica; el producto, la Tesis y la Hoja 2 se generan solos con los datos de esa venture.
- **Tesis:** narrativa directa de operador que vende PAY MEX × KIILONOVA para esta venture: lo difícil, lo que construimos, por qué PAY MEX × KIILONOVA, la verdad incómoda, qué haríamos con el dinero, cómo sabremos que funciona y la lectura para un comprador estratégico.
- **EMPEZAR DEMO:** el orquestador activa a los agentes en secuencia; cada salida aparece en el teléfono; el validador revisa; una persona aprueba o rechaza; se muestra el resultado, el impacto económico simulado y se puede reiniciar o descargar un resumen.
- **Economía:** escenarios conservador / base / favorable editables (ARPA, CAC, margen, cancelación, conversiones, cuentas), fórmulas, límites y sensibilidad de LTV/CAC. *ARR verificado: no verificado.*
- **Mapa del fundador:** 20 hitos con estado (COMPLETADO, EN PROGRESO, SIGUIENTE, OBJETIVO, BLOQUEADO), evidencia, responsable, métrica, costo, riesgo y siguiente acción; barra de progreso que cuenta solo hitos con evidencia; 12 preguntas del fundador.
- **Mapa VC (A–H):** snapshot, mercado (TAM/SAM/SOM como supuestos), producto y moat, distribución, unit economics, fundraising editable, tesis de adquisición (solo tipos de comprador) y preguntas de comité.
- **Evidencia:** repositorio, rama, URL, evidencia disponible y faltante, scorecards PMF y Product-Channel Fit, riesgos y roadmap de 90 días.
- **Fondo (concepto):** BITINVESTMENT — Digital Assets Quantitative Fund (concept / research simulator), separado del equity de las ventures: backtest sintético con fees y costos, dentro y fuera de muestra, VaR/CVaR, contraparte y compuerta humana. No promete alpha ni rendimientos.

## Reglas que respeta

- Todo es **DEMO / SIMULACIÓN** con datos sintéticos locales; ninguna llamada a APIs externas ni datos de clientes.
- Los hitos de $1K, $10K y $100K ARR son **objetivos ilustrativos**, no ingresos realizados. ARR no se mezcla con GMV, volumen, AUM ni ahorro.
- No afirma clientes pagadores, alianzas, acuerdos con fondos, adquisiciones ni rendimientos sin evidencia documental.

## Dónde vive

`index.html`; script en `public/n4/venture-n4.js`.

El componente es un web component sin dependencias (`<venture-n4 venture="ID">`), con Shadow DOM y compatible con CSP `script-src 'self'`. La fuente canónica es `Luis-Dokkaebi/Pay-Mex-deep-supplier` → `n4/venture-n4.js`; las copias deben ser idénticas byte a byte. No editar la copia: cambiar la fuente y volver a copiar.

## Variables de entorno

Ninguna. El componente no usa secretos ni llaves de API.
