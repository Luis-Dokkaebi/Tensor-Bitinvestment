/*!
 * Orquestación Semántica Recursiva Autoevolutiva · Nivel 4
 * Paymex BTC Core — todas las soluciones de Pay Mex como un solo producto.
 *
 * Web component sin dependencias (compatible con CSP script-src 'self'):
 *   <script src="/n4/orquestacion-n4.js" defer></script>
 *   <orquestacion-n4 sitio="Pay Mex Gamma" modulo="Memorándum de inversión"></orquestacion-n4>
 *
 * Fuente canónica: Luis-Dokkaebi/Pay-Mex-deep-supplier · n4/orquestacion-n4.js
 * Copiar este archivo tal cual a public/n4/ de cada sitio; no editar las copias.
 * Todos los datos son simulados con fines demostrativos.
 *
 * Página de inicio: portada, 13 enlaces con el mismo formato (hipótesis y tesis propias de cada sitio)
 * y, al lado de la orquestación, un panel para VC / hedge funds en orden estricto:
 * Fase 1 ejecución y despliegue multi-agente → Fase 2 desglose paso a paso → Fase 3 hipótesis y tesis.
 * Es un solo archivo a propósito (se copia tal cual a cada sitio, sin build), por eso pasa de 800 líneas.
 */
(() => {
  "use strict";
  if (typeof window === "undefined" || !window.customElements || customElements.get("orquestacion-n4")) return;

  const SOLUCIONES = ["Deep Supplier", "Tendencias", "Open Bank", "Quantum HFT", "Investment", "Bitinvestment",
    "Tensor", "Alfa", "Gamma", "Omega", "Safe", "App", "Triple", "Usuario", "VC"];

  /* ---------- Enlaces de la página de inicio: un formato, la tesis propia de cada sitio ----------
   * [solución, flujo, orquestador foco, enlaces [texto, url], hipótesis, tesis, métrica a validar]
   * Hipótesis y tesis resumen lo que ya dice cada sitio; son supuestos por validar, no resultados. */
  const ENLACES = [
    ["Deep Supplier", "proveedor China ↔ comprador MX", "AG-05", [["pay-mex-swarm", "https://pay-mex-swarm.vercel.app"]],
      "El importador PyME pierde margen al elegir proveedor sin datos. Un match semántico verificado reduce disputas, devoluciones y renegociaciones.",
      "Quien controla el match proveedor ↔ comprador controla el flujo de órdenes. Pay Mex cobra por orden y además monetiza el pago y el tipo de cambio de cada match.",
      "Órdenes sin disputa y tasa de recompra por comprador"],
    ["Tendencias", "influencers → demanda → SKU", "AG-09", [["pay-mex-tendencias", "https://pay-mex-tendencias.vercel.app"]],
      "La señal de influencers anticipa la demanda semanas antes que las ventas. Comprar el SKU correcto antes del pico sube la rotación del inventario.",
      "Dato propio de tendencia más compra ejecutada es una ventaja que crece con cada corrida. Se vende como suscripción y alimenta las órdenes del match.",
      "Precisión de la señal DE MODA contra ventas reales a 30 días"],
    ["Open Bank", "13 startups modulares sobre la banca digital", "AG-01", [["pay-mex-open-bank", "https://pay-mex-open-bank.vercel.app"]],
      "Un banco digital puede activar 13 capacidades de inteligencia sin cambiar su núcleo si las conecta como agentes sobre una arquitectura compartida.",
      "Modelo B2B2C: un piloto con un banco escala a toda su base de clientes con costo marginal bajo, porque los agentes se reutilizan.",
      "Piloto aprobado y adopción por cliente del banco"],
    ["Quantum HFT", "KIILONOVA × PAY MEX · ejecución cuantitativa", "AG-15", [["quantum-hft-pay-mex", "https://quantum-hft-pay-mex.vercel.app"]],
      "Un motor de ejecución de baja latencia (C++ / Rust) mejora la calidad de ejecución cambiaria frente a una mesa manual.",
      "El motor cuantitativo se reutiliza en cada operación FX del enjambre. Genera ingreso por spread y por licencia del motor.",
      "Costo de ejecución en puntos base frente a referencia manual"],
    ["Investment", "sistema operativo financiero semántico", "AG-01", [["pay-mex-investment", "https://pay-mex-investment.vercel.app"]],
      "Un sistema operativo financiero semántico puede orquestar el ciclo completo de una PyME importadora con autonomía gobernada por niveles.",
      "Varias líneas de ingreso por cliente (pago, FX, cobertura, software) suben el ingreso por cuenta y la retención. Se valida en el plan de 90 días.",
      "Ingreso por cuenta y retención de la cohorte del plan de 90 días"],
    ["Bitinvestment", "PAY MEX + KIILONOVA + BITINVESTMENT · fondo", "AG-15", [["pay-mex-bitinvestment", "https://pay-mex-bitinvestment.vercel.app"]],
      "El flujo de pagos México–China genera una exposición cambiaria predecible que un fondo puede cubrir y gestionar con Monte Carlo.",
      "Alianza con un fondo: Pay Mex aporta flujo y datos, el fondo aporta balance. Ambos comparten la economía del spread y de la gestión.",
      "Flujo mensual MXN/CNY comprometido y error del Monte Carlo fuera de muestra"],
    ["Tensor", "Tensor Intelligence · factores latentes", "AG-15", [["tensor-bitinvestment", "https://tensor-bitinvestment.vercel.app"]],
      "Los factores latentes (CP / Tucker) y los regímenes explican el riesgo de criptoactivos mejor que indicadores sueltos.",
      "La investigación cuantitativa es reutilizable: alimenta el motor de riesgo del enjambre y se licencia a mesas e inversionistas.",
      "Poder explicativo fuera de muestra con validación estricta"],
    ["Alfa", "13 motores cuantitativos · custodia cero", "AG-15", [["paymexalfa", "https://paymexalfa.vercel.app"]],
      "Una mesa institucional adopta motores de microsegundos si un piloto demuestra mejora en puntos base sin tocar la custodia.",
      "Land & expand: piloto, licencia y luego adquisición. Cada motor es un activo que se vende por separado.",
      "Mejora de PnL en puntos base durante el piloto"],
    ["Gamma", "13 comerciantes reales China → México", "AG-05", [["paymexgamma", "https://paymexgamma.vercel.app"]],
      "Los 13 comerciantes que ya importan de China son la cohorte inicial que valida retención y frecuencia de órdenes.",
      "Trade → Safe → Bank → Solution: cada capa sube el ingreso por cliente. El ARR depende de clientes × frecuencia × ingreso por orden.",
      "Retención y frecuencia de órdenes de la cohorte de 13"],
    ["Omega", "riesgo cambiario por factura", "AG-15", [["paymexomega", "https://paymexomega.vercel.app"]],
      "Para una factura México–China a 60 días, la cobertura óptima (forward, opción o collar) reduce el CVaR del importador.",
      "La cobertura se vende como servicio por factura. Pay Mex cobra por proteger y conserva el dato de riesgo de cada operación.",
      "Reducción de CVaR por factura frente a no cubrir"],
    ["Safe", "seguro de tipo de cambio y mercancía", "AG-15", [["paymex-safe", "https://paymex-safe.vercel.app"]],
      "El importador paga por certeza: un tipo de cambio fijo y la mercancía asegurada eliminan su pérdida extrema.",
      "Prima recurrente por expediente con laboratorio actuarial propio. El seguro FX y el de mercancía son productos separados.",
      "Prima cobrada contra pérdida pagada por expediente"],
    ["App", "banco digital y crédito para importar", "AG-09", [["appaymex", "https://appaymex.vercel.app"]],
      "El comerciante necesita crédito para importar a tiempo para la temporada. La app que da crédito, pago y FX gana la relación.",
      "La app es el canal de distribución: cada cliente usa crédito, pago y seguro FX en un solo lugar.",
      "Uso de crédito y pago por cliente activo"],
    ["Triple", "seguro FX · tesorería · agentes recursivos", "AG-01", [["fx-shield", "https://paymex-fx-shield.vercel.app"],
      ["risk-treasury", "https://paymex-risk-treasury.vercel.app"], ["dynamic", "https://paymex-dynamic.vercel.app"]],
      "Tres productos separados (seguro FX, tesorería y agentes recursivos) prueban cada propuesta de valor por su cuenta.",
      "Los componentes compartidos bajan el costo de cada producto nuevo. Se venden juntos o por separado.",
      "Conversión de cada uno de los tres enlaces por separado"],
    ["Usuario", "app de usuario · tendencia → costo puesto → decisión", "AG-09", [["pay-mex-user", "https://pay-mex-user.vercel.app"]],
      "El usuario final compra mejor si ve la tendencia, el costo puesto en su estado y una recomendación clara antes de pagar.",
      "La app de usuario es la puerta de la demanda: cada decisión registrada alimenta tendencias, match y FX del enjambre.",
      "Cotizaciones que terminan en pedido autorizado"],
    ["VC", "radar de oportunidades → costo puesto → decisión", "AG-05", [["paymex-vc", "https://paymex-vc.vercel.app"]],
      "Un radar con evidencia y costo puesto real permite decidir un lote piloto con menos riesgo que comprar a ciegas.",
      "Descubrimiento → Entrega en una sola cadena: Pay Mex cobra en abastecimiento y ejecución, con agentes de Kiilonova.",
      "Oportunidades guardadas que pasan a lote piloto"],
  ];
  // Coincidencia más larga: "Pay Mex Bitinvestment" es Bitinvestment, no Investment.
  const enlaceDe = (sitio) => {
    const key = String(sitio).toLowerCase();
    return ENLACES.filter((e) => key.includes(e[0].toLowerCase())).sort((a, b) => b[0].length - a[0].length)[0] || null;
  };

  /* ---------- Panel para Venture Capital y hedge funds ---------- */
  // Fase 1: jerarquía real del grafo. [nivel, id, rol, ids del sub-despliegue]
  const DESPLIEGUE = [
    ["N0", "AG-33", "Orquestador semántico recursivo N4", ["AG-33"]],
    ["N1", "AG-01", "Gobernanza N4: memoria, plan, evaluación, políticas", ["AG-01", "AG-02", "AG-03", "AG-04"]],
    ["N1", "AG-05", "Orquestador de match proveedor ↔ comprador", ["AG-05", "AG-06", "AG-07", "AG-08"]],
    ["N1", "AG-09", "Orquestador de tendencias (red neuronal)", ["AG-09", "AG-10", "AG-11", "AG-12", "AG-13", "AG-14", "IA1", "IA1.1"]],
    ["N1", "AG-15", "Orquestador FX MXN/CNY y cobertura", ["AG-15", "AG-16", "AG-17", "AG-18", "AG-19", "AG-20", "IA3", "IA3.1"]],
    ["N2", "AG-21–32", "12 centinelas vigilando en paralelo", ["AG-21", "AG-22", "AG-23", "AG-24", "AG-25", "AG-26", "AG-27", "AG-28", "AG-29", "AG-30", "AG-31", "AG-32"]],
    ["N3", "IA2", "Decisión de compra y orden al proveedor", ["IA2", "IA2.1"]],
  ];
  // Fase 2: qué hizo Pay Mex en cada fase, en el orden en que lo ejecuta el guion.
  const PASOS = [
    "Confirma el match, AG-33 despierta a los orquestadores y AG-05 verifica y califica al proveedor.",
    "AG-09 lee influencers y la red 4·5·1 calcula la probabilidad de moda; IA1 emite la señal.",
    "Pronostica demanda a 30 días, elige el SKU y estima el pico de la moda.",
    "AG-15 lee el spot MXN/CNY, el régimen de volatilidad (Markov) y soporte / resistencia.",
    "Emite la señal de velas y fija la cobertura; Pay Mex asume el riesgo y los centinelas validan límites.",
    "IA2 decide la compra, AG-08 negocia precio y MOQ, se emite la orden y se reserva la logística.",
    "IA3 ejecuta el cambio spot, se liquida por SPEI y AG-31 concilia orden, divisas y pago.",
    "AG-03 evalúa el resultado, AG-29 recalibra el modelo y AG-02 reinicia con lo aprendido.",
  ];
  // Fase 3: por qué la arquitectura genera retorno. [motor de ingreso, mecanismo, palanca de escala]
  const MOTORES = [
    ["Comisión por orden", "Cada match verificado termina en una orden pagada a través de Pay Mex.", "Los agentes atienden más órdenes sin sumar personal."],
    ["Spread FX con riesgo asumido", "El cliente recibe tipo de cambio fijo; el motor cubre una parte y Pay Mex conserva el spread.", "El mismo motor sirve a todas las órdenes de todos los sitios."],
    ["Suscripción de datos y software", "Tendencias, match y riesgo se venden como servicio a importadores, bancos y fondos.", "Costo marginal cercano a cero por cliente adicional."],
    ["Autoevolución", "Cada corrida recalibra pesos y políticas; baja el costo por decisión.", "El margen mejora con el volumen, no con la plantilla."],
  ];
  // Para el hedge fund: cada riesgo tiene un centinela en el grafo.
  const RIESGOS = [
    ["Exposición cambiaria", "AG-21 límite de exposición · AG-20 cobertura"],
    ["Pérdida extrema", "AG-22 drawdown máximo"],
    ["Liquidez y contraparte", "AG-23 liquidez · AG-24 contraparte"],
    ["Fraude y sanciones", "AG-25 listas · AG-26 fraude"],
    ["Modelo que se degrada", "AG-27 calidad de datos · AG-29 deriva del modelo"],
    ["Error operativo", "AG-31 conciliación · AG-32 auditoría"],
  ];

  const GROUPS = {
    gob: { label: "Gobernanza N4", range: "01–04 · 33", color: "#a78bfa" },
    match: { label: "Match proveedores", range: "05–08", color: "#60a5fa" },
    tend: { label: "Red neuronal tendencias", range: "09–14", color: "#34d399" },
    fx: { label: "Motor FX MXN/CNY", range: "15–20", color: "#fb923c" },
    cent: { label: "Centinelas", range: "21–32", color: "#f472b6" },
    ia: { label: "Flujo IA", range: "IA1–IA3", color: "#facc15" },
    ext: { label: "Externos", range: "", color: "#e5e7eb" },
  };

  // [id, grupo, función, etiqueta visible | "", autoevolutivo]
  const AGENTS = [
    ["AG-33", "gob", "Orquestador semántico recursivo N4", "Orquestador N4", true],
    ["AG-01", "gob", "Memoria semántica del match", "", false],
    ["AG-02", "gob", "Planificador recursivo", "", false],
    ["AG-03", "gob", "Evaluador autoevolutivo", "", true],
    ["AG-04", "gob", "Políticas y límites de riesgo", "", false],
    ["AG-05", "match", "Match semántico proveedor ↔ comprador", "Match", false],
    ["AG-06", "match", "Verificación del proveedor en China", "", false],
    ["AG-07", "match", "Scoring de confiabilidad", "", true],
    ["AG-08", "match", "Negociación de precio y MOQ", "", false],
    ["AG-09", "tend", "Ingesta de influencers", "Tendencias", false],
    ["AG-10", "tend", "Embeddings de producto", "", false],
    ["AG-11", "tend", "Detector de viralidad", "", true],
    ["AG-12", "tend", "Pronóstico de demanda", "", false],
    ["AG-13", "tend", "Selección de SKU", "", false],
    ["AG-14", "tend", "Ciclo de vida de la moda", "", true],
    ["AG-15", "fx", "Tipo de cambio MXN/CNY", "FX MXN/CNY", false],
    ["AG-16", "fx", "Velas y volatilidad", "", false],
    ["AG-17", "fx", "Soportes y resistencias", "", true],
    ["AG-18", "fx", "Señal alcista", "", false],
    ["AG-19", "fx", "Señal bajista", "", true],
    ["AG-20", "fx", "Cobertura y riesgo asumido", "", false],
    ["AG-21", "cent", "Límite de exposición", "", false],
    ["AG-22", "cent", "Drawdown máximo", "", false],
    ["AG-23", "cent", "Liquidez", "", false],
    ["AG-24", "cent", "Riesgo de contraparte", "", false],
    ["AG-25", "cent", "Listas y sanciones", "", false],
    ["AG-26", "cent", "Fraude", "", true],
    ["AG-27", "cent", "Calidad de datos", "", false],
    ["AG-28", "cent", "Sesgo de tendencia", "", false],
    ["AG-29", "cent", "Deriva del modelo", "", true],
    ["AG-30", "cent", "Latencia de ejecución", "", false],
    ["AG-31", "cent", "Conciliación", "", false],
    ["AG-32", "cent", "Auditoría", "", false],
    ["IA1", "ia", "Señal de tendencia", "Señal tendencia", false],
    ["IA2", "ia", "Decisión de compra", "Decisión compra", false],
    ["IA3", "ia", "Ejecución cambiaria", "Ejecución FX", false],
    ["IA1.1", "ia", "Score por influencer", "Score influencer", false],
    ["IA2.1", "ia", "Orden al proveedor", "Orden CN", false],
    ["IA3.1", "ia", "Cotización spot", "Spot", false],
    ["CMX", "ext", "Comprador en México", "Comprador MX", false],
    ["PCN", "ext", "Proveedor en China", "Proveedor CN", false],
    ["INF", "ext", "Influencers y redes", "Influencers", false],
    ["MFX", "ext", "Mercado FX MXN/CNY", "Mercado FX", false],
    ["BMX", "ext", "Banco MX · SPEI", "Banco SPEI", false],
    ["LOG", "ext", "Logística CN → MX", "Logística", false],
  ];
  const AGENT_BY_ID = Object.fromEntries(AGENTS.map((a) => [a[0], a]));

  const VIEW = { x: 0, y: 30, w: 1000, h: 650 };
  const CENTER = { x: 500, y: 315 };
  const FIXED = {
    "AG-33": [500, 315], IA1: [330, 525], IA2: [465, 560], IA3: [600, 560], "IA1.1": [235, 590],
    "IA2.1": [430, 625], "IA3.1": [690, 620], CMX: [575, 438], PCN: [890, 95], INF: [915, 560],
    MFX: [70, 430], BMX: [820, 625], LOG: [150, 575],
  };
  const LEADS = { match: ["AG-05", -28, 215], tend: ["AG-09", 36, 232], fx: ["AG-15", 190, 250] };

  const polar = (deg, r, c) => {
    const t = (deg * Math.PI) / 180;
    return { x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) };
  };

  function layout() {
    const pos = {};
    Object.entries(FIXED).forEach(([id, [x, y]]) => { pos[id] = { x, y }; });
    ["AG-01", "AG-02", "AG-03", "AG-04"].forEach((id, i) => { pos[id] = polar(-128 + i * 24, 178, CENTER); });
    AGENTS.filter((a) => a[1] === "cent").forEach((a, i) => { pos[a[0]] = polar(-75 + i * 30, 108, CENTER); });
    Object.entries(LEADS).forEach(([g, [lead, deg, r]]) => {
      pos[lead] = polar(deg, r, CENTER);
      const members = AGENTS.filter((a) => a[1] === g && a[0] !== lead);
      members.forEach((a, i) => {
        const spread = members.length > 1 ? -62 + (124 * i) / (members.length - 1) : 0;
        pos[a[0]] = polar(deg + spread, 88, pos[lead]);
      });
    });
    return pos;
  }

  function buildEdges() {
    const e = [];
    const add = (a, b, type) => e.push({ a, b, type });
    ["AG-01", "AG-02", "AG-03", "AG-04", "AG-05", "AG-09", "AG-15", "IA1", "IA2", "IA3"].forEach((id) => add("AG-33", id, "jer"));
    Object.entries(LEADS).forEach(([g, [lead]]) => {
      AGENTS.filter((a) => a[1] === g && a[0] !== lead).forEach((a) => add(lead, a[0], "jer"));
    });
    [["CMX", "AG-33"], ["PCN", "AG-05"], ["INF", "AG-09"], ["MFX", "AG-15"], ["AG-09", "IA1"], ["IA1", "IA1.1"],
      ["IA1", "IA2"], ["AG-05", "IA2"], ["IA2", "IA2.1"], ["IA2.1", "PCN"], ["IA2", "IA3"], ["AG-15", "IA3"],
      ["IA3", "IA3.1"], ["IA3.1", "MFX"], ["IA3", "BMX"], ["IA2.1", "LOG"], ["LOG", "CMX"], ["AG-13", "IA2"],
      ["AG-20", "IA3"]].forEach(([a, b]) => add(a, b, "flujo"));
    const watch = ["AG-20", "AG-20", "BMX", "PCN", "PCN", "CMX", "AG-10", "AG-11", "AG-03", "IA3", "BMX", "AG-04"];
    AGENTS.filter((a) => a[1] === "cent").forEach((a, i) => add(a[0], watch[i], "vig"));
    [["AG-05", "AG-09"], ["AG-09", "AG-15"], ["AG-15", "AG-05"], ["AG-01", "AG-02"], ["AG-02", "AG-03"],
      ["AG-03", "AG-04"], ["AG-07", "AG-24"], ["AG-17", "AG-18"], ["AG-17", "AG-19"], ["AG-12", "AG-13"]]
      .forEach(([a, b]) => add(a, b, "coord"));
    return e;
  }

  /* ---------- Red neuronal de tendencias (4 → 5 → 1) ---------- */
  const W1 = [[1.6, 0.4, 1.1, 0.3], [0.5, 1.8, 0.2, 0.6], [1.2, 0.9, 1.7, -0.2], [-0.4, 0.3, 0.8, 1.5], [0.9, 1.1, -0.3, 0.7]];
  const B1 = [-1.2, -1.0, -1.5, -0.6, -0.9];
  const W2 = [1.4, 1.1, 1.9, 0.8, 1.0];
  const B2 = -1.6;
  const HOT = 0.7;
  const sigmoid = (z) => 1 / (1 + Math.exp(-z));
  const hidden = (x) => W1.map((w, i) => Math.tanh(w.reduce((t, wj, j) => t + wj * x[j], B1[i])));
  const forward = (x) => sigmoid(hidden(x).reduce((s, h, i) => s + W2[i] * h, B2));
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  const ITEMS = ["Calcetas deportivas algodón peinado", "Lámpara LED de aro para video", "Botella térmica 1 L",
    "Audífonos inalámbricos deportivos", "Organizador de maquillaje acrílico", "Tenis chunky urbanos",
    "Funda magnética para celular", "Mini proyector portátil"];

  const makeTrends = () => ITEMS.map((name, i) => ({ name, x: [0.2 + (i % 4) * 0.15, 0.3 + (i % 3) * 0.12, 0.25, 0.5], score: 0, mentions: 0 }));

  function stepTrends(items, viral) {
    return items.map((it) => {
      const boost = viral && it.name === ITEMS[0] ? 0.05 : 0;
      const x = it.x.map((v) => clamp01(v + (Math.random() - 0.48) * 0.08 + boost));
      return { ...it, x, score: forward(x), mentions: Math.round(400 + x[0] * 9000 + x[2] * 3000) };
    }).sort((a, b) => b.score - a.score);
  }

  /* ---------- Motor FX MXN/CNY: velas con régimen oculto de Markov de 2 estados ---------- */
  const SIG = [0.0022, 0.0068];
  const P_TRANS = [[0.96, 0.04], [0.12, 0.88]];
  const NOTIONAL = 1_000_000;
  const SPREAD = 1.006;

  const gauss = () => {
    let u = 0; let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  function nextCandle(fx, open) {
    const regime = fx.sticky ? 1 : (Math.random() < P_TRANS[fx.regime][1] ? 1 : 0);
    const s = SIG[regime];
    let p = open; let hi = open; let lo = open;
    for (let k = 0; k < 6; k += 1) {
      p *= Math.exp((0.08 * (Math.log(fx.mu) - Math.log(p))) / 6 + (s / Math.sqrt(6)) * gauss());
      hi = Math.max(hi, p); lo = Math.min(lo, p);
    }
    return { regime, candle: { o: open, h: hi, l: lo, c: p } };
  }

  function makeFx(scn) {
    let fx = { mu: scn === "peso" ? 2.74 : 2.62, regime: scn === "vol" ? 1 : 0, pVol: scn === "vol" ? 0.8 : 0.1, candles: [], pos: 0, pnl: 0, sticky: scn === "vol" };
    let p = scn === "peso" ? 2.62 : fx.mu;
    for (let i = 0; i < 70; i += 1) {
      const { regime, candle } = nextCandle(fx, p);
      fx = { ...fx, regime, candles: [...fx.candles, candle] };
      p = candle.c;
    }
    return fx;
  }

  function analyzeFx(fx) {
    const cs = fx.candles; const last = cs[cs.length - 1]; const win = cs.slice(-20);
    const sma = win.reduce((s, c) => s + c.c, 0) / win.length;
    const sd = Math.sqrt(win.reduce((s, c) => s + (c.c - sma) ** 2, 0) / win.length) || 1e-9;
    const support = Math.min(...win.map((c) => c.l));
    const resistance = Math.max(...win.map((c) => c.h));
    const z = (last.c - sma) / sd;
    let signal = "neutral";
    if (z < -1.3 && last.c <= support * 1.004) signal = "alcista";
    else if (z > 1.3 && last.c >= resistance * 0.996) signal = "bajista";
    return { last, sma, sd, z, support, resistance, signal, hedge: 0.5 + 0.4 * fx.pVol };
  }

  function stepFx(fx) {
    const prev = fx.candles[fx.candles.length - 1];
    const { regime, candle } = nextCandle(fx, prev.c);
    const r = Math.log(candle.c / prev.c);
    const like = SIG.map((s) => Math.exp(-(r * r) / (2 * s * s)) / s);
    const prior1 = (1 - fx.pVol) * P_TRANS[0][1] + fx.pVol * P_TRANS[1][1];
    const pVol = (prior1 * like[1]) / (prior1 * like[1] + (1 - prior1) * like[0]);
    const pnl = fx.pnl + (fx.pos * (candle.c - prev.c) * NOTIONAL) / prev.c;
    const next = { ...fx, regime, candles: [...fx.candles.slice(-89), candle], pVol, pnl };
    const { signal } = analyzeFx(next);
    const pos = signal === "alcista" ? 1 : signal === "bajista" ? -1 : fx.pos;
    return { ...next, pos };
  }

  /* ---------- Guion de la corrida (fases 01–08) ---------- */
  const PHASES = ["Match", "Tendencias", "Selección SKU", "Cotización FX", "Cobertura", "Orden", "Liquidación", "Aprendizaje"];
  const mxn = (v) => v.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
  const pct = (v) => `${(v * 100).toFixed(1)}%`;
  const num = (v) => Math.round(v).toLocaleString("es-MX");

  const SCRIPT = [
    [0, "CMX", "AG-33", (s) => `Match confirmado en ${s.sitio}: ${s.top.name} · ${num(s.qty)} piezas.`],
    [0, "AG-33", "AG-05", () => "El orquestador N4 despierta a los orquestadores de Match, Tendencias y FX."],
    [0, "PCN", "AG-05", (s) => `Match semántico proveedor ↔ comprador: similitud ${s.sim.toFixed(2)}.`],
    [0, "AG-05", "AG-06", () => "Proveedor verificado: licencia comercial, historial de exportación y fábrica auditada."],
    [0, "AG-05", "AG-07", (s) => `Scoring de confiabilidad: ${s.reliab}/100. Umbral N4 superado.`],
    [1, "INF", "AG-09", (s) => `Ingesta de influencers: ${num(s.top.mentions)} menciones en 72 h.`],
    [1, "AG-09", "AG-10", () => "Embeddings de producto actualizados en el grafo semántico."],
    [1, "AG-09", "AG-11", (s) => `Red neuronal 4·5·1: probabilidad de moda ${pct(s.top.score)}.`],
    [1, "AG-09", "IA1", (s) => `IA1 emite señal de tendencia: ${s.top.score > HOT ? "DE MODA" : "en observación"}.`],
    [2, "AG-09", "AG-12", (s) => `Pronóstico de demanda a 30 días: ${num(s.qty * (0.8 + s.top.score))} piezas.`],
    [2, "AG-09", "AG-13", (s) => `SKU seleccionado: ${s.top.name}.`],
    [2, "AG-09", "AG-14", (s) => `Ciclo de vida de la moda: pico estimado en ${Math.round(12 + 30 * (1 - s.top.score))} días.`],
    [3, "MFX", "AG-15", (s) => `Spot MXN/CNY ${s.fxa.last.c.toFixed(4)} · media 20 velas ${s.fxa.sma.toFixed(4)}.`],
    [3, "AG-15", "AG-16", (s) => `Régimen de volatilidad (Markov 2 estados): P(volátil) ${pct(s.fx.pVol)}.`],
    [3, "AG-15", "AG-17", (s) => `Soporte ${s.fxa.support.toFixed(4)} · resistencia ${s.fxa.resistance.toFixed(4)}.`],
    [4, "AG-17", "AG-18", (s) => `Señal de velas: ${s.fxa.signal.toUpperCase()} · z = ${s.fxa.z.toFixed(2)}.`],
    [4, "AG-15", "AG-20", (s) => `Pay Mex asume el riesgo cambiario: cobertura ${pct(s.fxa.hedge)} y tipo de cambio fijo al cliente.`],
    [4, "AG-21", "AG-20", (s) => `Centinela de exposición: ${mxn(s.total * s.fxa.hedge)} dentro del límite.`],
    [4, "AG-22", "AG-20", () => "Centinela de drawdown: pérdida máxima simulada dentro de política."],
    [5, "AG-33", "IA2", () => "IA2 decide la compra: tendencia + match + costo cambiario cubierto."],
    [5, "AG-05", "AG-08", (s) => `Negociación: ¥${s.price.toFixed(2)} por pieza, MOQ aceptado.`],
    [5, "IA2", "IA2.1", (s) => `Orden al proveedor por ¥${num(s.price * s.qty)}.`],
    [5, "IA2.1", "LOG", () => "Logística CN → MX reservada con trazabilidad por lote."],
    [6, "AG-33", "IA3", () => "IA3 ejecuta la operación cambiaria."],
    [6, "IA3", "IA3.1", (s) => `Cotización spot ejecutada a ${s.fxa.last.c.toFixed(4)} MXN por CNY.`],
    [6, "IA3", "BMX", (s) => `Liquidación SPEI del comprador: ${mxn(s.total)}.`],
    [6, "AG-31", "BMX", () => "Conciliación completa: orden, divisas y SPEI cuadran."],
    [7, "AG-33", "AG-03", (s) => `Evaluador autoevolutivo: resultado FX simulado ${mxn(s.fx.pnl)}.`],
    [7, "AG-29", "AG-03", () => "Deriva del modelo revisada; pesos de la red de tendencias recalibrados."],
    [7, "AG-33", "AG-02", (s) => `Planificador recursivo reinicia: la corrida ${s.run + 1} hereda lo aprendido.`],
  ];

  /* ---------- Perfil del enjambre por sitio ----------
   * El grafo, las fases y el motor son los mismos en todos los sitios (un solo producto N4).
   * Cada sitio cambia su caso (panel izquierdo) y abre cada fase con su propio evento,
   * que también es el «qué hizo Pay Mex» del panel VC. [de, a, texto] por fase 01–08. */
  const PERFILES = {
    "Deep Supplier": { panel: ["Match profundo (persona moral)", [["Comprador", "Comercializadora Deep Supplier, S.A. de C.V. (demo)"],
      ["Proveedor en China", "Shenzhen Lianfa Trading Co., Ltd. (demo)"], ["Criterio", "Similitud semántica + fábrica auditada"]]], pasos: [
      ["PCN", "AG-05", "Deep Supplier compara 3 proveedores candidatos por similitud semántica con el pedido."],
      ["AG-05", "AG-09", "Deep Supplier cruza la tendencia con la capacidad real de cada fábrica."],
      ["AG-05", "AG-13", "El SKU solo se aprueba si el proveedor elegido surte el MOQ a tiempo."],
      ["AG-05", "AG-15", "El costo del proveedor se convierte a MXN con el spot para comparar margen."],
      ["AG-07", "AG-20", "La confiabilidad del proveedor entra al cálculo de la cobertura."],
      ["AG-05", "AG-08", "Deep Supplier negocia precio y MOQ con el proveedor mejor calificado."],
      ["AG-31", "BMX", "El pago se concilia contra la orden del proveedor verificado."],
      ["AG-03", "AG-07", "El resultado de la orden actualiza el scoring del proveedor para el próximo match."]] },
    Tendencias: { panel: ["Señal de tendencias", [["Fuente", "Influencers y redes (demo, sin scraping)"],
      ["Modelo", "Perceptrón 4·5·1"], ["Uso", "Decidir qué comprar antes del pico"]]], pasos: [
      ["INF", "AG-09", "Tendencias abre la corrida: lee menciones de influencers antes del match."],
      ["AG-09", "AG-11", "El detector de viralidad separa la moda pasajera de la demanda sostenida."],
      ["AG-12", "AG-13", "El SKU se elige por pronóstico de demanda, no por intuición."],
      ["AG-09", "AG-15", "El pico de moda estimado define el plazo de la cobertura cambiaria."],
      ["AG-28", "AG-09", "Centinela de sesgo: la señal no puede depender de un solo influencer."],
      ["IA1", "IA2", "La señal DE MODA autoriza la compra antes del pico."],
      ["AG-31", "BMX", "Venta y pago se registran para medir la señal contra ventas reales."],
      ["AG-03", "AG-11", "La precisión de la señal reentrena la red de tendencias."]] },
    "Open Bank": { panel: ["Piloto Openbank México (propuesta)", [["Banco", "Openbank México (propuesta, sin conexión)"],
      ["Capas", "13 startups modulares como agentes"], ["Núcleo bancario", "Sin cambios"]]], pasos: [
      ["AG-33", "AG-01", "Open Bank: la gobernanza N4 conecta las 13 capacidades como agentes sin tocar el núcleo del banco."],
      ["AG-01", "AG-09", "Se activa la capacidad de inteligencia comercial para el cliente PyME del banco."],
      ["AG-02", "AG-13", "El planificador sigue la matriz de priorización con pesos editables."],
      ["AG-01", "AG-15", "Capacidad FX del banco: cotiza MXN/CNY al cliente PyME."],
      ["AG-04", "AG-21", "Las políticas del banco se aplican como límites de los centinelas."],
      ["AG-01", "IA2", "La decisión de compra queda trazable para el comité del banco."],
      ["IA3", "BMX", "Liquidación SPEI dentro del flujo del banco, sin custodia de Pay Mex."],
      ["AG-03", "AG-01", "El piloto se mide por adopción de cada cliente del banco."]] },
    "Quantum HFT": { panel: ["Ejecución KIILONOVA × PAY MEX", [["Motor", "C++ / Rust de referencia (demo)"],
      ["Mercado", "MXN/CNY sintético con semilla fija"], ["Objetivo", "Menor costo de ejecución en bps"]]], pasos: [
      ["AG-33", "AG-15", "Quantum HFT: el orquestador FX despierta primero para preparar la ejecución."],
      ["AG-15", "AG-16", "El motor mide microestructura y volatilidad antes de que llegue la orden."],
      ["AG-13", "AG-15", "El tamaño del SKU define el monto a ejecutar."],
      ["MFX", "AG-16", "Libro sintético MXN/CNY: spread y profundidad por nivel."],
      ["AG-30", "AG-20", "Centinela de latencia: la ejecución entra en la ventana objetivo."],
      ["AG-15", "IA3", "La orden FX se divide en tramos para bajar el impacto de mercado."],
      ["IA3", "IA3.1", "Ejecución registrada con su costo en puntos base."],
      ["AG-03", "AG-17", "El costo de ejecución recalibra los parámetros del motor."]] },
    Investment: { panel: ["Memo de inversión · SFOS", [["Producto", "Semantic Financial Operating System"],
      ["Validación", "Plan de 90 días"], ["Evidencia", "Ningún dato marcado como VALIDADO"]]], pasos: [
      ["AG-33", "AG-01", "Investment: el sistema operativo financiero abre un expediente por PyME importadora."],
      ["AG-01", "AG-09", "Línea de ingreso 1: inteligencia comercial por suscripción."],
      ["AG-02", "AG-13", "La selección de SKU pasa por el nivel de autonomía que permite la gobernanza."],
      ["AG-01", "AG-15", "Línea de ingreso 2: FX con tipo de cambio fijo al cliente."],
      ["AG-04", "AG-20", "Línea de ingreso 3: cobertura cobrada al cliente."],
      ["AG-01", "IA2", "Línea de ingreso 4: el pago de la orden pasa por Pay Mex."],
      ["AG-31", "BMX", "El ingreso por cuenta se consolida en el expediente."],
      ["AG-03", "AG-02", "La retención de la cuenta alimenta el plan de 90 días."]] },
    Bitinvestment: { panel: ["Alianza con fondo (exploratoria)", [["Socios", "PAY MEX + KIILONOVA + BITINVESTMENT"],
      ["Quant Lab", "Monte Carlo FX"], ["Tracción", "Reportada por el fundador, sin validar"]]], pasos: [
      ["AG-33", "AG-15", "Bitinvestment: el flujo México–China se trata como exposición que un fondo puede gestionar."],
      ["AG-09", "AG-12", "La demanda pronosticada estima el flujo FX del próximo mes."],
      ["AG-13", "AG-20", "Cada SKU aprobado suma monto al libro de exposición."],
      ["AG-15", "AG-16", "Quant Lab: Monte Carlo del MXN/CNY con régimen de volatilidad."],
      ["AG-20", "AG-21", "El fondo cubre una parte; el resto queda dentro del límite de exposición."],
      ["AG-15", "IA3", "La orden FX se suma al flujo del mes para el fondo."],
      ["IA3", "BMX", "Liquidación conciliada; el reparto del spread con el fondo es un supuesto."],
      ["AG-03", "AG-16", "El error del Monte Carlo fuera de muestra queda registrado para el comité."]] },
    Tensor: { panel: ["Tensor Intelligence", [["Tensor", "X[activo, variable, tiempo, mercado]"],
      ["Factores", "Descomposición CP / Tucker"], ["Datos", "Simulador determinista (DEMO)"]]], pasos: [
      ["AG-33", "AG-15", "Tensor: la operación entra como una nueva rebanada del tensor de mercado."],
      ["AG-10", "AG-15", "Los embeddings de tendencia se agregan como variable del tensor."],
      ["AG-12", "AG-16", "Descomposición CP: factores latentes que explican demanda y precio."],
      ["MFX", "AG-16", "Descomposición Tucker sobre MXN/CNY y criptoactivos: régimen actual."],
      ["AG-29", "AG-20", "Se vigila la deriva de los factores antes de fijar la cobertura."],
      ["AG-15", "IA2", "La decisión usa el factor de riesgo, no un indicador suelto."],
      ["IA3", "IA3.1", "La ejecución se registra para validar el factor fuera de muestra."],
      ["AG-03", "AG-29", "El poder explicativo fuera de muestra se actualiza con validación estricta."]] },
    Alfa: { panel: ["Piloto institucional · custodia cero", [["Contraparte", "Mesa institucional en evaluación"],
      ["Motores", "13 en Rust + C++"], ["Custodia", "Cero: Pay Mex no toca fondos"]]], pasos: [
      ["AG-33", "AG-15", "Alfa: el piloto arranca con custodia cero; Pay Mex no toca los fondos de la mesa."],
      ["AG-15", "AG-16", "Latencia comparada: ruta actual ~15 ms frente al motor ~35 µs (simulado)."],
      ["AG-13", "AG-15", "El tamaño de la orden define cuál de los 13 motores entra al piloto."],
      ["MFX", "AG-15", "Motor de cotización de baja latencia sobre MXN/CNY."],
      ["AG-24", "AG-20", "El riesgo de contraparte se revisa antes de cubrir."],
      ["AG-15", "IA3", "Orden enviada al motor; el impacto se mide en puntos base."],
      ["IA3", "BMX", "Liquidación por SPEI con custodia cero."],
      ["AG-03", "AG-02", "La mejora de PnL en bps se documenta para pasar de piloto a licencia."]] },
    Gamma: { panel: ["Cohorte de 13 comerciantes", [["Cohorte", "13 comerciantes que ya importan de China"],
      ["Ruta", "Trade → Safe → Bank → Solution"], ["Comerciante", "Integrante de la cohorte (demo)"]]], pasos: [
      ["CMX", "AG-05", "Gamma: un comerciante de la cohorte de 13 abre una orden recurrente."],
      ["AG-09", "AG-12", "La frecuencia de órdenes de la cohorte entra al pronóstico de demanda."],
      ["AG-13", "AG-05", "Trade: el SKU se compra al proveedor mejor calificado."],
      ["AG-15", "AG-16", "Bank: el comerciante paga en MXN con tipo de cambio fijo."],
      ["AG-20", "AG-21", "Safe: la orden queda cubierta contra el tipo de cambio."],
      ["IA2", "IA2.1", "Orden emitida; el ingreso por orden entra a la ecuación de ARR."],
      ["IA3", "BMX", "Liquidación SPEI; la capa Bank suma ingreso por cliente."],
      ["AG-03", "AG-02", "Solution: retención y frecuencia de la cohorte actualizan el memorándum."]] },
    Omega: { panel: ["Factura #EX-2026-89", [["Factura", "USD 250,000 · 60 días"],
      ["Corredor", "México–China"], ["Estrategias", "Sin cobertura, forward, opción, collar, factoraje"]]], pasos: [
      ["CMX", "AG-15", "Omega: la factura #EX-2026-89 (USD 250,000 a 60 días) entra al expediente."],
      ["AG-09", "AG-12", "La demanda pronosticada confirma el plazo de pago de la factura."],
      ["AG-13", "AG-20", "El monto de la factura fija la exposición a cubrir."],
      ["MFX", "AG-16", "Escenarios del tipo de cambio a 60 días con volatilidad estocástica."],
      ["AG-20", "AG-22", "Se comparan las estrategias por CVaR del importador."],
      ["AG-15", "IA3", "Se elige la estrategia con menor CVaR."],
      ["IA3", "BMX", "La cobertura se liquida y se cobra como servicio por factura."],
      ["AG-03", "AG-20", "El CVaR realizado reentrena la selección de estrategia."]] },
    Safe: { panel: ["Expediente EXP-DEMO-0001", [["Productos", "Seguro FX y seguro de mercancía (separados)"],
      ["Laboratorio", "Actuarial propio"], ["Pólizas", "No se emiten: DEMO"]]], pasos: [
      ["CMX", "AG-15", "Safe: se abre el expediente de importación EXP-DEMO-0001."],
      ["AG-09", "AG-12", "La demanda estimada define el valor de la mercancía asegurada."],
      ["AG-13", "AG-20", "El valor del SKU se suma a la suma asegurada de mercancía."],
      ["MFX", "AG-16", "Monte Carlo del tipo de cambio: VaR y ES al 95 y 99 %."],
      ["AG-20", "AG-22", "Se calcula la prima FX; el seguro de mercancía se cotiza por separado."],
      ["AG-04", "IA2", "Aprobación humana bloqueante antes de emitir (demo, sin póliza real)."],
      ["IA3", "BMX", "La prima se cobra por expediente."],
      ["AG-03", "AG-29", "Pérdida contra prima alimenta el laboratorio actuarial."]] },
    App: { panel: ["Comerciante en la app", [["Temporada", "Venta del 24 de diciembre de 2026"],
      ["Origen", "China, Bangladesh o Vietnam"], ["Producto", "Crédito de materiales + seguro FX"]]], pasos: [
      ["CMX", "AG-09", "App: el comerciante pide crédito de materiales para la temporada del 24 de diciembre."],
      ["AG-09", "AG-11", "La app muestra qué artículos están de moda para la temporada."],
      ["AG-13", "IA2", "El crédito se asigna solo al SKU que llega a tiempo."],
      ["AG-15", "AG-16", "La app muestra el tipo de cambio México–China antes de confirmar."],
      ["AG-20", "AG-21", "El seguro FX se activa dentro de la app."],
      ["IA2", "IA2.1", "La orden al proveedor se paga con el crédito de la app."],
      ["IA3", "BMX", "El comerciante paga en MXN por SPEI."],
      ["AG-03", "AG-02", "Se mide el uso de crédito y pago por cliente activo."]] },
    Triple: { panel: ["Tres links · un enjambre", [["A · fx-shield", "Seguro FX, Monte Carlo y Markov"],
      ["B · risk-treasury", "Sin cobertura vs forward vs opción"], ["C · dynamic", "Agentes recursivos y gobernanza"]]], pasos: [
      ["AG-33", "AG-01", "Triple: un solo enjambre alimenta los tres links con componentes compartidos."],
      ["AG-01", "AG-09", "Dynamic: los agentes recursivos evalúan la tendencia."],
      ["AG-02", "AG-13", "Dynamic: el planificador recursivo propone el SKU."],
      ["MFX", "AG-16", "FX Shield: Monte Carlo y motor de Markov sobre el tipo de cambio."],
      ["AG-20", "AG-22", "Risk Treasury: sin cobertura vs forward vs opción (Garman-Kohlhagen)."],
      ["AG-01", "IA2", "La gobernanza inmutable registra la decisión de compra."],
      ["IA3", "BMX", "El costo puesto se liquida y se concilia."],
      ["AG-03", "AG-02", "La conversión se mide por separado en cada uno de los tres links."]] },
    Usuario: { panel: ["Usuario final (PWA)", [["Usuario", "Comprador en móvil, desde 360 px"],
      ["Ubicación", "Estado elegido por el usuario"], ["Regla", "Ninguna compra sin autorización"]]], pasos: [
      ["CMX", "AG-09", "Usuario: el usuario abre la app y elige su estado."],
      ["AG-09", "AG-11", "La app muestra las tendencias con su fuente y su etiqueta DEMO."],
      ["AG-13", "IA2", "Recomendación: COMPRAR, ESPERAR, NEGOCIAR, CAMBIAR o NO COMPRAR."],
      ["AG-15", "AG-16", "Costo puesto calculado con un tipo de cambio supuesto (no Banxico)."],
      ["AG-20", "AG-21", "El riesgo cambiario lo asume Pay Mex, no el usuario."],
      ["IA2", "IA2.1", "La compra ocurre solo con autorización explícita del usuario."],
      ["IA3", "BMX", "Pago por SPEI y pedido con línea de tiempo."],
      ["AG-03", "AG-02", "La decisión del usuario alimenta la siguiente recomendación."]] },
    VC: { panel: ["Radar de oportunidades", [["Radar", "Tarjetas con evidencia (demo)"],
      ["Costo puesto", "Valor en aduana + IGI + DTA + IVA"], ["Agentes", "Arquitectura de Kiilonova"]]], pasos: [
      ["AG-33", "AG-05", "VC: el radar de oportunidades entrega una tarjeta con evidencia."],
      ["INF", "AG-09", "La evidencia de creadores y demanda se adjunta a la oportunidad."],
      ["AG-13", "AG-05", "La oportunidad se compara lado a lado con las guardadas."],
      ["AG-15", "AG-16", "Costo puesto en México: FOB, flete, seguro, IGI, DTA e IVA."],
      ["AG-20", "AG-22", "Se simulan escenarios antes de decidir."],
      ["IA2", "IA2.1", "Decisión: participar, lote piloto o no participar."],
      ["IA3", "BMX", "Solicitud de cotización y seguimiento del pedido."],
      ["AG-03", "AG-02", "El resultado del lote piloto ajusta el radar."]] },
  };
  // Inserta el evento propio del sitio al inicio de cada fase del guion común.
  const guionDe = (perfil) => {
    if (!perfil) return SCRIPT;
    return SCRIPT.flatMap((row, i) => {
      const ph = row[0];
      if (i > 0 && SCRIPT[i - 1][0] === ph) return [row];
      const [a, b, text] = perfil.pasos[ph];
      return [[ph, a, b, () => text], row];
    });
  };

  // Marca Paymex BTC (fuente: Luis-Dokkaebi/PayMexTriple · brand/)
  const SIMBOLO = `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 962 1296"><path fill-rule="evenodd" fill="currentColor" d="M 302 3.1 C 264.2 11.2,235.3 38.5,225.3 75.6 C 222.6 85.5,222.6 85.6,222.2 127.7 L 221.9 169.9 157.7 170.2 L 93.5 170.6 83.5 173.3 C 44.7 183.8,15 213.5,4.2 252.7 L 1.5 262.5 1.5 648 C 1.5 1065.2,1.1 1038,6.8 1055 C 17.3 1086.8,43 1112.9,74.5 1123.7 C 91.2 1129.4,89.5 1129.3,158.2 1129.7 L 222 1130.1 222 1156.9 C 222 1171.7,222.5 1188.3,223 1193.9 C 228.9 1251.4,277.2 1294.7,335 1294.4 C 389.1 1294.1,433.6 1257,444.5 1203 C 445.8 1196.6,446.1 1174.8,446.7 1052.8 L 447.3 910 349.4 909.8 L 251.5 909.5 246.6 907 C 239.6 903.4,230.3 892.9,225.2 882.8 L 221 874.4 221 657.4 C 221 416.1,220.4 435.9,227.9 420.5 C 233 410.1,241.4 401.5,251.3 396.6 C 265.7 389.5,248.3 390,486.5 390 L 701.5 390 707.3 392.4 C 721.6 398.3,733.2 408,737.9 417.9 L 740.5 423.5 740.8 517.8 L 741 612 851 612 L 961 612 961 444.8 C 961 263,961.1 268,955.4 250 C 944.5 215.3,916.9 187,882.7 175.5 C 867.5 170.4,860.7 170,794.3 170 L 733.1 170 732.8 127.8 C 732.4 85.9,732.4 85.4,729.8 75.9 C 720.2 40.4,694.3 14.4,658.7 4.3 C 645.1 0.5,606 -0.3,590 3 C 551.5 10.8,522.4 38,512.2 75.9 C 509.7 85.4,509.6 86,509.2 127.8 L 508.8 170 477.5 170 L 446.1 170 445.8 127.8 C 445.4 85.6,445.4 85.5,442.7 75.6 C 433.2 40.4,407.3 14.4,371.7 4.3 C 358.6 0.6,317 -0.1,302 3.1 M 536.3 686.8 C 526.3 690.3,519.2 698.3,517 708.4 C 516.2 712,516 757.5,516.2 865 L 516.5 1016.5 519.3 1022.2 C 522.5 1028.6,527.3 1033.3,533.9 1036.4 L 538.5 1038.5 693 1038.5 L 847.5 1038.5 853.2 1035.7 C 859.6 1032.5,864.3 1027.7,867.4 1021.1 L 869.5 1016.5 869.5 862 L 869.5 707.5 867.4 702.9 C 864.3 696.3,859.6 691.5,853.2 688.3 L 847.5 685.5 694.5 685.3 C 549.7 685.1,541.2 685.1,536.3 686.8"/></svg>`;
  const LOGOTIPO = `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1763 249"><path fill-rule="evenodd" fill="currentColor" d="M 57.6 0.7 C 47.8 3.2,42 12.6,42 25.9 L 42 32.8 28.2 33.2 C 10.7 33.6,4.9 36.8,1.1 47.9 C -0.4 52.6,-0.5 196.8,1.1 202.5 C 2.5 207.6,10.3 215.4,15 216.3 C 16.8 216.7,23.6 217,30.1 217 L 42 217 42 222.2 C 42 246.1,64.4 257.8,79.8 242 C 84.6 237,85 234.1,85 203.2 L 85 175 66.1 175 L 47.2 175 44.6 171.9 L 42 168.8 42 126.7 C 42 86.6,42.1 84.3,44 81.3 C 47.8 75,47.6 75,93.2 75 C 146.3 75,142 72.8,142 99.7 L 142 118 163 118 L 184 118 184 83.1 L 184 48.2 180.8 43.4 C 174.7 34.5,170.9 33.1,152.8 33 L 141 33 141 24.8 C 141 14.9,139 9.8,133.6 5.3 C 123.3 -3.1,107.8 -0.9,100.5 10 C 97.9 13.9,97.5 15.5,97.2 23.7 L 96.8 33 90.9 33 L 85 33 85 24.8 C 85 13.7,83.8 9.8,79 5.7 C 73.2 0.8,64.9 -1.1,57.6 0.7 M 1665.4 72.5 C 1636 76.5,1618 90.9,1612.6 114.7 C 1603.2 156.4,1633.6 183.3,1690 183.3 C 1717.2 183.2,1737.6 175.3,1752.3 159.1 C 1756.5 154.4,1762 144.7,1762 142.1 C 1762 140.2,1713.5 140.6,1712 142.5 C 1701.5 155.1,1677.7 156.1,1666.4 144.4 C 1650.3 127.8,1662.6 100,1686.1 100 C 1698.2 100,1710.1 104.6,1712.9 110.4 L 1714.3 113.3 1728.4 112.7 C 1736.1 112.3,1746.7 112,1751.8 112 C 1762.7 112,1762.7 112,1757.3 101.8 C 1750.8 89.4,1741.9 81.5,1728 76 C 1716.7 71.4,1685.7 69.7,1665.4 72.5 M 247.7 73.6 C 247.3 74,247 98.3,247 127.7 L 247 181 270 181 L 293 181 293 165.6 L 293 150.2 323.2 149.8 C 356.7 149.3,362.1 148.6,372.8 142.9 C 386.7 135.4,393.8 123.7,394 108.2 C 394.1 91.8,384.4 81.9,362.5 75.9 C 354.8 73.8,352.3 73.6,301.5 73.3 C 272.3 73.1,248.1 73.2,247.7 73.6 M 450.8 76.2 C 449.5 78,447.3 81.3,446 83.5 C 443.9 87,436.5 98.6,425.2 116 C 423.3 119,420.7 123.1,419.5 125 C 417.5 128.2,414 133.7,404.8 148 C 402.8 151,397.4 159.5,392.6 166.8 C 387.9 174.1,384 180.3,384 180.6 C 384 180.8,394.6 180.9,407.6 180.8 L 431.3 180.5 436.3 171.8 L 441.2 163 474.6 163 L 508.1 163 509.1 165.2 C 509.6 166.5,511.8 170.4,513.9 174 L 517.7 180.5 540.9 180.8 C 556.2 180.9,564 180.7,564 180 C 564 179.4,560.6 173.7,556.4 167.2 C 540.7 143,524.3 117.4,519.7 109.8 C 517.7 106.3,511.6 96.8,506.2 88.5 L 496.4 73.5 474.8 73.2 L 453.3 73 450.8 76.2 M 872.4 77.2 C 870.9 79.6,868.5 83.3,867 85.5 C 865.6 87.7,861.8 93.8,858.6 99 C 855.5 104.2,849.8 113.5,846.1 119.5 C 842.3 125.5,836.9 134.3,834.1 139 C 831.3 143.7,828.7 148.1,828.2 148.8 C 827.4 150,827.1 149.7,811.2 124 C 807.6 118.2,803.1 111,801.1 107.8 C 799.1 104.7,796 99.8,794.2 96.8 C 792.5 93.9,788.7 87.9,786 83.5 C 783.2 79.2,781 75.2,781 74.8 C 781 74.4,768.2 74,752.5 74 L 724 74 724 127.5 L 724 181 746.9 181 L 769.7 181 770.3 172.8 C 770.7 168.2,771 156.2,771.1 146 C 771.1 135.8,771.5 125.4,771.8 122.8 L 772.5 118.1 778.5 128.6 C 781.8 134.4,785.2 140.3,786.1 141.8 C 787 143.3,791.2 150.6,795.5 158 C 799.7 165.4,804.6 173.6,806.2 176.3 L 809.2 181 827.3 180.8 L 845.3 180.5 847 177.5 C 848 175.8,854.7 164.2,862 151.5 C 869.3 138.8,876 127.2,876.8 125.5 C 877.7 123.9,879.4 121,880.7 119.1 L 883 115.7 883 148.4 L 883 181 906 181 L 929 181 929 127 L 929 73 902 73 L 875 73 872.4 77.2 M 951 126 L 951 179 1016 179 L 1081 179 1081 166 L 1081 153 1040 153 L 999 153 999 145.5 L 999 138 1031.2 137.8 L 1063.5 137.5 1063.5 127.5 L 1063.5 117.5 1030.8 117.2 L 998 117 998 108.5 L 998 100 1037 100 L 1076.1 100 1075.8 86.8 L 1075.5 73.5 1013.2 73.2 L 951 73 951 126 M 1103.3 73.7 L 1087 74 1094.2 80.8 C 1098.2 84.5,1106 91.8,1111.5 97.1 C 1117 102.4,1126 110.8,1131.5 115.9 C 1137 121,1141.5 125.6,1141.5 126.1 C 1141.5 126.6,1129.7 138.8,1115.2 153.3 C 1100.8 167.8,1089 179.9,1089 180.3 C 1089 180.7,1099.3 181,1111.9 181 L 1134.7 181 1147.5 167.2 C 1154.6 159.7,1161.2 152.6,1162.2 151.5 C 1164 149.6,1164.3 149.8,1179.8 165.3 L 1195.5 181 1218 181 L 1240.5 181 1213.7 154.2 C 1199 139.5,1187 127,1187 126.3 C 1187 125.7,1199.5 113.7,1214.7 99.8 L 1242.4 74.5 1218.5 74.2 L 1194.5 73.9 1179.8 89.2 L 1165 104.5 1149.3 88.8 L 1133.5 73 1126.5 73.2 C 1122.6 73.3,1112.2 73.6,1103.3 73.7 M 1309 126 L 1309 179 1368.4 179 C 1432.9 179,1436.9 178.7,1448.3 173.5 C 1469.9 163.5,1468.2 133.1,1445.7 127.9 C 1440.4 126.6,1438 125,1441.6 125 C 1442.4 125,1445.2 123.6,1447.7 121.9 C 1458.7 114.3,1460.2 96.5,1450.6 86.2 C 1446.6 81.8,1440.2 78.6,1429.4 75.5 L 1420.8 73 1364.9 73 L 1309 73 1309 126 M 1473 86 L 1473 99 1494 99 L 1515 99 1515 139.5 L 1515 180 1538 180 L 1561 180 1561 139.5 L 1561 99 1581.5 99 L 1602 99 1602 86 L 1602 73 1537.5 73 L 1473 73 1473 86 M 544.5 76 C 545.5 77.1,558.8 90,574.1 104.7 L 602 131.4 602 156.2 L 602 181 625 181 L 648 181 648 155.6 L 648 130.3 659.2 119.4 C 665.4 113.4,678.3 100.7,688 91.3 L 705.5 74 679.5 74.1 L 653.5 74.1 639.6 90.1 C 631.9 98.8,625.3 106,625 106 C 624.6 106,618.8 100,612 92.8 C 605.2 85.5,598.4 78.3,597 76.8 L 594.5 74.1 568.6 74 C 542.8 74,542.7 74,544.5 76 M 292.6 99.7 C 292.3 100,292 105.7,292 112.2 L 292 124 309.2 124.2 C 332.8 124.5,336.5 124.3,341 122 C 351.5 116.7,349.9 105.3,338.2 101.7 C 333.3 100.1,293.9 98.4,292.6 99.7 M 1355 107.4 L 1355 116 1375.2 116 C 1386.4 116,1397.2 115.5,1399.3 114.9 C 1407 112.8,1409.4 106.6,1404.4 101.9 C 1401.9 99.5,1401.6 99.5,1378.4 99.2 L 1355 98.9 1355 107.4 M 467.9 116.6 C 464.9 121.8,461.2 128.4,459.7 131.1 L 456.9 136 474.5 136 C 488.3 136,492 135.7,491.4 134.8 C 488 128.6,474.4 107,473.9 107 C 473.6 107,470.9 111.3,467.9 116.6 M 100.7 133.8 C 99.2 135.4,99 139.2,99 166.3 C 99 196.8,99 196.9,101.2 198.4 C 103.1 199.8,107.9 200,133.2 200 C 161.7 200,163.1 199.9,165 198 C 166.9 196.1,167 194.7,167 166 C 167 137.3,166.9 135.9,165 134 C 162 131,103.3 130.9,100.7 133.8 M 1355 143.6 L 1355 152.2 1380.2 151.8 C 1407.3 151.5,1409.2 151.1,1411.1 146.3 C 1412.6 142.2,1410.3 138.8,1404.5 136.8 C 1400.4 135.4,1395.5 135.1,1377.2 135 L 1355 135 1355 143.6"/></svg>`;

  const CSS = `
:host{all:initial;display:block;--bg:#0c0b12;--panel:#14131c;--line:#2a2838;--tx:#e8e6f0;--mut:#9a97ab;--acc:#a78bfa;
font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--tx);background:var(--bg)}
*{box-sizing:border-box}[hidden]{display:none!important}button{font:inherit;color:inherit;cursor:pointer}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.hero{min-height:100svh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;
padding:48px 20px;background:radial-gradient(60% 50% at 50% 40%,#2b1f55 0%,var(--bg) 70%)}
.eyebrow{letter-spacing:.3em;font-size:12px;color:var(--mut);text-transform:uppercase}
.sym{color:#fff;margin:16px 0 6px;filter:drop-shadow(0 0 48px #a78bfa80)}.sym svg{display:block;height:clamp(100px,22vh,240px);width:auto}
.mark{margin:14px 0 0;color:#fff;font-weight:500}.mark svg{display:block;width:min(84vw,820px);height:auto;margin:0 auto}
.mark small{display:block;font-size:clamp(18px,2.6vw,34px);color:var(--mut);margin-top:12px;letter-spacing:.2em}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.top .mini{display:inline-block;vertical-align:-6px;margin-right:10px;color:#fff}.top .mini svg{height:30px;width:auto}
.prod{font-size:clamp(20px,3.2vw,40px);font-weight:700;max-width:1000px;margin:28px 0 8px;line-height:1.2}
.lvl{display:inline-block;margin-left:10px;padding:2px 14px;border:2px solid var(--acc);border-radius:999px;color:var(--acc);white-space:nowrap}
.sub{color:var(--mut);max-width:760px;font-size:clamp(14px,1.6vw,18px);line-height:1.5;margin:8px 0 22px}
.site{font-size:14px;margin-bottom:18px}.site b{color:var(--acc)}
.chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:900px}
.chip{border:1px solid var(--line);border-radius:999px;padding:5px 12px;font-size:12px;color:var(--mut);background:#ffffff08}
.chip.on{border-color:var(--acc);color:#fff;background:#a78bfa22}
.cta{margin-top:30px;border:1px solid var(--acc);background:var(--acc);color:#120c24;font-weight:700;border-radius:10px;padding:12px 20px}
button:focus-visible,[tabindex]:focus-visible{outline:2px solid #fff;outline-offset:2px}
.swarm{padding:16px;max-width:1680px;margin:0 auto}
.top{display:flex;flex-wrap:wrap;align-items:center;gap:16px;justify-content:space-between;padding:6px 4px 14px}
.top h2{margin:0;font-size:22px}.top p{margin:2px 0 0;color:var(--mut);font-size:13px}
.stats{display:flex;gap:22px;flex-wrap:wrap}.stat b{display:block;font-size:20px}
.stat span{font-size:10px;letter-spacing:.12em;color:var(--mut);text-transform:uppercase}
.state{color:#86efac}.state.off{color:var(--mut)}
.grid{display:grid;grid-template-columns:260px minmax(0,1fr) 340px;gap:12px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0}
.card h3{margin:0 0 10px;font-size:11px;letter-spacing:.14em;color:var(--mut);text-transform:uppercase;font-weight:600}
.scn{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}
.btn{background:#ffffff0a;border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:12px}
.btn.on,.btn[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:#120c24;font-weight:700}
dl{margin:0;display:grid;gap:8px}dt{font-size:11px;color:var(--mut)}
dd{margin:2px 0 0;font-size:13px;background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:6px 8px}
.ctrl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;margin-bottom:6px}
.ctrl label{display:flex;gap:5px;align-items:center;color:var(--mut)}.ctrl input[type=range]{width:90px;accent-color:var(--acc)}
.ctrl input[type=checkbox]{accent-color:#f59e0b}
.gwrap{position:relative;background:var(--bg);border-radius:10px;border:1px solid var(--line)}
svg{display:block;width:100%;height:auto;max-height:68vh}
.tip{position:absolute;top:10px;left:50%;transform:translateX(-50%);background:#14131ccc;border:1px solid var(--line);
border-radius:8px;padding:6px 12px;font-size:13px;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}
.tip .mono{color:var(--acc);margin-right:6px}
.legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;margin-top:8px;align-items:center}
.legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
.legend .r{color:var(--mut)}.zoom{margin-left:auto;display:flex;gap:6px}
.tabs{display:flex;gap:4px;margin-bottom:10px}
.tabs button{flex:1;background:none;border:0;border-bottom:2px solid transparent;padding:6px 2px;font-size:12px;color:var(--mut)}
.tabs button[aria-selected=true]{color:#fff;border-color:var(--acc)}
.log{height:520px;overflow:auto;font-size:12.5px;line-height:1.45}
.log div{display:grid;grid-template-columns:42px 1fr;gap:6px;padding:4px 0;border-bottom:1px solid #ffffff08}
.log time{color:var(--mut)}.tag{display:inline-block;border:1px solid;border-radius:5px;padding:0 5px;margin-right:6px;font-size:11px}
.kv{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;font-size:12.5px}.kv span:nth-child(odd){color:var(--mut)}
.phases{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;margin-top:12px}
.phases button{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px;text-align:left;font-size:13px}
.phases .mono{color:#86efac;margin-right:6px}.phases button[aria-current=step]{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}
.below{display:grid;grid-template-columns:1fr 1.4fr;gap:12px;margin-top:12px}
.trend{display:grid;grid-template-columns:1fr 120px 52px;gap:8px;align-items:center;font-size:13px;padding:5px 0}
.bar{height:8px;border-radius:4px;background:#ffffff10;overflow:hidden}.bar i{display:block;height:100%;background:#34d399}
.hot{font-size:10px;color:#120c24;background:#34d399;border-radius:4px;padding:1px 5px;margin-left:6px;font-weight:700}
canvas{display:block;width:100%;height:260px}
.fxrow{display:flex;flex-wrap:wrap;gap:16px;font-size:12.5px;margin-top:8px}.fxrow b{font-size:15px}
.up{color:#34d399}.dn{color:#f87171}.note{font-size:11px;color:var(--mut);margin:10px 0 0;line-height:1.4}
@media (max-width:1180px){.grid,.below{grid-template-columns:1fr}.log{height:300px}.phases{grid-template-columns:repeat(4,1fr)}}
.links{padding:28px 16px 8px;max-width:1680px;margin:0 auto}
.links>h2{margin:0;font-size:22px}.links>p{margin:4px 0 16px;color:var(--mut);font-size:13px;max-width:900px}
.lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
.lk{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}
.lk.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}
.lkh{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
.lkh b{font-size:15px}.lkh p{margin:2px 0 0;color:var(--mut);font-size:12px}
.badge{font-size:10px;letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--line);border-radius:999px;padding:2px 8px;color:var(--mut);white-space:nowrap}
.lk.on .badge{border-color:var(--acc);color:#fff;background:#a78bfa33}
.lks{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}
.lks span{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:4px 2px;font-size:10px;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.lks b{display:block;font-size:14px;color:var(--tx);letter-spacing:0}
.lk h4{margin:2px 0 0;font-size:10px;letter-spacing:.14em;color:var(--mut);text-transform:uppercase}
.lk p.t{margin:0;font-size:12.5px;line-height:1.45}
.lka{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:4px}
.lka a{color:#120c24;background:var(--acc);border-radius:8px;padding:5px 10px;font-size:12px;font-weight:700;text-decoration:none}
.lka a:focus-visible{outline:2px solid #fff;outline-offset:2px}
.swarm{max-width:2400px}
.cols{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
@media (min-width:1700px){.cols{grid-template-columns:minmax(0,1fr) minmax(460px,30%)}
.vc{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto}}
.vc h3{color:#fff;font-size:12px}.vc h3 .mono{color:var(--acc);margin-right:6px}
.vch{display:flex;justify-content:space-between;gap:10px;align-items:baseline;margin-bottom:10px}
.vch b{font-size:17px}.vch span{font-size:11px;color:var(--mut)}
.ph{border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:10px}
.ph>p{margin:0 0 8px;font-size:12px;color:var(--mut);line-height:1.4}
.vt{width:100%;border-collapse:collapse;font-size:12px}
.vt th{text-align:left;font-weight:600;color:var(--mut);font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:4px 6px;border-bottom:1px solid var(--line)}
.vt td{padding:5px 6px;border-bottom:1px solid #ffffff08;vertical-align:top;line-height:1.35}
.vt tr.f td{background:#a78bfa14}.vt tr.cur td{background:#86efac12}
.vt .mono{white-space:nowrap}.ok{color:#86efac}.run{color:#fbbf24}.wait{color:var(--mut)}
.meter{display:inline-block;width:46px;height:6px;border-radius:3px;background:#ffffff14;vertical-align:middle;margin-right:6px;overflow:hidden}
.meter i{display:block;height:100%;background:var(--acc)}
.lock{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12px;color:var(--mut)}
.ht{display:grid;gap:8px;margin-bottom:10px}.ht div{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px}
.vc .ph h4{margin:10px 0 6px;font-size:10px;letter-spacing:.14em;color:var(--mut);text-transform:uppercase}
.vc .ht h4{margin:0 0 4px;font-size:10px;letter-spacing:.14em;color:var(--acc);text-transform:uppercase}.ht p{margin:0;font-size:12.5px;line-height:1.45}
.note.ev{margin:3px 0 0}
@media (max-width:640px){.phases{grid-template-columns:repeat(2,minmax(0,1fr))}.phases button{min-width:0}.vt{font-size:11px}.vt td,.vt th{padding:4px 3px}}
.live{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}
.live span{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:6px;font-size:10px;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.live b{display:block;font-size:14px;color:var(--tx);letter-spacing:0;margin-top:2px}`;

  const TEMPLATE = `
<section class="hero" aria-label="Orquestación Semántica Recursiva Autoevolutiva Nivel 4">
  <div class="eyebrow">Pay Mex · un solo producto</div>
  <div class="sym">${SIMBOLO}</div>
  <h1 class="mark"><span class="sr">Paymex BTC Core</span>${LOGOTIPO}<small>CORE</small></h1>
  <div class="prod">Orquestación Semántica Recursiva Autoevolutiva <span class="lvl">Nivel 4</span></div>
  <p class="sub">Todas las soluciones de Pay Mex en un solo producto: un enjambre de 33 agentes que, después del match con el proveedor,
  decide qué artículos están de moda por los influencers y cubre el tipo de cambio México–China asumiendo el riesgo.</p>
  <div class="site">Estás en <b data-k="sitio"></b> · módulo <b data-k="modulo"></b></div>
  <div class="chips" data-k="chips"></div>
  <button class="cta" type="button" data-a="go">Ver la orquestación después del match ↓</button>
</section>
<section class="links" aria-label="Enlaces de la página de inicio">
  <h2 data-k="ltitle">Enlaces · un solo formato Paymexbtc Core</h2>
  <p>Cada enlace usa la misma estructura del enjambre de 33 agentes. El contenido es el de cada sitio: su flujo, su orquestador foco,
  su hipótesis y su tesis. Son supuestos por validar, no resultados.</p>
  <div class="lgrid" data-k="links"></div>
</section>
<section class="swarm" data-k="swarm" aria-label="Orquestación después del match">
 <div class="cols"><div class="main">
  <div class="top"><div><h2><span class="mini" aria-hidden="true">${SIMBOLO}</span>Paymexbtc Core · Orquestación N4</h2>
    <p data-k="tsub">Enjambre de 33 agentes · después del match: proveedor China → tendencia → FX MXN/CNY → SPEI</p></div>
    <div class="stats"><div class="stat"><b class="mono" data-k="sAg">0/33</b><span>Agentes activos</span></div>
    <div class="stat"><b class="mono" data-k="sCx">0</b><span>Conexiones</span></div>
    <div class="stat"><b class="mono" data-k="sSku">0</b><span>SKUs de moda</span></div>
    <div class="stat"><b class="mono" data-k="sExp">$0</b><span>Exposición cubierta</span></div>
    <div class="stat"><b class="mono state" data-k="sSt">● Ejecutando</b><span>Estado</span></div></div></div>
  <div class="grid">
    <aside class="card"><h3>Escenarios rápidos</h3><div class="scn" data-k="scn"></div><h3 data-k="mtitle">Match (persona moral)</h3><dl data-k="match"></dl></aside>
    <div class="card"><div class="ctrl">
      <button class="btn on" type="button" data-a="play">Pausar</button><button class="btn" type="button" data-a="step">Paso</button>
      <button class="btn" type="button" data-a="reset">Reiniciar</button>
      <label>Velocidad <input type="range" min="1" max="5" value="3" data-k="speed"></label>
      <label><input type="checkbox" data-t="mesh"> Malla 33×33</label><label><input type="checkbox" data-t="labels" checked> Etiquetas</label>
      <label><input type="checkbox" data-t="jer" checked> Jerarquía</label><label><input type="checkbox" data-t="flujo" checked> Flujo</label>
      <label><input type="checkbox" data-t="vig" checked> Vigilancia</label><label><input type="checkbox" data-t="coord" checked> Coordinación</label></div>
      <div class="gwrap" data-k="gwrap"><div class="tip" data-k="tip"></div></div><div class="legend" data-k="legend"></div></div>
    <aside class="card"><div class="tabs" role="tablist" data-k="tabs"></div><div data-k="panel"></div></aside>
  </div>
  <nav class="phases" data-k="phases" aria-label="Fases de la corrida"></nav>
  <div class="below">
    <div class="card"><h3>Red neuronal de tendencias · influencers</h3><div data-k="trends"></div>
      <p class="note">Perceptrón 4·5·1 sobre menciones, engagement, velocidad de crecimiento y sentimiento: probabilidad de que el artículo esté de moda.</p></div>
    <div class="card"><h3>Motor de tipo de cambio MXN/CNY · riesgo asumido por Pay Mex</h3>
      <canvas data-k="fx" role="img" aria-label="Velas del tipo de cambio MXN por CNY con soporte, resistencia y media"></canvas>
      <div class="fxrow" data-k="fxrow"></div>
      <p class="note">Matemática cuantitativa estadística: velas con volatilidad estocástica, régimen oculto de Markov de 2 estados,
      soportes y resistencias de 20 velas y reversión a la media (z-score) para operar en alza y en baja. Datos simulados con fines
      demostrativos; no constituye asesoría de inversión ni promesa de rendimiento.</p></div>
  </div>
 </div>
 <aside class="card vc" aria-label="Panel para Venture Capital y hedge funds">
  <div class="vch"><b>Panel VC · hedge fund</b><span>Orden: ejecución → desglose → tesis</span></div>
  <div class="ph"><h3><span class="mono">FASE 1</span>Ejecución y despliegue multi-agente</h3>
    <p>En vivo: AG-33 despierta a 4 orquestadores y cada uno sub-despliega sus agentes en cadena.</p>
    <table class="vt"><thead><tr><th>Nivel</th><th>Agente</th><th>Rol</th><th>Desplegados</th><th>Último evento</th></tr></thead>
    <tbody data-k="vc1"></tbody></table></div>
  <div class="ph"><h3><span class="mono">FASE 2</span>Qué hizo Pay Mex, paso a paso</h3>
    <p>Cada fase de la corrida actual, con la evidencia que acaba de registrar la bitácora.</p>
    <table class="vt"><thead><tr><th>#</th><th>Fase</th><th>Qué hizo Pay Mex</th><th>Estado</th></tr></thead>
    <tbody data-k="vc2"></tbody></table></div>
  <div class="ph"><h3><span class="mono">FASE 3</span>Hipótesis y tesis de inversión</h3>
    <div data-k="vc3lock" class="lock"></div><div data-k="vc3" hidden></div></div>
 </aside></div>
</section>`;

  const SVGNS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, text) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const sv = (tag, attrs = {}) => {
    const n = document.createElementNS(SVGNS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  };
  const nodeRadius = (id, g, label) => {
    if (id === "AG-33") return 30;
    if (g === "ia") return id.includes(".") ? 13 : 19;
    if (g === "ext") return 16;
    return label ? 22 : 15;
  };

  class OrquestacionN4 extends HTMLElement {
    connectedCallback() {
      if (this.root) return;
      this.root = this.attachShadow({ mode: "open" });
      this.applyStyles();
      const wrap = document.createElement("div");
      wrap.innerHTML = TEMPLATE; // plantilla estática: los datos variables se insertan con textContent
      this.root.append(wrap);
      this.sitio = this.getAttribute("sitio") || "Pay Mex";
      this.modulo = this.getAttribute("modulo") || "Orquestación N4";
      Object.assign(this, { pos: layout(), edges: buildEdges(), tab: "log", speed: 3, playing: true, visible: true, history: [], run: 0, phase: 0 });
      Object.assign(this, { enlace: enlaceDe(this.sitio), unlocked: false });
      this.perfil = this.enlace ? PERFILES[this.enlace[0]] : null;
      this.script = guionDe(this.perfil);
      this.pasos = this.perfil ? this.perfil.pasos.map((p) => p[2]) : PASOS;
      this.reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.renderHero();
      this.renderLinks();
      this.renderStatic();
      this.buildVc();
      this.buildGraph();
      this.bind();
      this.reset("base");
      this.observe();
    }

    disconnectedCallback() {
      clearTimeout(this.timer);
      if (this.io) this.io.disconnect();
      if (this.ro) this.ro.disconnect();
    }

    $(k) { return this.root.querySelector(`[data-k="${k}"]`); }

    applyStyles() {
      if ("adoptedStyleSheets" in ShadowRoot.prototype && "replaceSync" in CSSStyleSheet.prototype) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(CSS);
        this.root.adoptedStyleSheets = [sheet];
      } else {
        this.root.append(el("style", {}, CSS));
      }
    }

    renderHero() {
      this.$("sitio").textContent = this.sitio;
      this.$("modulo").textContent = this.modulo;
      const here = this.enlace ? this.enlace[0] : "";
      SOLUCIONES.forEach((s) => {
        const on = s === here;
        this.$("chips").append(el("span", { class: on ? "chip on" : "chip" }, s));
      });
    }

    /* ---------- Enlaces de la página de inicio ---------- */
    renderLinks() {
      const here = this.enlace ? this.enlace[0] : "";
      this.$("ltitle").textContent = `${ENLACES.length} enlaces · un solo formato Paymexbtc Core`;
      if (this.perfil) this.$("mtitle").textContent = this.perfil.panel[0];
      if (this.enlace) this.$("tsub").textContent = `Enjambre de 33 agentes · ${this.enlace[0]}: ${this.enlace[1]} · proveedor China → tendencia → FX MXN/CNY → SPEI`;
      this.$("links").replaceChildren(...ENLACES.map(([name, flujo, foco, urls, hip, tesis, metrica]) => {
        const on = name === here;
        const card = el("article", { class: on ? "lk on" : "lk", "aria-label": `Paymexbtc Core · ${name}` });
        const head = el("div", { class: "lkh" });
        const title = el("div");
        title.append(el("b", {}, `Paymexbtc Core · ${name}`), el("p", {}, `Enjambre de 33 agentes · ${flujo}`));
        head.append(title, el("span", { class: "badge" }, on ? "Estás aquí" : "Enlace"));
        const stats = el("div", { class: "lks" });
        [["33", "agentes"], ["4", "orquestadores"], ["8", "fases"], [foco, "foco"]].forEach(([v, k]) => {
          const box = el("span");
          box.append(el("b", { class: "mono" }, v), document.createTextNode(k));
          stats.append(box);
        });
        const acts = el("div", { class: "lka" });
        urls.forEach(([t, href]) => acts.append(el("a", { href, target: "_blank", rel: "noopener noreferrer" }, `Abrir ${t} ↗`)));
        card.append(head, stats,
          el("h4", {}, `Orquestador foco · ${foco} ${AGENT_BY_ID[foco][2]}`),
          el("h4", {}, "Hipótesis"), el("p", { class: "t" }, hip),
          el("h4", {}, "Tesis"), el("p", { class: "t" }, tesis),
          el("h4", {}, "Métrica a validar"), el("p", { class: "t" }, metrica), acts);
        return card;
      }));
    }

    /* ---------- Panel VC: estructura fija; renderVc solo actualiza valores ---------- */
    buildVc() {
      const e = this.enlace;
      const box = this.$("vc3");
      const ht = el("div", { class: "ht" });
      const block = (h, t) => { const d = el("div"); d.append(el("h4", {}, h), el("p", {}, t)); return d; };
      ht.append(
        block("Hipótesis · producto único N4", "Un solo enjambre de 33 agentes puede ejecutar de punta a punta la importación México–China: match, tendencia, compra, cambio de divisas, pago y aprendizaje."),
        block(`Hipótesis · ${e ? e[0] : this.sitio}`, e ? e[4] : "Este sitio usa la orquestación N4 completa."),
        block(`Tesis · ${e ? e[0] : this.sitio}`, e ? e[5] : "Cada sitio es una puerta de entrada al mismo enjambre."));
      const live = el("div", { class: "live" });
      [["vSpread", "Spread FX de la corrida"], ["vExp", "Exposición cubierta"], ["vPnl", "Resultado FX sim."]].forEach(([k, t]) => {
        const s = el("span");
        s.append(document.createTextNode(t), el("b", { class: "mono", "data-k": k }, "—"));
        live.append(s);
      });
      const table = (heads, rows) => {
        const t = el("table", { class: "vt" });
        const hr = el("tr");
        heads.forEach((h) => hr.append(el("th", {}, h)));
        const tb = el("tbody");
        rows.forEach((r) => { const tr = el("tr"); r.forEach((c) => tr.append(el("td", {}, c))); tb.append(tr); });
        const th = el("thead"); th.append(hr);
        t.append(th, tb);
        return t;
      };
      box.append(ht,
        el("h4", {}, "Por qué genera retorno"), table(["Motor de ingreso", "Mecanismo", "Palanca de escala"], MOTORES),
        el("h4", {}, "Riesgo y control (hedge fund)"), table(["Riesgo", "Centinela que lo vigila"], RIESGOS),
        el("h4", {}, "Corrida actual · números simulados"), live,
        el("h4", {}, "Métrica que valida la tesis"), el("p", { class: "note" }, e ? e[6] : "Órdenes ejecutadas por el enjambre y margen por orden."),
        el("p", { class: "note" }, "Retorno esperado = órdenes × (comisión + spread FX cubierto) + suscripciones, con costo marginal que baja en cada corrida. Es una hipótesis: todas las cifras son simuladas y no constituyen asesoría de inversión ni promesa de rendimiento."));
      this.rows1 = DESPLIEGUE.map(([lvl, id, rol, ids]) => {
        const tr = el("tr", { class: e && id === e[2] ? "f" : "" });
        const meter = el("span", { class: "meter" }); const fill = el("i", { style: "width:0%" }); meter.append(fill);
        const cnt = el("td", { class: "mono" }); const n = el("span"); cnt.append(meter, n);
        const last = el("td", {}, "—");
        tr.append(el("td", { class: "mono" }, lvl), el("td", { class: "mono" }, id), el("td", {}, rol), cnt, last);
        this.$("vc1").append(tr);
        return { ids, fill, n, last, key: id };
      });
      this.rows2 = PHASES.map((p, i) => {
        const tr = el("tr");
        const what = el("td"); const ev = el("div", { class: "note ev" });
        what.append(document.createTextNode(this.pasos[i]), ev);
        const st = el("td", { class: "mono" });
        tr.append(el("td", { class: "mono" }, String(i + 1).padStart(2, "0")), el("td", {}, p), what, st);
        this.$("vc2").append(tr);
        return { tr, ev, st };
      });
    }

    record(ph, id, text) {
      this.maxPhase = Math.max(this.maxPhase, ph);
      this.phaseLog[ph] = `${id} · ${text}`;
      const row = this.rows1.find((r) => r.ids.includes(id));
      if (row) this.groupLog[row.key] = text;
      if (ph === PHASES.length - 1) this.unlocked = true;
    }

    renderVc(s) {
      if (!this.rows1) return;
      this.rows1.forEach((r) => {
        const on = r.ids.filter((id) => this.seen.has(id)).length;
        r.fill.style.width = `${(100 * on) / r.ids.length}%`;
        r.n.textContent = `${on}/${r.ids.length}`;
        r.last.textContent = this.groupLog[r.key] || "En espera";
      });
      this.rows2.forEach((r, i) => {
        const done = i < this.phase || (i === this.phase && this.i >= this.script.length);
        const cur = i === this.phase && this.i > 0 && !done;
        r.tr.className = cur ? "cur" : "";
        r.st.className = `mono ${done ? "ok" : cur ? "run" : "wait"}`;
        r.st.textContent = done ? "✓ Hecho" : cur ? "● En curso" : "Pendiente";
        r.ev.textContent = this.phaseLog[i] || "";
      });
      const lock = this.$("vc3lock");
      const box = this.$("vc3");
      if (this.unlocked) {
        lock.hidden = true; box.hidden = false;
        this.$("vSpread").textContent = mxn(s.total - s.total / SPREAD);
        this.$("vExp").textContent = mxn(s.total * s.fxa.hedge);
        this.$("vPnl").textContent = mxn(this.fx.pnl);
        return;
      }
      lock.hidden = false; box.hidden = true;
      const done = Math.round((100 * this.i) / this.script.length);
      const meter = el("span", { class: "meter" }); meter.append(el("i", { style: `width:${done}%` }));
      lock.replaceChildren(meter, document.createTextNode(`Se abre al terminar la ejecución (${done}% de la corrida).`),
        el("button", { class: "btn", type: "button", "data-a": "thesis" }, "Ver la tesis ahora"));
    }

    renderStatic() {
      [["base", "Base"], ["viral", "Tendencia viral"], ["peso", "Peso débil"], ["vol", "Volatilidad alta"]].forEach(([k, t]) => {
        this.$("scn").append(el("button", { class: "btn", type: "button", "data-s": k, "aria-pressed": "false" }, t));
      });
      const legend = this.$("legend");
      Object.values(GROUPS).forEach((g) => {
        const item = el("span");
        item.append(el("i", { style: `background:${g.color}` }), document.createTextNode(`${g.label} `), el("span", { class: "r mono" }, g.range));
        legend.append(item);
      });
      legend.append(el("span", { class: "r" }, "∞ Autoevolutivo"), el("span", { class: "r mono", "data-k": "count" }));
      const zoom = el("span", { class: "zoom" });
      [["zin", "+", "Acercar"], ["zout", "−", "Alejar"], ["fit", "Ajustar", "Ajustar"], ["full", "⛶", "Pantalla completa"]]
        .forEach(([a, t, l]) => zoom.append(el("button", { class: "btn", type: "button", "data-a": a, "aria-label": l }, t)));
      legend.append(zoom);
      [["log", "Bitácora"], ["exp", "Expediente"], ["agent", "Agente"], ["learn", "Aprendizaje"]].forEach(([k, t]) => {
        this.$("tabs").append(el("button", { type: "button", role: "tab", "data-tab": k, "aria-selected": String(k === "log") }, t));
      });
      PHASES.forEach((p, i) => {
        const b = el("button", { type: "button", "data-ph": String(i) });
        b.append(el("span", { class: "mono" }, String(i + 1).padStart(2, "0")), document.createTextNode(p));
        this.$("phases").append(b);
      });
    }

    buildGraph() {
      this.vb = { ...VIEW };
      const svg = sv("svg", { viewBox: `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`, role: "img", "aria-label": "Grafo del enjambre de 33 agentes" });
      this.layers = {};
      ["mesh", "jer", "coord", "vig", "flujo", "pulse", "nodes"].forEach((k) => { this.layers[k] = sv("g"); svg.append(this.layers[k]); });
      const ags = AGENTS.filter((a) => a[0].startsWith("AG"));
      ags.forEach((a, i) => ags.slice(i + 1).forEach((b) => {
        const p = this.pos[a[0]]; const q = this.pos[b[0]];
        this.layers.mesh.append(sv("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: "#ffffff", "stroke-opacity": 0.035 }));
      }));
      this.layers.mesh.style.display = "none";
      const look = { jer: ["#a78bfa", "", 0.35], flujo: ["#fbbf24", "", 0.45], vig: ["#f472b6", "4 4", 0.35], coord: ["#94a3b8", "2 5", 0.3] };
      this.edgeEls = this.edges.map((e) => {
        const p = this.pos[e.a]; const q = this.pos[e.b]; const [c, dash, op] = look[e.type];
        const line = sv("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: c, "stroke-opacity": op, "stroke-width": 1.2, "stroke-dasharray": dash });
        line.dataset.op = String(op);
        this.layers[e.type].append(line);
        return line;
      });
      this.nodeEls = {};
      AGENTS.forEach((a) => this.addNode(a));
      this.svg = svg;
      this.$("gwrap").prepend(svg);
      this.$("count").textContent = `· ${AGENTS.length} nodos · ${this.edges.length} vínculos`;
    }

    addNode([id, g, name, label, evo]) {
      const { x, y } = this.pos[id];
      const color = GROUPS[g].color;
      const r = nodeRadius(id, g, label);
      const node = sv("g", { tabindex: 0, role: "button", "aria-label": `${id} ${name}`, style: "cursor:pointer" });
      if (evo) node.append(sv("circle", { cx: x, cy: y, r: r + 6, fill: "none", stroke: color, "stroke-opacity": 0.5, "stroke-dasharray": "3 3" }));
      const halo = sv("circle", { cx: x, cy: y, r: r + 10, fill: color, opacity: 0 });
      const body = sv("circle", { cx: x, cy: y, r, fill: "#161420", stroke: color, "stroke-width": 2, "stroke-opacity": 0.55 });
      const txt = sv("text", { x, y: y + 3.5, "text-anchor": "middle", fill: "#e8e6f0", "font-size": r > 20 ? 12 : 9, "font-family": "ui-monospace,monospace", "font-weight": 700 });
      txt.textContent = id;
      node.append(halo, body, txt);
      if (evo) {
        const inf = sv("text", { x, y: y - r - 9, "text-anchor": "middle", fill: color, "font-size": 12 });
        inf.textContent = "∞";
        node.append(inf);
      }
      if (label) {
        const lt = sv("text", { x, y: y + r + 16, "text-anchor": "middle", fill: "#cbc8d8", "font-size": 13, "data-label": 1 });
        lt.textContent = label;
        node.append(lt);
      }
      const select = () => { this.selected = id; this.setTip(id); this.showTab("agent"); };
      node.addEventListener("mouseenter", () => this.setTip(id));
      node.addEventListener("click", select);
      node.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(); } });
      this.layers.nodes.append(node);
      this.nodeEls[id] = { halo, body };
    }

    bind() {
      this.root.addEventListener("click", (ev) => {
        const t = ev.target.closest("button");
        if (t) this.onButton(t);
      });
      this.root.addEventListener("change", (ev) => {
        const k = ev.target.dataset.t;
        if (!k) return;
        const show = ev.target.checked ? "" : "none";
        if (k === "labels") this.svg.querySelectorAll("[data-label]").forEach((n) => { n.style.display = show; });
        else this.layers[k].style.display = show;
      });
      this.$("speed").addEventListener("input", (ev) => { this.speed = Number(ev.target.value); this.schedule(); });
    }

    onButton(t) {
      const { a, s, tab, ph } = t.dataset;
      if (a === "go") this.$("swarm").scrollIntoView({ behavior: this.reduced ? "auto" : "smooth" });
      else if (a === "play") this.setPlaying(!this.playing);
      else if (a === "step") { this.setPlaying(false); this.tick(); }
      else if (a === "reset") this.reset(this.scn);
      else if (a === "zin" || a === "zout") this.zoom(a === "zin" ? 0.8 : 1.25);
      else if (a === "fit") this.zoom(0);
      else if (a === "full") this.fullscreen();
      else if (a === "thesis") { this.unlocked = true; this.renderVc(this.state()); }
      else if (s) this.reset(s);
      else if (tab) this.showTab(tab);
      else if (ph !== undefined) this.jumpPhase(Number(ph));
    }

    fullscreen() {
      const w = this.$("gwrap");
      if (w.requestFullscreen) w.requestFullscreen().catch(() => this.addLog("", "Pantalla completa no disponible en este navegador."));
    }

    observe() {
      this.io = new IntersectionObserver((es) => { this.visible = es.some((e) => e.isIntersecting); this.schedule(); });
      this.io.observe(this.$("swarm"));
      this.ro = new ResizeObserver(() => this.drawFx());
      this.ro.observe(this.$("fx"));
    }

    zoom(f) {
      if (f === 0) this.vb = { ...VIEW };
      else {
        const v = this.vb; const cx = v.x + v.w / 2; const cy = v.y + v.h / 2;
        const w = Math.min(1400, Math.max(300, v.w * f)); const h = (w * VIEW.h) / VIEW.w;
        this.vb = { x: cx - w / 2, y: cy - h / 2, w, h };
      }
      this.svg.setAttribute("viewBox", `${this.vb.x} ${this.vb.y} ${this.vb.w} ${this.vb.h}`);
    }

    reset(scn) {
      Object.assign(this, {
        scn, run: this.run + 1, i: 0, t0: 0, phase: 0, active: new Set(), links: 0,
        seen: new Set(), maxPhase: -1, phaseLog: {}, groupLog: {},
        trends: stepTrends(makeTrends(), scn === "viral"), fx: makeFx(scn),
        qty: 2000 + Math.round(Math.random() * 6) * 500, price: 6 + Math.random() * 8,
        sim: 0.88 + Math.random() * 0.1, reliab: 82 + Math.round(Math.random() * 15),
      });
      this.root.querySelectorAll("[data-s]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.s === scn)));
      Object.values(this.nodeEls).forEach((n) => { n.halo.setAttribute("opacity", 0); n.body.setAttribute("stroke-opacity", 0.55); });
      this.logEl = el("div", { class: "log", role: "log", "aria-live": "off" });
      this.addLog("", `Corrida ${this.run} · escenario ${scn}: orquestación N4 sobre ${this.sitio}.`);
      if (this.enlace) this.addLog("", `Hipótesis de ${this.enlace[0]}: ${this.enlace[4]}`);
      const s = this.state();
      this.updateStats(s);
      this.showTab(this.tab);
      this.renderTrends();
      this.drawFx();
      this.setTip("AG-33");
      this.schedule();
    }

    state() {
      const fxa = analyzeFx(this.fx);
      const top = this.trends[0];
      const total = this.price * this.qty * fxa.last.c * SPREAD;
      return { sitio: this.sitio, top, qty: this.qty, price: this.price, sim: this.sim, reliab: this.reliab, fx: this.fx, fxa, total, run: this.run };
    }

    schedule() {
      clearTimeout(this.timer);
      if (!this.playing || !this.visible) return;
      this.timer = setTimeout(() => { this.tick(); this.schedule(); }, 2600 / this.speed);
    }

    setPlaying(on) {
      this.playing = on;
      const b = this.root.querySelector('[data-a="play"]');
      b.textContent = on ? "Pausar" : "Reanudar";
      b.classList.toggle("on", on);
      const st = this.$("sSt");
      st.textContent = on ? "● Ejecutando" : "❚❚ Pausado";
      st.classList.toggle("off", !on);
      this.schedule();
    }

    jumpPhase(ph) {
      const idx = this.script.findIndex((row) => row[0] === ph);
      if (idx < 0) return;
      this.i = idx;
      this.tick();
    }

    tick() {
      this.trends = stepTrends(this.trends, this.scn === "viral");
      this.fx = stepFx(this.fx);
      if (this.i >= this.script.length) { this.finishRun(); return; }
      const [ph, a, b, msg] = this.script[this.i];
      const s = this.state();
      this.i += 1;
      this.t0 += 1;
      this.phase = ph;
      this.activate(a);
      this.activate(b);
      this.pulse(a, b);
      const text = msg(s);
      this.addLog(b, text);
      this.record(ph, b, text);
      this.setTip(b);
      this.updateStats(s);
      this.renderTrends();
      this.drawFx();
      if (this.tab !== "log") this.showTab(this.tab);
    }

    finishRun() {
      const s = this.state();
      const entry = { run: this.run, scn: this.scn, sku: s.top.name, score: s.top.score, pnl: this.fx.pnl, hedge: s.fxa.hedge };
      this.history = [entry, ...this.history].slice(0, 8);
      this.unlocked = true; // la corrida completa ya demostró la ejecución: se abre la tesis
      this.reset(this.scn);
    }

    activate(id) {
      const n = this.nodeEls[id];
      if (!n) return;
      if (id.startsWith("AG")) this.active.add(id);
      this.seen.add(id);
      n.halo.setAttribute("opacity", 0.22);
      n.body.setAttribute("stroke-opacity", 1);
      setTimeout(() => n.halo.setAttribute("opacity", 0.07), 900);
    }

    pulse(a, b) {
      const p = this.pos[a]; const q = this.pos[b];
      this.links += 1;
      const hit = this.edges.findIndex((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
      if (hit >= 0) {
        const line = this.edgeEls[hit];
        line.setAttribute("stroke-opacity", 1);
        setTimeout(() => line.setAttribute("stroke-opacity", line.dataset.op), 1200);
      }
      if (this.reduced) return;
      const dot = sv("circle", { r: 5, fill: "#fbbf24", cx: p.x, cy: p.y });
      this.layers.pulse.append(dot);
      const start = performance.now();
      const anim = (now) => {
        const k = Math.min(1, (now - start) / 900);
        dot.setAttribute("cx", p.x + (q.x - p.x) * k);
        dot.setAttribute("cy", p.y + (q.y - p.y) * k);
        if (k < 1) requestAnimationFrame(anim); else dot.remove();
      };
      requestAnimationFrame(anim);
    }

    setTip(id) {
      const a = AGENT_BY_ID[id];
      if (a) this.$("tip").replaceChildren(el("span", { class: "mono" }, id), document.createTextNode(a[2]));
    }

    addLog(id, text) {
      const row = el("div");
      const stamp = `${String(Math.floor(this.t0 / 60)).padStart(2, "0")}:${String(this.t0 % 60).padStart(2, "0")}`;
      const body = el("span");
      if (id) {
        const g = GROUPS[AGENT_BY_ID[id][1]];
        body.append(el("span", { class: "tag mono", style: `color:${g.color};border-color:${g.color}66` }, id));
      }
      body.append(document.createTextNode(text));
      row.append(el("time", { class: "mono" }, stamp), body);
      this.logEl.prepend(row);
      while (this.logEl.childElementCount > 80) this.logEl.lastChild.remove();
    }

    updateStats(s) {
      this.$("sAg").textContent = `${this.active.size}/33`;
      this.$("sCx").textContent = String(this.links);
      this.$("sSku").textContent = String(this.trends.filter((t) => t.score > HOT).length);
      this.$("sExp").textContent = mxn(s.total * s.fxa.hedge);
      this.root.querySelectorAll("[data-ph]").forEach((b) => {
        if (Number(b.dataset.ph) === this.phase && this.i > 0) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
      this.renderMatch(s);
      this.renderVc(s);
    }

    renderMatch(s) {
      const caso = this.perfil ? this.perfil.panel[1] : [["Comprador (persona moral)", `Comercializadora ${this.sitio}, S.A. de C.V. (demo)`],
        ["Proveedor en China", "Shenzhen Lianfa Trading Co., Ltd. (demo)"]];
      const rows = [...caso, ["Artículo en tendencia", s.top.name],
        ["Piezas", num(s.qty)], ["Precio unitario CNY", `¥${s.price.toFixed(2)}`],
        ["Tipo de cambio MXN/CNY", s.fxa.last.c.toFixed(4)], ["Total cliente (TC fijo)", mxn(s.total)]];
      this.$("match").replaceChildren(...rows.map(([k, v]) => { const d = el("div"); d.append(el("dt", {}, k), el("dd", {}, v)); return d; }));
    }

    showTab(k) {
      this.tab = k;
      this.root.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === k)));
      const panel = this.$("panel");
      if (k === "log") { panel.replaceChildren(this.logEl); return; }
      const kv = el("div", { class: "kv" });
      const put = (a, b) => kv.append(el("span", {}, a), el("span", {}, b));
      if (k === "exp") this.fillExpediente(put);
      else if (k === "agent") this.fillAgent(put);
      else this.fillLearning(put);
      panel.replaceChildren(kv);
    }

    fillExpediente(put) {
      const s = this.state();
      put("Expediente", `N4-${String(this.run).padStart(4, "0")}`); put("Fase", PHASES[this.phase]);
      put("Similitud match", s.sim.toFixed(2)); put("Confiabilidad", `${s.reliab}/100`); put("SKU", s.top.name);
      put("P(moda)", pct(s.top.score)); put("Spot MXN/CNY", s.fxa.last.c.toFixed(4)); put("Señal", s.fxa.signal);
      put("Cobertura", pct(s.fxa.hedge)); put("Resultado FX sim.", mxn(this.fx.pnl));
    }

    fillAgent(put) {
      const id = this.selected || "AG-33";
      const [, g, name, , evo] = AGENT_BY_ID[id];
      const links = this.edges.filter((e) => e.a === id || e.b === id).map((e) => (e.a === id ? e.b : e.a));
      put("Agente", id); put("Función", name); put("Grupo", GROUPS[g].label); put("Autoevolutivo", evo ? "Sí ∞" : "No");
      put("Vínculos", links.join(", ") || "—"); put("Activo en corrida", this.active.has(id) ? "Sí" : "No");
    }

    fillLearning(put) {
      if (!this.history.length) { put("Estado", "Aprendiendo… al terminar la primera corrida aparece aquí."); return; }
      this.history.forEach((h) => put(`#${h.run} ${h.scn}`, `${h.sku} · moda ${pct(h.score)} · FX ${mxn(h.pnl)} · cob. ${pct(h.hedge)}`));
    }

    renderTrends() {
      this.$("trends").replaceChildren(...this.trends.slice(0, 6).map((t) => {
        const row = el("div", { class: "trend" });
        const name = el("span", {}, t.name);
        if (t.score > HOT) name.append(el("span", { class: "hot" }, "DE MODA"));
        const bar = el("span", { class: "bar" });
        bar.append(el("i", { style: `width:${(t.score * 100).toFixed(0)}%` }));
        row.append(name, bar, el("span", { class: "mono" }, pct(t.score)));
        return row;
      }));
    }

    drawFx() {
      const cv = this.$("fx");
      const W = cv.clientWidth; const H = cv.clientHeight;
      if (!W || !this.fx) return;
      const dpr = window.devicePixelRatio || 1;
      cv.width = W * dpr; cv.height = H * dpr;
      const g = cv.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const cs = this.fx.candles.slice(-60); const a = analyzeFx(this.fx);
      const hi = Math.max(...cs.map((c) => c.h)); const lo = Math.min(...cs.map((c) => c.l));
      const pad = 18; const plotW = W - 56; const cw = plotW / cs.length;
      const y = (v) => pad + ((hi - v) / (hi - lo || 1)) * (H - 2 * pad);
      g.font = "11px ui-monospace,monospace";
      for (let k = 0; k <= 4; k += 1) {
        const v = lo + ((hi - lo) * k) / 4;
        g.strokeStyle = "#ffffff12"; g.beginPath(); g.moveTo(0, y(v)); g.lineTo(plotW, y(v)); g.stroke();
        g.fillStyle = "#9a97ab"; g.fillText(v.toFixed(3), plotW + 4, y(v) + 4);
      }
      cs.forEach((c, i) => {
        const x = i * cw + cw / 2;
        g.strokeStyle = c.c >= c.o ? "#34d399" : "#f87171"; g.fillStyle = g.strokeStyle;
        g.beginPath(); g.moveTo(x, y(c.h)); g.lineTo(x, y(c.l)); g.stroke();
        g.fillRect(x - cw * 0.32, y(Math.max(c.o, c.c)), cw * 0.64, Math.max(1, Math.abs(y(c.o) - y(c.c))));
      });
      const hline = (v, color, txt) => {
        g.setLineDash([5, 4]); g.strokeStyle = color; g.beginPath(); g.moveTo(0, y(v)); g.lineTo(plotW, y(v)); g.stroke();
        g.setLineDash([]); g.fillStyle = color; g.fillText(txt, 6, y(v) - 4);
      };
      hline(a.support, "#60a5fa", "soporte");
      hline(a.resistance, "#fb923c", "resistencia");
      hline(a.sma, "#a78bfa", "media 20");
      this.renderFxRow(a);
    }

    renderFxRow(a) {
      const sig = { alcista: ["▲ ALCISTA · compra CNY", "up"], bajista: ["▼ BAJISTA · vende CNY", "dn"], neutral: ["◆ NEUTRAL · mantiene", ""] }[a.signal];
      const pos = this.fx.pos > 0 ? "larga CNY" : this.fx.pos < 0 ? "corta CNY" : "plana";
      const item = (k, v, cls = "") => { const d = el("span"); d.append(document.createTextNode(`${k} `), el("b", { class: `mono ${cls}` }, v)); return d; };
      this.$("fxrow").replaceChildren(item("Spot", a.last.c.toFixed(4)), item("Señal", sig[0], sig[1]), item("P(volátil)", pct(this.fx.pVol)),
        item("Cobertura", pct(a.hedge)), item("Posición", pos), item("Resultado sim.", mxn(this.fx.pnl), this.fx.pnl >= 0 ? "up" : "dn"));
    }
  }

  customElements.define("orquestacion-n4", OrquestacionN4);
})();
