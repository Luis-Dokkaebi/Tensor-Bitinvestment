/*!
 * Dualidad N4 · Consola de enjambre de 33 agentes en dos hojas (operación y riesgo)
 * Réplica de la consola Pay Mex Dualidad (Hoja 1 / Hoja 2) como web component sin dependencias,
 * adaptada por sitio (atributo `sitio`) o por empresa (atributos `empresa`, `vertical`, `idea`, `fx`).
 *
 *   <script src="/n4/dualidad-n4.js" defer></script>
 *   <dualidad-n4 sitio="Pay Mex Gamma" modulo="Memorándum y evolución autoevolutiva"></dualidad-n4>
 *   <dualidad-n4 empresa="ADUANAFLOW" vertical="comercio exterior"
 *                idea="automatiza expedientes, clasificación documental y seguimiento aduanero" fx="1" numero="1"></dualidad-n4>
 *
 * Fuente canónica: Luis-Dokkaebi/Pay-Mex-deep-supplier · n4/dualidad-n4.js
 * Copiar este archivo tal cual a public/n4/ de cada sitio; no editar las copias.
 * Es un solo archivo a propósito (se copia sin build a muchos repositorios), por eso pasa de 800 líneas.
 * Compatible con CSP estricta (script-src 'self', sin estilos en línea): estilos por adoptedStyleSheets y CSSOM.
 *
 * Orquestación semántica, recursiva y autoevolutiva (nivel 4 supervisado):
 * - Cada hoja tiene exactamente 33 agentes: 1 raíz nivel 4 + 3 orquestadores + 29 trabajadores.
 * - Las salidas se etiquetan HECHO / HIPÓTESIS / SIMULACIÓN / RIESGO.
 * - Al cerrar 33/33 cada hoja propone 3 ajustes de umbral (PROPUESTO); solo una persona los aprueba.
 * - Las reglas legales y regulatorias están bloqueadas: ningún agente puede proponer cambiarlas.
 * - Balances y permisos nunca se comparten entre hojas; solo se sincronizan los comandos de control.
 * Todo es DEMO con datos sintéticos: ninguna llamada a SPEI, exchanges ni listas reales.
 */
(() => {
  "use strict";

  /* ============================== CONSTANTES ============================== */
  const TOTAL_AGENTS = 33;
  const BASE_TICK_MS = 900;
  const SPEEDS = Object.freeze([1, 2, 4]);
  const TAGS = Object.freeze(["HECHO", "HIPÓTESIS", "SIMULACIÓN", "RIESGO"]);
  const LOCKED_RULES = Object.freeze([
    "Umbral de aviso LFPIORPI",
    "Cruce obligatorio OFAC / PEP / 69-B",
    "Datos mínimos Travel Rule",
  ]);
  const ACCENT = Object.freeze({ a: "#2dd4bf", b: "#a78bfa" });
  const SHEET_NUMBER = Object.freeze({ a: "Hoja 1", b: "Hoja 2" });
  const OTHER = Object.freeze({ a: "b", b: "a" });

  /* ============================== UTILIDADES ============================== */
  function hashString(s) {
    let h = 2166136261;
    for (const ch of String(s)) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const between = (r, lo, hi) => lo + (hi - lo) * r();
  const intBetween = (r, lo, hi) => Math.round(between(r, lo, hi));
  const fmtInt = (n) => Math.round(n).toLocaleString("en-US");
  const fmtUsd = (n) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;
  const fmtMxn = (n) => `$${fmtInt(n)} MXN`;
  const fix = (n, d) => n.toFixed(d);
  const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  const slugify = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "hoja";
  const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const clip = (t, max) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

  /* ============================== PERFILES POR SITIO ==============================
   * a / b: raíz y título de cada hoja. procesos: 3 procesos propios del sitio (orquestador OPS).
   * fase03: nombre de la fase de operación. aduana: la operación cruza aduana. fx: hay exposición cambiaria.
   * op: [cliente, contraparte, objeto, monto USD, ruta, término]. doc: documento sectorial que revisa PLD. */
  const IMPORTADORA = "Comercializadora Norte Demo, S.A. de C.V.";
  const RUTA_FX = "MXN (SPEI) → stablecoin → proveedor";
  const RUTA_LOCAL = "MXN (SPEI) → cuenta concentradora → proveedor";

  const SITIOS = Object.freeze({
    "pay mex deep supplier": {
      codigo: "DS", a: ["Supplier", "Match de proveedores, costo puesto y rieles de pago"], b: ["Auditor", "Riesgo de proveedor, cumplimiento y gobernanza"],
      procesos: ["Match de proveedores", "Cotización RFQ", "Costo puesto"], fase03: "Match", aduana: true, fx: true, vertical: "importación B2B",
      op: ["Importadora Textil Demo, S.A. de C.V.", "Shenzhen Textile Demo Co. (China)", "Calcetas deportivas · 24,000 pares", 30000, RUTA_FX, "FOB Shenzhen"] },
    "pay mex tensor": {
      codigo: "TN", a: ["Tensor", "Investigación cuantitativa, señales y rieles digitales"], b: ["Validador", "Validación de modelos, riesgo y gobernanza"],
      procesos: ["Ingesta de series", "Señales tensoriales", "Backtest walk-forward"], fase03: "Señales", aduana: false, fx: true, vertical: "investigación cuantitativa",
      op: ["Family office demo, S.C.", "Mesa OTC demo", "Rebalanceo de cartera MXN/USD", 50000, "MXN (SPEI) → USDC → mesa OTC", "Liquidación T+0"], doc: "Contrato de mandato de inversión" },
    "pay mex bitinvestment": {
      codigo: "BI", a: ["Quant", "Fondo, Quant Lab y rieles digitales"], b: ["Comité", "Comité de inversión, riesgo y gobernanza"],
      procesos: ["Tesis de inversión", "Quant Lab", "Asignación del fondo"], fase03: "Inversión", aduana: false, fx: true, vertical: "inversión",
      op: ["Inversionista calificado demo", "Custodio demo", "Suscripción al fondo de activos digitales (concepto)", 25000, "MXN (SPEI) → USDC → custodio", "Ventana de suscripción mensual"], doc: "Memorándum de colocación" },
    "pay mex investment": {
      codigo: "IV", a: ["Memo", "Memorándum, data room y rieles digitales"], b: ["Diligencia", "Due diligence, riesgo y gobernanza"],
      procesos: ["Memorándum", "Whitepaper", "Data room"], fase03: "Memo", aduana: false, fx: false, vertical: "levantamiento de capital",
      op: ["Fondo semilla demo", "Pay Mex (emisor demo)", "Ronda pre-semilla hipotética", 150000, RUTA_LOCAL, "SAFE post-money (borrador)"], doc: "Term sheet en borrador" },
    "pay mex quantum hft": {
      codigo: "QH", a: ["Quantum", "Ejecución de alta frecuencia, liquidez y rieles"], b: ["Control", "Control de riesgo, límites y gobernanza"],
      procesos: ["Microestructura", "Ejecución algorítmica", "Market making"], fase03: "Ejecución", aduana: false, fx: true, vertical: "trading cuantitativo",
      op: ["Mesa propietaria demo", "Exchange demo", "Órdenes límite MXN/USDC", 40000, "MXN (SPEI) → USDC → exchange", "Liquidación T+0"], doc: "Contrato de contraparte" },
    "pay mex open bank": {
      codigo: "OB", a: ["OpenBank", "Open banking, pagos y rieles digitales"], b: ["Consent", "Consentimiento, cumplimiento y gobernanza"],
      procesos: ["Agregación de cuentas", "Iniciación de pagos", "Scoring transaccional"], fase03: "Open banking", aduana: false, fx: false, vertical: "open banking",
      op: ["Distribuidora Pyme Demo, S.A. de C.V.", "Banco emisor demo", "Agregación de 3 cuentas + pago a proveedor", 12000, RUTA_LOCAL, "SPEI mismo día"], doc: "Consentimiento de datos financieros" },
    "pay mex gamma": {
      codigo: "GM", a: ["Gamma", "Memorándum autoevolutivo, tesorería y rieles"], b: ["Gobierno", "Gobierno corporativo, riesgo y cumplimiento"],
      procesos: ["Memorándum de inversión", "Evolución de agentes", "Métricas de tracción"], fase03: "Memorándum", aduana: true, fx: true, vertical: "pagos transfronterizos",
      op: [IMPORTADORA, "Guangzhou Home Demo Co. (China)", "Electrodomésticos · 1,200 piezas", 36000, RUTA_FX, "FOB Guangzhou"] },
    "pay mex alfa": {
      codigo: "AL", a: ["Alfa", "Pilotos con startups, custodia cero y rieles"], b: ["Custodia", "Custodia cero, riesgo y gobernanza"],
      procesos: ["Pilotos con startups", "Custodia cero", "Conciliación de pagos"], fase03: "Pilotos", aduana: false, fx: true, vertical: "startups",
      op: ["Startup piloto demo, S.A.P.I. de C.V.", "Proveedor SaaS en EUA (demo)", "Licencias anuales de software", 18000, "MXN (SPEI) → USDC → proveedor", "Pago anticipado"], doc: "Contrato de piloto y licencias" },
    "pay mex omega": {
      codigo: "OM", a: ["Omega", "Modelo matemático, cobertura y rieles"], b: ["Riesgo", "Validación del modelo, riesgo y gobernanza"],
      procesos: ["Modelo estocástico", "Calibración", "Cobertura dinámica"], fase03: "Modelo", aduana: true, fx: true, vertical: "importación",
      op: [IMPORTADORA, "Yiwu Toys Demo Co. (China)", "Juguetes · 8,000 piezas", 28000, RUTA_FX, "FOB Ningbo"] },
    "pay mex safe": {
      codigo: "SF", a: ["Safe", "Seguro de tipo de cambio, mercancía y rieles"], b: ["Siniestros", "Suscripción, siniestros y gobernanza"],
      procesos: ["Cotización de póliza", "Cobertura FX", "Seguro de mercancía"], fase03: "Póliza", aduana: true, fx: true, vertical: "insurtech",
      op: [IMPORTADORA, "Shenzhen Electronics Demo Co. (China)", "Electrónica asegurada · 3,000 piezas", 45000, RUTA_FX, "CIF Manzanillo"], doc: "Póliza de transporte" },
    "pay mex app": {
      codigo: "AP", a: ["App", "App, agentes y rieles de pago"], b: ["Guardián", "Seguridad, cumplimiento y gobernanza"],
      procesos: ["Onboarding en app", "Orquestación de agentes", "Pagos a proveedores"], fase03: "App", aduana: true, fx: true, vertical: "pagos transfronterizos",
      op: [IMPORTADORA, "Shenzhen Textile Demo Co. (China)", "Calcetas de algodón · 24,000 pares", 30000, RUTA_FX, "FOB Shenzhen"] },
    "pay mex triple · dynamic": {
      codigo: "DY", a: ["Dynamic", "Agentes recursivos, autoevolución y rieles"], b: ["Evaluador", "Evaluación de agentes, riesgo y gobernanza"],
      procesos: ["Planeación recursiva", "Evaluación de agentes", "Memoria semántica"], fase03: "Agentes", aduana: true, fx: true, vertical: "pagos transfronterizos",
      op: [IMPORTADORA, "Dongguan Parts Demo Co. (China)", "Refacciones · 6,500 piezas", 32000, RUTA_FX, "FOB Shenzhen"] },
    "pay mex triple · fx shield": {
      codigo: "FS", a: ["Shield", "Cobertura FX, régimen de Markov y rieles"], b: ["Vigía", "Riesgo de contraparte, cumplimiento y gobernanza"],
      procesos: ["Exposición por vencimiento", "Régimen de Markov", "Coberturas forward"], fase03: "Cobertura", aduana: true, fx: true, vertical: "tesorería FX",
      op: [IMPORTADORA, "Ningbo Home Demo Co. (China)", "Artículos para el hogar · 9,000 piezas", 42000, RUTA_FX, "FOB Ningbo"] },
    "pay mex usuario": {
      codigo: "US", a: ["Usuario", "App de usuario, decisión de compra y rieles"], b: ["Confianza", "Protección del usuario, cumplimiento y gobernanza"],
      procesos: ["Perfil de compra", "Decisión de compra", "Pago a proveedor"], fase03: "Compra", aduana: true, fx: true, vertical: "compras de usuario",
      op: ["Usuario comprador demo (persona moral)", "Yiwu Accessories Demo Co. (China)", "Accesorios · 2,500 piezas", 9500, RUTA_FX, "FOB Ningbo"] },
    "pay mex vc": {
      codigo: "VC", a: ["Radar", "Radar de proveedores, costo puesto y decisión"], b: ["Tesis", "Tesis de inversión, riesgo y gobernanza"],
      procesos: ["Radar de oportunidades", "Costo puesto", "Decisión de inversión"], fase03: "Radar", aduana: true, fx: true, vertical: "venture capital",
      op: ["Startup importadora del portafolio (demo)", "Shenzhen Supply Demo Co. (China)", "Primer lote financiado · 5,000 piezas", 22000, RUTA_FX, "FOB Shenzhen"] },
    "pay mex triple · risk & treasury": {
      codigo: "RT", a: ["Treasury", "Tesorería, liquidez y rieles digitales"], b: ["Riesgo", "Riesgo de crédito, regulación y gobernanza"],
      procesos: ["Flujo de caja", "Liquidez", "Inversión de excedentes"], fase03: "Tesorería", aduana: false, fx: true, vertical: "tesorería corporativa",
      op: ["Grupo Industrial Demo, S.A. de C.V.", "Proveedor de materia prima en EUA (demo)", "Pago de materia prima a 30 días", 60000, "MXN (SPEI) → USDC → proveedor", "Neto 30"], doc: "Contrato de suministro" },
  });

  /* La idea de cada empresa empieza con un verbo ("automatiza ..."): se quita para quedarse con los procesos. */
  const NOUN_START = new Set(["trazabilidad"]);
  const TAIL = /\s+(?:para|con|en|bajo|sin|entre|basados|a partir|desde|hacia)\b.*$/i;
  const DEFAULT_PROCESOS = Object.freeze(["Seguimiento y evidencias", "Alertas y excepciones", "Reportes para aprobación humana"]);
  const ADUANA_RE = /aduan|import|export|embarque|china|asia/i;
  const FX_RE = /cambi|divisa|\bfx\b|tesorer|cross-border|cobertura/i;

  /** Convierte la idea de una empresa en 3 procesos ("automatiza A, B y C para X" → [A, B, C]). */
  function procesosDeIdea(idea) {
    const words = String(idea || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [...DEFAULT_PROCESOS];
    let t = (NOUN_START.has(words[0].toLowerCase()) ? words : words.slice(1)).join(" ");
    t = t.replace(/^a\s+\S+\s+a\s+\S+r\s+/i, "").replace(TAIL, "");
    const parts = t.split(/,\s*|\s+y\s+|\s+e\s+/).map((p) => p.trim()).filter((p) => p.length > 2).map((p) => cap(clip(p, 44)));
    const unique = [...new Set(parts)].slice(0, 3);
    for (const d of DEFAULT_PROCESOS) if (unique.length < 3 && !unique.includes(d)) unique.push(d);
    return unique;
  }

  /** Perfil a partir de una empresa del portafolio (las 100 startups). */
  function perfilDeEmpresa({ empresa, vertical, idea, fx, numero }) {
    const nombre = String(empresa || "Empresa").trim().slice(0, 40) || "Empresa";
    const vert = String(vertical || "operación").trim().slice(0, 60) || "operación";
    const ideaTxt = String(idea || "").trim().slice(0, 240);
    const aduana = ADUANA_RE.test(`${vert} ${ideaTxt}`);
    const conFx = Boolean(fx) || aduana || FX_RE.test(`${vert} ${ideaTxt}`);
    const r = mulberry32(hashString(`empresa:${nombre}`));
    const procesos = procesosDeIdea(ideaTxt);
    const n = Number.parseInt(numero, 10);
    const codigo = nombre.normalize("NFD").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 4) || "EMP";
    const monto = Math.round(between(r, 8000, 60000) / 500) * 500;
    return {
      key: `empresa-${slugify(nombre)}`, marca: `${nombre.toUpperCase()} × PAY MEX`, codigo,
      a: [nombre, `Procesos de ${vert}, tesorería y rieles digitales`], b: ["Pay Mex", "Riesgo, cumplimiento y gobernanza"],
      procesos, fase03: clip(procesos[0], 18), aduana, fx: conFx, vertical: vert,
      opId: `OP-${codigo}-${String(Number.isFinite(n) ? 400 + n * 7 : intBetween(r, 400, 999)).padStart(4, "0")}`,
      op: [`Pyme de ${vert} (cliente demo)`, aduana ? "Proveedor en China (demo)" : conFx ? "Proveedor internacional (demo)" : `Proveedor local de ${vert} (demo)`,
        `${procesos[0]} · lote mensual de ${fmtInt(intBetween(r, 120, 4800))} registros`, monto, conFx ? RUTA_FX : RUTA_LOCAL,
        aduana ? "FOB Shenzhen" : "Pago a 30 días"],
      doc: aduana ? null : `Contrato y evidencia de servicio de ${vert}`,
    };
  }

  /** Resuelve el perfil de la consola a partir de los atributos del elemento. */
  function resolvePerfil(attrs) {
    if (attrs.empresa) return perfilDeEmpresa(attrs);
    const sitio = String(attrs.sitio || "Pay Mex").replace(/&amp;/g, "&").trim().slice(0, 80) || "Pay Mex";
    const key = sitio.toLowerCase();
    const p = SITIOS[key];
    if (p) {
      const r = mulberry32(hashString(key));
      return { ...p, key: slugify(key), marca: sitio.toUpperCase(), opId: `OP-${p.codigo}-${String(intBetween(r, 400, 999)).padStart(4, "0")}`, doc: p.doc || null };
    }
    const base = perfilDeEmpresa({ empresa: sitio.replace(/^pay mex\s*/i, "") || sitio, vertical: attrs.modulo || "pagos", idea: "", fx: true });
    return { ...base, key: slugify(key), marca: sitio.toUpperCase() };
  }

  /* ============================== AGENTES (33 por hoja) ============================== */
  function phasesOf(perfil) {
    return Object.freeze([
      { id: "01", name: "Onboarding", owner: "b" },
      { id: "02", name: "KYB", owner: "b" },
      { id: "03", name: perfil.fase03, owner: "a" },
      { id: "04", name: "Tesorería FX", owner: "a" },
      { id: "05", name: "Fiscal SAT", owner: "b" },
      { id: "06", name: perfil.aduana ? "Aduana" : "Regulación", owner: "b" },
      { id: "07", name: "Aprobación", owner: "humano" },
      { id: "08", name: "Cierre", owner: "a" },
    ].map(Object.freeze));
  }

  /** Raíz, 3 orquestadores y trabajadores intercalados (round-robin), igual que la consola original. */
  function buildSheet(rootName, rootOutput, rootPhase, orqs) {
    const root = { id: rootName.toUpperCase(), name: `${rootName} · Nivel 4`, kind: "root", orq: null, phase: rootPhase,
      tag: "SIMULACIÓN", output: rootOutput, permission: "Orquestación; sin ejecución real" };
    const orqAgents = orqs.map((o) => ({ id: o.id, name: o.name, kind: "orq", orq: null, phase: o.phase, tag: "SIMULACIÓN", output: o.output, permission: "Despacho de sub-enjambre" }));
    const byOrq = orqs.map((o) => o.workers.map(([name, phase, tag, output, permission], i) => ({
      id: `${o.id.split("-").pop()}-${String(i + 1).padStart(2, "0")}`, name, kind: "worker", orq: o.id, phase, tag, output, permission })));
    const longest = Math.max(...byOrq.map((w) => w.length));
    const interleaved = Array.from({ length: longest }, (_, i) => byOrq.map((w) => w[i]).filter(Boolean)).flat();
    return Object.freeze([root, ...orqAgents, ...interleaved].map(Object.freeze));
  }

  function opsWorkers(p, r, rootA) {
    const rows = [];
    p.procesos.forEach((proc, i) => {
      const low = proc.toLowerCase();
      rows.push([`Ingesta · ${proc}`, "03", "HECHO", `${fmtInt(intBetween(r, 40, 2400))} registros de ${low} recibidos en la corrida demo`, "Lectura"]);
      rows.push(i === 1
        ? [`Validación · ${proc}`, "03", "RIESGO", `${intBetween(r, 1, 9)} excepciones en ${low}: requieren revisión humana`, "Cálculo"]
        : [`Validación · ${proc}`, "03", "SIMULACIÓN", `${fix(between(r, 91, 99.4), 1)}% de ${low} validado contra reglas de ${p.vertical}`, "Cálculo"]);
      rows.push(i === 2
        ? [`Agente · ${proc}`, "03", "HIPÓTESIS", `Automatizar ${low} ahorraría ${fix(between(r, 6, 22), 1)} h por semana (supuesto)`, "Escritura en borrador"]
        : [`Agente · ${proc}`, "03", "SIMULACIÓN", `Borrador de ${low} listo para revisión (simulado)`, "Escritura en borrador"]);
    });
    rows.push([`Priorizador de excepciones ${rootA}`, "07", "HECHO", "Excepciones de los 3 procesos quedan en PROPUESTO para revisión humana", "Escritura en borrador"]);
    return rows;
  }

  function fxWorkers(p, r, k) {
    const monto = p.op[3];
    return [
      ["Cotización spot MXN/USD", "04", "SIMULACIÓN", `Spot ${fix(k.spot, 2)} MXN/USD (serie sintética)`, "Lectura"],
      ["Spread SPEI → USD bancario", "04", "SIMULACIÓN", `Spread bancario ${fix(k.spread, 1)}% (supuesto)`, "Cálculo"],
      ["Ruta stablecoin (USDC)", "04", "SIMULACIÓN", `Costo de ruta ${fix(k.ruta, 2)}% incluyendo red (simulado)`, "Cálculo"],
      ["Ruta BTC comparativa", "04", "HIPÓTESIS", `BTC solo como referencia: volatilidad intradía ${fix(between(r, 1.8, 3.4), 1)}% la descarta`, "Cálculo"],
      [p.aduana ? "Exposición CNY" : "Exposición cambiaria", "04", "RIESGO",
        p.aduana ? `Factura de ${p.op[1]} indexada a CNY: riesgo cruzado USD/CNY`
          : p.fx ? `Pagos en USD contra ingresos en MXN: exposición de ${fmtUsd(monto)}` : "Exposición cambiaria baja: módulo FX Pay Mex opcional", "Lectura"],
      ["Cobertura forward MXN/USD", "04", "HIPÓTESIS", `Forward a 30 días cubriría ${intBetween(r, 70, 90)}% de la exposición`, "Cálculo"],
      ["Límite por operación", "04", "HECHO", `Límite base ±${fmtUsd(monto)} aplicado`, "Lectura"],
      ["Fraccionamiento de orden", "04", "SIMULACIÓN", `3 tramos de ${fmtUsd(monto / 3)}`, "Cálculo"],
      ["Prueba de estrés", "04", "RIESGO", `Choque de -5% MXN eleva costo a ${fmtMxn(k.costo * 1.05)}`, "Cálculo"],
      ["Orden en PROPUESTO", "07", "HECHO", "Orden queda en PROPUESTO: requiere aprobación humana", "Escritura en borrador"],
    ];
  }

  function dataWorkers(p, r, k, rootA) {
    const p2 = p.procesos[1].toLowerCase();
    return [
      ["Calidad de serie de precios", "03", "HECHO", `${fmtInt(intBetween(r, 900, 2000))} puntos; 0 duplicados en la serie demo`, "Lectura"],
      [`Huecos en ${clip(p2, 30)}`, "04", "RIESGO", `2 huecos en la serie de ${p2} (semanas ${intBetween(r, 6, 20)} y siguiente)`, "Lectura"],
      ["Sesgo de fuente", "03", "HIPÓTESIS", "Fuente única de precio: posible sesgo de selección", "Cálculo"],
      [p.aduana ? "Fletes Asia → México" : "Costo puesto en destino", "04", "SIMULACIÓN",
        p.aduana ? `Flete contenedor 40' ${fmtUsd(intBetween(r, 2600, 3800))} (supuesto)` : `Costo puesto: ${fmtMxn(k.costo)} (simulado)`, "Lectura"],
      ["Tiempos de liquidación", "04", "SIMULACIÓN", `SPEI 2 min · red ${intBetween(r, 2, 6)} min · contraparte T+0 (simulado)`, "Lectura"],
      ["Linaje de datos", "08", "HECHO", "Linaje registrado para 9 de 9 insumos", "Escritura en borrador"],
      ["Detector de anomalías", "08", "HIPÓTESIS", "Sin anomalías > 3σ en la ventana", "Cálculo"],
      ["Cierre y conciliación", "08", "SIMULACIÓN", "Diferencia de conciliación: $0.00 USD", "Cálculo"],
      ["Reporte de cierre", "08", "SIMULACIÓN", `Reporte de cierre ${rootA} firmado (simulado)`, "Escritura en borrador"],
    ];
  }

  function kybWorkers(r) {
    const csf = intBetween(r, 86, 96);
    return [
      ["Acta constitutiva", "01", "HECHO", "Acta presente en expediente demo", "Lectura"],
      ["Poderes del representante", "01", "HECHO", "Poder general para actos de dominio presente", "Lectura"],
      ["RFC", "02", "HECHO", "RFC con formato válido (sintético)", "Lectura"],
      ["INE biométrica", "02", "SIMULACIÓN", `Coincidencia biométrica ${fix(between(r, 0.93, 0.99), 2)} (simulado)`, "Lectura"],
      ["CURP", "02", "HECHO", "CURP consistente con INE", "Lectura"],
      ["Constancia de situación fiscal", "02", "RIESGO", `CSF con ${csf} días: sale de la ventana de 100 días en ${100 - csf} días`, "Lectura"],
      ["Estado de cuenta", "02", "HECHO", `Estado de cuenta con ${intBetween(r, 12, 60)} días de antigüedad`, "Lectura"],
      ["Vigencias (100 días)", "02", "SIMULACIÓN", "7 de 8 documentos dentro de 100 días", "Cálculo"],
      ["Comprobante de domicilio", "02", "RIESGO", "Falta comprobante de domicilio vigente", "Lectura"],
      ["Expediente persona moral", "02", "SIMULACIÓN", "Expediente L1: 7 de 8 · pendiente domicilio", "Escritura en borrador"],
    ];
  }

  function pldWorkers(p, r) {
    const diff = intBetween(r, 2, 5);
    const doc = p.doc || "Documento sectorial";
    return [
      ["Lista OFAC", "02", "SIMULACIÓN", "Sin coincidencias en lista sintética OFAC", "Lectura"],
      ["Personas PEP", "02", "SIMULACIÓN", "Sin coincidencias PEP (simulado)", "Lectura"],
      ["Lista 69-B SAT", "05", "SIMULACIÓN", "RFC de la contraparte no aparece en 69-B demo", "Lectura"],
      ["Travel Rule", "07", "HIPÓTESIS", p.fx ? "Datos de originador/beneficiario completos para la ruta stablecoin" : "Ruta SPEI nacional: Travel Rule aplica solo si se activa la ruta stablecoin", "Lectura"],
      ["LFPIORPI · umbral de aviso", "05", "HECHO", "Regla legal: umbral fijo, no editable por el agente", "Lectura"],
      ["Materialidad de la operación", "05", "RIESGO", `${clip(p.op[2], 48)}: sin contrato marco firmado`, "Lectura"],
      ["Beneficiario controlador", "02", "HECHO", `Beneficiario controlador declarado (${intBetween(r, 26, 75)}%)`, "Lectura"],
      ["Consistencia CFDI", "05", "SIMULACIÓN", p.aduana ? "CFDI de importación consistente con factura comercial" : "CFDI consistente con el contrato y la orden", "Lectura"],
      p.aduana
        ? ["Pedimento aduanal", "06", "SIMULACIÓN", `Pedimento A1 con fracción ${intBetween(r, 3900, 9600)}.${intBetween(r, 10, 99)} (simulado)`, "Lectura"]
        : [clip(doc, 40), "06", "SIMULACIÓN", `${doc} revisado (simulado)`, "Lectura"],
      ["Alerta documental", "06", "RIESGO", `1 alerta: diferencia de ${diff}% entre factura y ${p.aduana ? "pedimento" : "contrato"}`, "Escritura en borrador"],
    ];
  }

  function credWorkers(p, r, rootB) {
    const pd = between(r, 2.1, 6.4);
    return [
      ["Datos curados Kiilonova", "05", "SIMULACIÓN", "12 meses de facturación curada (sintético)", "Lectura"],
      ["Probabilidad de incumplimiento", "06", "HIPÓTESIS", `PD 12 meses: ${fix(pd, 1)}% (modelo demo)`, "Cálculo"],
      ["Concentración por cliente", "06", "RIESGO", `Cliente principal = ${intBetween(r, 18, 24)}% de ventas`, "Cálculo"],
      ["Concentración por contraparte", "06", "HIPÓTESIS", `${clip(p.op[1], 40)} = ${intBetween(r, 25, 48)}% de compras`, "Cálculo"],
      ["Reservas esperadas", "06", "SIMULACIÓN", `Pérdida esperada ${fmtUsd(Math.round((pd / 100) * 0.45 * p.op[3]))} (PD × LGD × EAD)`, "Cálculo"],
      ["Valuación", "06", "HIPÓTESIS", p.aduana ? "Inventario valuado a costo puesto, sin deterioro" : "Activos valuados a costo, sin deterioro", "Cálculo"],
      ["Calificación de riesgo", "06", "SIMULACIÓN", `Calificación interna: ${pd < 3.5 ? "BB" : pd < 5 ? "B+" : "B"} (riesgo medio)`, "Cálculo"],
      ["Gobernanza de datos", "06", "HECHO", "Linaje y responsables registrados por campo", "Lectura"],
      [`Dictamen ${rootB}`, "07", "SIMULACIÓN", "Dictamen: aprobable con 1 pendiente documental", "Escritura en borrador"],
    ];
  }

  const codeOf = (name, fallback) => slugify(name).toUpperCase().replace(/-/g, "").slice(0, 10) || fallback;

  /** Arma las dos hojas (33 agentes cada una), sus reglas y propuestas a partir del perfil. */
  function buildSheets(perfil) {
    const r = mulberry32(hashString(`agentes:${perfil.key}`));
    const [rootA, titleA] = perfil.a;
    const [rootB, titleB] = perfil.b;
    const spot = between(r, 17.1, 17.9);
    const k = { spot, spread: between(r, 1.5, 2.3), ruta: between(r, 0.45, 0.75), costo: perfil.op[3] * spot * between(r, 1.0, 1.08) };
    const codeA = codeOf(rootA, "A");
    const codeB = codeOf(rootB, "B");
    const exc = intBetween(r, 4, 6);
    const procs = perfil.procesos.map((x) => x.toLowerCase());
    const agentsA = buildSheet(rootA, `Recibe la operación ${perfil.opId} y despliega OPS, FX y DATA en paralelo`, "03", [
      { id: `${codeA}-ORQ-OPS`, name: `Orquestador ${perfil.fase03}`, phase: "03", output: `Coordina ${procs.join(", ")}`, workers: opsWorkers(perfil, r, rootA) },
      { id: `${codeA}-ORQ-FX`, name: "Orquestador FX Pay Mex", phase: "04", output: "Compara rutas SPEI / USD / stablecoin antes de liberar la orden", workers: fxWorkers(perfil, r, k) },
      { id: `${codeA}-ORQ-DATA`, name: "Orquestador Datos", phase: "08", output: "Evalúa calidad, sesgos y huecos en series de mercado", workers: dataWorkers(perfil, r, k, rootA) },
    ]);
    const agentsB = buildSheet(rootB, `Recibe la operación ${perfil.opId} y despliega KYB, PLD y CRED en paralelo`, "01", [
      { id: `${codeB}-ORQ-KYB`, name: "Orquestador KYB", phase: "02", output: "Arma el expediente de persona moral y verifica vigencias", workers: kybWorkers(r) },
      { id: `${codeB}-ORQ-PLD`, name: "Orquestador PLD", phase: "05", output: "Cruza listas restrictivas y valida materialidad", workers: pldWorkers(perfil, r) },
      { id: `${codeB}-ORQ-CRED`, name: "Orquestador Crédito", phase: "06", output: "Transforma datos curados de Kiilonova en calificación de riesgo", workers: credWorkers(perfil, r, rootB) },
    ]);
    return Object.freeze({
      a: Object.freeze({
        id: "a", root: rootA, title: titleA, accent: ACCENT.a, agents: agentsA, slug: slugify(rootA),
        domain: `${perfil.procesos.join(" · ")} · ${perfil.fx ? "MXN (SPEI) → stablecoin → contraparte · cobertura MXN/USD/CNY" : "MXN (SPEI) · FX opcional"} · auditoría de datos`,
        rule: `Recalcula umbrales de ${procs[0]}, bandas FX y rutas tras cada operación, pero todo ajuste queda en PROPUESTO hasta aprobación humana explícita.`,
        scope: Object.freeze([["Balance", `Aislado: tesorería ${rootA} (simulado)`], ["Permisos", "Cálculo y borrador; sin liberar fondos"], ["Fases", `03 ${perfil.fase03} · 04 Tesorería FX · 08 Cierre`]]),
        proposals: (run) => [
          { id: `A${run}-1`, run, parameter: `Umbral de excepciones · ${perfil.procesos[1]}`, current: `${exc}%`, proposed: `${exc - 1}%`, reason: `Las excepciones de ${procs[1]} se resolvieron antes del cierre en la corrida simulada`, status: "PROPUESTO" },
          { id: `A${run}-2`, run, parameter: "Banda de tolerancia FX", current: "±0.80%", proposed: "±0.65%", reason: `Ruta stablecoin ${fix(k.ruta, 2)}% quedó holgada dentro de la banda vigente`, status: "PROPUESTO" },
          { id: `A${run}-3`, run, parameter: "Tramos por orden", current: "1 tramo", proposed: `3 tramos de ${fmtUsd(perfil.op[3] / 3)}`, reason: "Menor impacto en libro con la profundidad simulada", status: "PROPUESTO" },
        ],
      }),
      b: Object.freeze({
        id: "b", root: rootB, title: titleB, accent: ACCENT.b, agents: agentsB, slug: slugify(rootB),
        domain: `Crédito, PD, valuación · KYB · LFPIORPI, OFAC, PEP, 69-B, Travel Rule · ${perfil.aduana ? "aduana" : clip(perfil.vertical, 30)} · gobierno de datos`,
        rule: "Propone umbrales de alerta documental o de concentración ante falsos positivos; nunca altera por sí solo una regla legal o regulatoria.",
        scope: Object.freeze([["Balance", `Ninguno: ${rootB} no toca fondos`], ["Permisos", "Lectura de expediente; borrador de dictamen"], ["Fases", `01/02 Onboarding KYB · 05 Fiscal SAT · 06 ${perfil.aduana ? "Aduana" : "Regulación"}`]]),
        proposals: (run) => [
          { id: `B${run}-1`, run, parameter: `Alerta documental factura vs ${perfil.aduana ? "pedimento" : "contrato"}`, current: "Diferencia > 2%", proposed: "Diferencia > 3.5%", reason: "Falsos positivos por redondeo de tipo de cambio en la corrida simulada", status: "PROPUESTO" },
          { id: `B${run}-2`, run, parameter: "Umbral de concentración por cliente", current: "25%", proposed: "22%", reason: "Cliente principal cerca del límite: alerta temprana", status: "PROPUESTO" },
          { id: `B${run}-3`, run, parameter: "Aviso de vigencia documental", current: "A los 100 días", proposed: "A los 90 días", reason: "La CSF quedó cerca de vencer durante la operación", status: "PROPUESTO" },
        ],
      }),
      phases: phasesOf(perfil),
      expediente: Object.freeze([
        ["Operación", perfil.opId],
        [perfil.aduana ? "Importador" : "Cliente", perfil.op[0]],
        [perfil.aduana ? "Proveedor" : "Contraparte", perfil.op[1]],
        [perfil.aduana ? "Mercancía" : "Objeto", perfil.op[2]],
        ["Monto", fmtUsd(perfil.op[3])],
        ["Ruta", perfil.op[4]],
        [perfil.aduana ? "Incoterm" : "Término", perfil.op[5]],
      ]),
    });
  }

  /* ============================== MOTOR (reductor puro) ============================== */
  function initialState(sheet) {
    return Object.freeze({ sheet, step: 0, running: false, speed: 1, run: 1, log: Object.freeze([]), proposals: Object.freeze([]), selected: null });
  }

  function statusOf(state, index) {
    if (index < state.step - 1 || (state.step === TOTAL_AGENTS && index < TOTAL_AGENTS)) return "done";
    if (index === state.step - 1) return "active";
    return "idle";
  }

  const tickMs = (speed) => Math.round(BASE_TICK_MS / speed);

  function advance(sheets, state) {
    if (state.step >= TOTAL_AGENTS) return { ...state, running: false };
    const sheet = sheets[state.sheet];
    const agent = sheet.agents[state.step];
    const entry = Object.freeze({ seq: state.log.length + 1, run: state.run, agentId: agent.id, tag: agent.tag, text: agent.output });
    const step = state.step + 1;
    const finished = step === TOTAL_AGENTS;
    return {
      ...state, step, running: finished ? false : state.running, log: [...state.log, entry],
      proposals: finished ? [...state.proposals, ...sheet.proposals(state.run)] : state.proposals,
    };
  }

  /** Reductor inmutable: devuelve un estado nuevo, nunca modifica el anterior. */
  function reduce(sheets, state, action) {
    switch (action.type) {
      case "start":
        if (state.step >= TOTAL_AGENTS) return { ...state, step: 0, run: state.run + 1, running: true, selected: null };
        return { ...state, running: true };
      case "pause":
        return { ...state, running: false };
      case "step":
        return state.step >= TOTAL_AGENTS ? state : advance(sheets, { ...state, running: false });
      case "tick":
        return state.running ? advance(sheets, state) : state;
      case "reset":
        return { ...initialState(state.sheet), speed: state.speed, run: state.run + 1, proposals: state.proposals };
      case "speed":
        return SPEEDS.includes(action.speed) ? { ...state, speed: action.speed } : state;
      case "select":
        return sheets[state.sheet].agents.some((a) => a.id === action.agentId) ? { ...state, selected: action.agentId } : state;
      case "decide":
        return { ...state, proposals: state.proposals.map((p) => (p.id === action.proposalId && p.status === "PROPUESTO" ? { ...p, status: action.approve ? "APROBADO" : "RECHAZADO" } : p)) };
      default:
        return state;
    }
  }

  /** Valida un comando recibido por BroadcastChannel (dato externo, no confiable). */
  function parseControl(raw) {
    if (typeof raw !== "object" || raw === null) return null;
    const t = raw.type;
    if (t === "start" || t === "pause" || t === "step" || t === "reset") return { type: t };
    if (t === "speed") return raw.speed === 1 || raw.speed === 2 || raw.speed === 4 ? { type: "speed", speed: raw.speed } : null;
    return null;
  }

  const CORE = Object.freeze({ TOTAL_AGENTS, TAGS, LOCKED_RULES, SITIOS, procesosDeIdea, perfilDeEmpresa, resolvePerfil, buildSheets, initialState, reduce, statusOf, parseControl, tickMs });
  if (typeof globalThis !== "undefined") globalThis.DualidadN4Core = CORE;
  if (typeof HTMLElement === "undefined" || typeof customElements === "undefined" || customElements.get("dualidad-n4")) return;

  /* ============================== VISTA ============================== */
  const SIMBOLO = `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 962 1296"><path fill-rule="evenodd" fill="currentColor" d="M 302 3.1 C 264.2 11.2,235.3 38.5,225.3 75.6 C 222.6 85.5,222.6 85.6,222.2 127.7 L 221.9 169.9 157.7 170.2 L 93.5 170.6 83.5 173.3 C 44.7 183.8,15 213.5,4.2 252.7 L 1.5 262.5 1.5 648 C 1.5 1065.2,1.1 1038,6.8 1055 C 17.3 1086.8,43 1112.9,74.5 1123.7 C 91.2 1129.4,89.5 1129.3,158.2 1129.7 L 222 1130.1 222 1156.9 C 222 1171.7,222.5 1188.3,223 1193.9 C 228.9 1251.4,277.2 1294.7,335 1294.4 C 389.1 1294.1,433.6 1257,444.5 1203 C 445.8 1196.6,446.1 1174.8,446.7 1052.8 L 447.3 910 349.4 909.8 L 251.5 909.5 246.6 907 C 239.6 903.4,230.3 892.9,225.2 882.8 L 221 874.4 221 657.4 C 221 416.1,220.4 435.9,227.9 420.5 C 233 410.1,241.4 401.5,251.3 396.6 C 265.7 389.5,248.3 390,486.5 390 L 701.5 390 707.3 392.4 C 721.6 398.3,733.2 408,737.9 417.9 L 740.5 423.5 740.8 517.8 L 741 612 851 612 L 961 612 961 444.8 C 961 263,961.1 268,955.4 250 C 944.5 215.3,916.9 187,882.7 175.5 C 867.5 170.4,860.7 170,794.3 170 L 733.1 170 732.8 127.8 C 732.4 85.9,732.4 85.4,729.8 75.9 C 720.2 40.4,694.3 14.4,658.7 4.3 C 645.1 0.5,606 -0.3,590 3 C 551.5 10.8,522.4 38,512.2 75.9 C 509.7 85.4,509.6 86,509.2 127.8 L 508.8 170 477.5 170 L 446.1 170 445.8 127.8 C 445.4 85.6,445.4 85.5,442.7 75.6 C 433.2 40.4,407.3 14.4,371.7 4.3 C 358.6 0.6,317 -0.1,302 3.1 M 536.3 686.8 C 526.3 690.3,519.2 698.3,517 708.4 C 516.2 712,516 757.5,516.2 865 L 516.5 1016.5 519.3 1022.2 C 522.5 1028.6,527.3 1033.3,533.9 1036.4 L 538.5 1038.5 693 1038.5 L 847.5 1038.5 853.2 1035.7 C 859.6 1032.5,864.3 1027.7,867.4 1021.1 L 869.5 1016.5 869.5 862 L 869.5 707.5 867.4 702.9 C 864.3 696.3,859.6 691.5,853.2 688.3 L 847.5 685.5 694.5 685.3 C 549.7 685.1,541.2 685.1,536.3 686.8"/></svg>`;

  const STYLE_TEXT = `
:host{display:block;color:#eceaf4;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--ink:#07080d;--panel:#0e1018;--line:#232736;--mut:#8f8ca3;--hecho:#34d399;--hipotesis:#60a5fa;--simulacion:#fbbf24;--riesgo:#f87171;--acc:#2dd4bf;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
*{box-sizing:border-box}
button{font:inherit;color:inherit;cursor:pointer}
button:disabled{cursor:not-allowed;opacity:.4}
:focus-visible{outline:2px solid #fff;outline-offset:2px}
.wrap{display:flex;flex-direction:column;gap:12px;padding:12px;background:radial-gradient(70% 50% at 50% 0%,#151a2c 0%,#07080d 60%)}
.mono{font-family:var(--mono)}
.mut{color:var(--mut)}
.acc{color:var(--acc)}
.minw0{min-width:0}
header.top{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;border:1px solid var(--line);background:rgba(14,16,24,.9);border-radius:12px;padding:12px 16px}
.brand{display:flex;align-items:center;gap:8px;color:#fff}
.brand svg{height:30px;width:auto;display:block}
.brand b{font-size:13px;letter-spacing:.14em}
.kicker{margin:0;font-family:var(--mono);font-size:10px;letter-spacing:.2em;color:var(--mut);overflow-wrap:anywhere}
h1{margin:2px 0 0;font-size:18px;line-height:1.2;font-weight:700}
.badge{border:1px solid rgba(251,191,36,.6);color:var(--simulacion);border-radius:999px;padding:3px 10px;font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:.14em;white-space:nowrap}
nav.ctl{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.btn{border:1px solid var(--line);background:rgba(7,8,13,.7);border-radius:6px;padding:6px 12px;font-size:12.5px;transition:border-color .15s,color .15s}
.btn:hover:not(:disabled){border-color:#4a4f68;color:#fff}
.btn.pri{border-color:var(--acc);color:var(--acc)}
.speeds{display:flex;overflow:hidden;border:1px solid var(--line);border-radius:6px}
.speeds button{border:0;background:none;padding:6px 10px;font-family:var(--mono);font-size:12px;color:var(--mut)}
.speeds button[aria-pressed="true"]{background:#fff;color:var(--ink)}
.count{min-width:72px;border:1px solid var(--line);border-radius:6px;padding:6px 10px;text-align:center;font-family:var(--mono);font-size:13px;font-weight:700}
.sync{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;border:1px solid var(--line);background:rgba(14,16,24,.6);border-radius:8px;padding:8px 16px;font-size:12px}
.dot{width:8px;height:8px;border-radius:50%;background:var(--hecho);flex-shrink:0}
.sync .ver{margin-left:auto;padding:4px 10px}
.grid{display:grid;gap:12px;min-height:0}
@media (min-width:1024px){.grid{grid-template-columns:290px minmax(0,1fr) 360px;height:clamp(560px,calc(100vh - 230px),700px)}}
.panel{border:1px solid var(--line);background:var(--panel);border-radius:12px}
aside.exp{display:flex;flex-direction:column;gap:16px;overflow-y:auto;padding:16px;font-size:12.5px}
.h2{margin:0 0 8px;font-family:var(--mono);font-size:10px;letter-spacing:.2em;color:var(--mut);font-weight:400}
dl{margin:0;display:grid;gap:6px}
dl div{display:grid;grid-template-columns:84px 1fr;gap:8px}
dl.sc div{grid-template-columns:68px 1fr}
dd{margin:0;color:#e6e3f2;overflow-wrap:anywhere}
.half{border:1px solid var(--line);border-color:color-mix(in srgb,var(--acc) 34%,transparent);border-radius:8px;padding:12px}
.half .h2{color:var(--acc)}
.counts{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px}
.counts li{border:1px solid var(--line);background:rgba(7,8,13,.6);border-radius:8px;padding:8px}
.counts b{display:block;margin-top:4px;font-size:20px}
.disc{margin:auto 0 0;font-size:11px;line-height:1.55;color:var(--mut)}
.chip{display:inline-block;flex-shrink:0;border:1px solid;border-radius:4px;padding:0 6px;font-family:var(--mono);font-size:9.5px;font-weight:700;letter-spacing:.06em}
.t-HECHO{border-color:rgba(52,211,153,.6);color:var(--hecho)}
.t-HIPÓTESIS{border-color:rgba(96,165,250,.6);color:var(--hipotesis)}
.t-SIMULACIÓN{border-color:rgba(251,191,36,.6);color:var(--simulacion)}
.t-RIESGO{border-color:rgba(248,113,113,.6);color:var(--riesgo)}
section.graph{display:flex;flex-direction:column;min-height:420px;border:1px solid var(--line);background:#05060a;border-radius:12px;overflow:hidden}
.now{margin:0;border-bottom:1px solid var(--line);padding:8px 16px;font-size:12.5px;color:#d9d6e8;min-height:36px}
.now b{color:var(--acc)}
.svgbox{display:flex;flex:1;min-height:0;align-items:center;justify-content:center;padding:8px}
svg.ring{display:block;width:100%;height:100%;max-height:640px}
.domain{margin:0;padding:0 16px 8px;font-family:var(--mono);font-size:10px;letter-spacing:.14em;color:var(--mut)}
.node{cursor:pointer;outline:none}
.node:focus-visible circle.body{stroke:#fff;stroke-width:3}
.lbl-root{fill:#fff;font-weight:700}
.lbl-n4{fill:var(--mut);font-family:var(--mono);font-size:9px}
.lbl-orq{fill:#fff;font-family:var(--mono);font-size:10px;font-weight:700}
.lbl-w{font-family:var(--mono);font-size:8.5px;fill:#5b5870}
.lbl-w.on{fill:#d9d6e8}
@keyframes flow{to{stroke-dashoffset:-20}}
.edge-on{stroke-dasharray:6 4;animation:flow .9s linear infinite}
@media (prefers-reduced-motion:reduce){.edge-on{animation:none}}
aside.logs{display:flex;flex-direction:column;min-height:0;overflow:hidden}
[role=tablist]{display:flex;border-bottom:1px solid var(--line)}
[role=tab]{flex:1;border:0;border-bottom:2px solid transparent;background:none;padding:10px 6px;font-size:12px;color:var(--mut)}
[role=tab]:hover{color:#fff}
[role=tab][aria-selected="true"]{color:#fff;border-bottom-color:var(--acc)}
.pend{margin-left:4px;border-radius:999px;background:var(--simulacion);color:var(--ink);padding:0 6px;font-size:10px;font-weight:700}
[role=tabpanel]{flex:1;min-height:0;overflow-y:auto;padding:12px;font-size:12.5px}
ol.log{list-style:none;margin:0;padding:0;display:grid;gap:8px}
ol.log li{display:grid;grid-template-columns:auto 1fr;gap:0 8px;border-bottom:1px solid rgba(35,39,54,.6);padding-bottom:8px}
ol.log p,.l1 p{margin:0}
.seq{font-family:var(--mono);font-size:10px;color:var(--mut)}
.aid{font-family:var(--mono);font-size:11px}
.row{display:flex;align-items:center;gap:8px;margin-bottom:2px}
.l1{display:grid;gap:12px}
.l1 h3{margin:0 0 6px;display:flex;align-items:center;gap:8px;font-size:11px;font-weight:400;color:var(--mut)}
.l1 ul{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-size:12px}
.ad dl div{grid-template-columns:86px 1fr}
.ad .row{margin-bottom:12px}
.ad .id{font-family:var(--mono);font-size:16px;color:var(--acc);font-weight:700}
.hint{margin:16px 0 0;font-size:11px;color:var(--mut)}
.rule{border:1px solid rgba(251,191,36,.4);background:rgba(251,191,36,.05);border-radius:8px;padding:10px;font-size:12px;line-height:1.55;margin:0}
.locked{list-style:none;margin:0;padding:0;display:grid;gap:4px;font-size:12px}
.prop{border:1px solid var(--line);background:rgba(7,8,13,.6);border-radius:8px;padding:12px}
.prop header{display:flex;justify-content:space-between;gap:8px;margin-bottom:4px}
.prop p{margin:4px 0 0}
.prop .why{font-size:11.5px;color:var(--mut)}
.st{border:1px solid;border-radius:4px;padding:0 6px;font-family:var(--mono);font-size:9.5px;font-weight:700;align-self:flex-start}
.st-PROPUESTO{color:var(--simulacion);border-color:rgba(251,191,36,.6)}
.st-APROBADO{color:var(--hecho);border-color:rgba(52,211,153,.6)}
.st-RECHAZADO{color:var(--riesgo);border-color:rgba(248,113,113,.6)}
.confirm{display:flex;align-items:flex-start;gap:8px;font-size:11.5px;margin-top:8px}
.acts{display:flex;gap:8px;margin-top:8px}
.ok,.no{background:none;border:1px solid;border-radius:6px;padding:4px 12px;font-size:12px}
.ok{border-color:rgba(52,211,153,.6);color:var(--hecho)}
.no{border-color:rgba(248,113,113,.6);color:var(--riesgo)}
.stack{display:grid;gap:12px}
footer.phases{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
@media (min-width:768px){footer.phases{grid-template-columns:repeat(8,minmax(0,1fr))}}
.ph{border:1px solid var(--line);background:var(--panel);border-radius:8px;padding:8px 12px;min-width:0}
.ph.other{background:rgba(14,16,24,.4);opacity:.6}
.ph.on{border-color:var(--acc)}
.ph .hd{display:flex;align-items:baseline;justify-content:space-between;gap:4px}
.ph .hd b{font-family:var(--mono);font-size:15px}
.ph.on .hd b{color:var(--acc)}
.ph .own{font-family:var(--mono);font-size:9.5px;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ph p{margin:0;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar{margin-top:6px;height:4px;overflow:hidden;border-radius:4px;background:var(--line)}
.bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .3s}
.ph small{display:block;margin-top:4px;font-family:var(--mono);font-size:9.5px;color:var(--mut)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (max-width:1023px){aside.exp,aside.logs{max-height:440px}section.graph{min-height:360px}nav.ctl{margin-left:0}}
`;

  let sheetCache = null;
  function constructedSheet() {
    if (sheetCache !== null) return sheetCache;
    try {
      const s = new CSSStyleSheet();
      s.replaceSync(STYLE_TEXT);
      sheetCache = s;
    } catch {
      sheetCache = false;
    }
    return sheetCache;
  }

  const cssEscape = (v) => (globalThis.CSS && typeof globalThis.CSS.escape === "function" ? globalThis.CSS.escape(v) : String(v).replace(/["\\]/g, "\\$&"));

  /* ---------- Grafo en anillo: raíz al centro, 3 orquestadores, 29 trabajadores ---------- */
  const SIZE = 640;
  const C = SIZE / 2;
  const R_ORQ = 125;
  const R_WORKER = 250;
  const R_LABEL = 284;
  const ARC = 110;
  const RADIUS = Object.freeze({ root: 38, orq: 24, worker: 12 });
  const n1 = (v) => v.toFixed(1);

  const polar = (r, deg) => {
    const rad = (deg * Math.PI) / 180;
    return { x: C + r * Math.cos(rad), y: C + r * Math.sin(rad) };
  };

  function layout(agents) {
    const pos = new Map();
    agents.filter((a) => a.kind === "root").forEach((a) => pos.set(a.id, { x: C, y: C, angle: 0 }));
    agents.filter((a) => a.kind === "orq").forEach((o, i) => {
      const angle = -90 + i * 120;
      pos.set(o.id, { ...polar(R_ORQ, angle), angle });
      const workers = agents.filter((a) => a.orq === o.id);
      workers.forEach((w, j) => {
        const a = angle - ARC / 2 + (ARC * (j + 0.5)) / workers.length;
        pos.set(w.id, { ...polar(R_WORKER, a), angle: a });
      });
    });
    return pos;
  }

  /** Nombre de la raíz centrado en el círculo: hasta 2 líneas y tamaño ajustado al largo. */
  function rootLabel(name) {
    const words = name.split(/\s+/);
    const half = Math.ceil(words.length / 2);
    const cut = Math.ceil(name.length / 2);
    const lines = words.length > 1 && name.length > 10 ? [words.slice(0, half).join(" "), words.slice(half).join(" ")]
      : name.length > 11 ? [name.slice(0, cut), name.slice(cut)] : [name];
    const longest = Math.max(...lines.map((l) => l.length));
    const fs = Math.max(6.5, Math.min(15, 64 / (0.62 * longest)));
    const y0 = lines.length === 1 ? C - 2 : C - 9;
    return lines.map((l, i) => `<text x="${C}" y="${n1(y0 + i * (fs + 1))}" text-anchor="middle" class="lbl-root" font-size="${n1(fs)}">${esc(l)}</text>`).join("") +
      `<text x="${C}" y="${lines.length === 1 ? C + 14 : C + 21}" text-anchor="middle" class="lbl-n4">NIVEL 4</text>`;
  }

  function ringSvg(sheet, state) {
    const pos = layout(sheet.agents);
    const acc = sheet.accent;
    const rootId = sheet.agents[0].id;
    const parentOf = (a) => (a.kind === "root" ? null : a.kind === "orq" ? rootId : a.orq);
    const gid = `glow-${sheet.id}`;
    let edges = "";
    let nodes = "";
    sheet.agents.forEach((a, i) => {
      const st = statusOf(state, i);
      const q = pos.get(a.id);
      const parent = parentOf(a);
      if (parent) {
        const p = pos.get(parent);
        const stroke = st === "active" ? acc : st === "done" ? `${acc}88` : "#242838";
        edges += `<line x1="${n1(p.x)}" y1="${n1(p.y)}" x2="${n1(q.x)}" y2="${n1(q.y)}" stroke="${stroke}" stroke-width="${st === "active" ? 2.4 : 1.2}"${st === "active" ? ' class="edge-on"' : ""}/>`;
      }
      const r = RADIUS[a.kind];
      const fill = st === "active" ? `${acc}33` : st === "done" ? "#12141f" : "#0a0b12";
      const stroke = state.selected === a.id ? "#ffffff" : st === "idle" ? "#363b52" : acc;
      let label = "";
      if (a.kind === "root") label = rootLabel(sheet.root);
      if (a.kind === "orq") label = `<text x="${n1(q.x)}" y="${n1(q.y + 4)}" text-anchor="middle" class="lbl-orq">${esc(a.id.split("-").pop())}</text>`;
      if (a.kind === "worker") {
        const l = polar(R_LABEL, q.angle);
        label = `<text x="${n1(l.x)}" y="${n1(l.y + 3)}" text-anchor="middle" class="lbl-w${st === "idle" ? "" : " on"}">${esc(a.id)}</text>`;
      }
      nodes += `<g class="node" role="button" tabindex="0" data-node="${esc(a.id)}" aria-label="${esc(`${a.id}: ${a.name}, ${st}`)}"><title>${esc(`${a.id} · ${a.name}`)}</title>` +
        (st === "active" ? `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="${r + 8}" fill="none" stroke="${acc}55" stroke-width="6"/>` : "") +
        `<circle class="body" cx="${n1(q.x)}" cy="${n1(q.y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${a.kind === "worker" ? 1.5 : 2}"/>${label}</g>`;
    });
    return `<svg class="ring" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="${esc(`Grafo en anillo de 33 agentes de ${sheet.root}`)}">` +
      `<defs><radialGradient id="${gid}"><stop offset="0%" stop-color="${acc}" stop-opacity="0.22"/><stop offset="100%" stop-color="${acc}" stop-opacity="0"/></radialGradient></defs>` +
      `<circle cx="${C}" cy="${C}" r="${R_WORKER + 30}" fill="url(#${gid})"/>` +
      [R_ORQ, R_WORKER].map((r) => `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="#1b1e2b" stroke-dasharray="2 6"/>`).join("") +
      edges + nodes + "</svg>";
  }

  /* ---------- Paneles ---------- */
  const chip = (tag) => `<span class="chip t-${esc(tag)}">${esc(tag)}</span>`;
  const dlRows = (rows, cls = "") => `<dl class="${cls}">${rows.map(([k, v]) => `<div><dt class="mut">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;

  function expedienteHtml(model, sheet, state) {
    const counts = TAGS.map((t) => [t, state.log.filter((l) => l.tag === t && l.run === state.run).length]);
    return `<section><h2 class="h2">EXPEDIENTE · OPERACIÓN BASE</h2>${dlRows(model.expediente)}</section>` +
      `<section class="half"><h2 class="h2">MITAD DE ${esc(sheet.root.toUpperCase())}</h2>${dlRows(sheet.scope, "sc")}</section>` +
      `<section><h2 class="h2">CORRIDA ${state.run} · CLASIFICACIÓN</h2><ul class="counts">${counts.map(([t, n]) => `<li>${chip(t)}<b>${n}</b></li>`).join("")}</ul></section>` +
      '<p class="disc">Datos sintéticos. Ninguna llamada a SPEI, exchanges ni listas reales. Nada aquí es un ingreso, un cliente ni una operación ejecutada.</p>';
  }

  function bitacoraHtml(state) {
    if (!state.log.length) return '<p class="mut">Sin eventos. Pulsa Iniciar o Paso.</p>';
    return `<ol class="log">${[...state.log].reverse().map((l) => `<li><span class="seq">${String(l.seq).padStart(2, "0")}</span><div><div class="row"><b class="aid">${esc(l.agentId)}</b>${chip(l.tag)}</div><p>${esc(l.text)}</p></div></li>`).join("")}</ol>`;
  }

  function l1Html(state) {
    return `<div class="l1">${TAGS.map((t) => {
      const rows = state.log.filter((l) => l.tag === t);
      const list = rows.length ? `<ul>${rows.map((l) => `<li><span class="mono mut">${esc(l.agentId)} · </span>${esc(l.text)}</li>`).join("")}</ul>` : '<p class="mut">—</p>';
      return `<section><h3>${chip(t)}<span>${rows.length}</span></h3>${list}</section>`;
    }).join("")}</div>`;
  }

  function agenteHtml(sheet, state) {
    const agents = sheet.agents;
    const fallback = Math.max(0, Math.min(state.step, TOTAL_AGENTS) - 1);
    const found = state.selected ? agents.findIndex((a) => a.id === state.selected) : fallback;
    const index = Math.max(0, found);
    const a = agents[index];
    const rows = [["Nombre", a.name], ["Tipo", a.kind === "root" ? "Raíz nivel 4" : a.kind === "orq" ? "Orquestador" : "Trabajador"],
      ["Depende de", a.orq ?? (a.kind === "orq" ? agents[0].id : "—")], ["Fase", a.phase], ["Permiso", a.permission],
      ["Estado", statusOf(state, index)], ["Salida", a.output]];
    return `<div class="ad"><div class="row"><span class="id">${esc(a.id)}</span>${chip(a.tag)}</div>${dlRows(rows)}<p class="hint">Haz clic en cualquier nodo del grafo para inspeccionarlo.</p></div>`;
  }

  function proposalHtml(p, confirmed) {
    const cid = `confirm-${p.id}`;
    const off = confirmed ? "" : " disabled";
    const decide = p.status === "PROPUESTO"
      ? `<label class="confirm" for="${esc(cid)}"><input id="${esc(cid)}" type="checkbox" data-confirm="${esc(p.id)}"${confirmed ? " checked" : ""}> Soy una persona y revisé el impacto de este cambio de umbral.</label>` +
        `<div class="acts"><button type="button" class="ok" data-decide="${esc(p.id)}" data-approve="1"${off}>Aprobar</button><button type="button" class="no" data-decide="${esc(p.id)}" data-approve="0"${off}>Rechazar</button></div>`
      : "";
    return `<article class="prop"><header><b>${esc(p.parameter)}</b><span class="st st-${esc(p.status)}">${esc(p.status)}</span></header>` +
      `<p class="mono"><span class="mut">${esc(p.current)}</span> → <span>${esc(p.proposed)}</span></p>` +
      `<p class="why">HIPÓTESIS · ${esc(p.reason)} · corrida ${p.run}</p>${decide}</article>`;
  }

  function aprendizajeHtml(sheet, state, confirmed) {
    return `<div class="stack"><p class="rule">${esc(sheet.rule)}</p>` +
      `<section><h3 class="h2">REGLAS BLOQUEADAS (LEGALES / REGULATORIAS)</h3><ul class="locked">${LOCKED_RULES.map((r) => `<li><span aria-hidden="true">🔒 </span>${esc(r)} — ningún agente puede proponer cambiarla</li>`).join("")}</ul></section>` +
      (state.proposals.length ? "" : '<p class="mut">Las propuestas aparecen al completar 33/33.</p>') +
      [...state.proposals].reverse().map((p) => proposalHtml(p, confirmed.has(p.id))).join("") + "</div>";
  }

  function phasesHtml(model, view, sheet, state) {
    const agents = sheet.agents;
    const activePhase = state.step > 0 && state.step <= TOTAL_AGENTS ? agents[state.step - 1].phase : null;
    return model.phases.map((p) => {
      const mine = agents.map((a, i) => ({ a, i })).filter(({ a }) => a.phase === p.id);
      const done = mine.filter(({ i }) => statusOf(state, i) === "done").length;
      const owned = p.owner === view || p.owner === "humano";
      const owner = p.owner === "humano" ? "Humano" : model[p.owner].root;
      const w = mine.length ? (100 * done) / mine.length : 0;
      return `<div class="ph${owned ? "" : " other"}${activePhase === p.id ? " on" : ""}"><div class="hd"><b>${p.id}</b><span class="own">${esc(owner)}</span></div>` +
        `<p title="${esc(p.name)}">${esc(p.name)}</p><div class="bar"><i data-w="${n1(w)}"></i></div><small>${mine.length ? `${done}/${mine.length} agentes` : "otra hoja"}</small></div>`;
    }).join("");
  }

  const TABS = Object.freeze([["bitacora", "Bitácora"], ["expediente", "Expediente L1"], ["agente", "Agente"], ["aprendizaje", "Aprendizaje"]]);

  const SHELL = `
<header class="top">
  <span class="brand" role="img" aria-label="Paymex BTC">${SIMBOLO}<b aria-hidden="true">PAYMEX BTC</b></span>
  <div class="minw0"><p class="kicker" data-k="kicker"></p><h1><span class="acc" data-k="root"></span> <span class="mut">·</span> <span data-k="title"></span></h1></div>
  <span class="badge">DEMO / SIMULACIÓN</span>
  <nav class="ctl" aria-label="Controles del enjambre">
    <button type="button" class="btn" data-cmd="toggle" data-k="primary">Iniciar</button>
    <button type="button" class="btn" data-cmd="step" data-k="stepbtn">Paso</button>
    <button type="button" class="btn" data-cmd="reset">Reiniciar</button>
    <div class="speeds" role="group" aria-label="Velocidad">${SPEEDS.map((s) => `<button type="button" data-speed="${s}" aria-pressed="false">${s}×</button>`).join("")}</div>
    <span class="count" data-k="count">1/33</span>
  </nav>
</header>
<div class="sync"><span class="dot" aria-hidden="true"></span><span data-k="synctext"></span><span class="mut">Balances y permisos nunca se comparten.</span><button type="button" class="btn ver" data-ver="1" data-k="verbtn"></button></div>
<div class="grid">
  <aside class="panel exp" data-k="exp" aria-label="Expediente de la operación"></aside>
  <section class="graph" aria-label="Grafo del enjambre"><p class="now" data-k="now"></p><div class="svgbox" data-k="svg"></div><p class="domain" data-k="domain"></p></section>
  <aside class="panel logs" aria-label="Bitácora de la hoja"><div role="tablist" aria-label="Paneles de la hoja">${TABS.map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="false">${label}<span data-k="pend-${id}"></span></button>`).join("")}</div><div role="tabpanel" data-k="tabpanel"></div></aside>
</div>
<footer class="phases" aria-label="Fases 01 a 08" data-k="phases"></footer>
<p class="sr" aria-live="polite" data-k="live"></p>`;

  /* ============================== ELEMENTO ============================== */
  class DualidadN4 extends HTMLElement {
    static get observedAttributes() {
      return ["sitio", "modulo", "empresa", "vertical", "idea", "fx", "numero", "hoja"];
    }

    constructor() {
      super();
      this.shadow = this.attachShadow({ mode: "open" });
      const s = constructedSheet();
      if (s) this.shadow.adoptedStyleSheets = [s];
      else {
        const st = document.createElement("style");
        st.textContent = STYLE_TEXT;
        this.shadow.append(st);
      }
      this.wrap = document.createElement("div");
      this.wrap.className = "wrap";
      this.shadow.append(this.wrap);
      this.tab = "bitacora";
      this.confirmed = new Set();
      this.timer = 0;
      this.channel = null;
      this.observer = null;
      this.model = null;
      this.onClick = this.onClick.bind(this);
      this.onKey = this.onKey.bind(this);
      this.onChange = this.onChange.bind(this);
    }

    connectedCallback() {
      this.shadow.addEventListener("click", this.onClick);
      this.shadow.addEventListener("keydown", this.onKey);
      this.shadow.addEventListener("change", this.onChange);
      this.setup();
    }

    disconnectedCallback() {
      this.shadow.removeEventListener("click", this.onClick);
      this.shadow.removeEventListener("keydown", this.onKey);
      this.shadow.removeEventListener("change", this.onChange);
      this.teardown();
    }

    attributeChangedCallback(_name, oldValue, newValue) {
      if (this.isConnected && this.model && oldValue !== newValue) this.setup();
    }

    teardown() {
      clearTimeout(this.timer);
      this.timer = 0;
      this.channel?.close();
      this.channel = null;
      this.observer?.disconnect();
      this.observer = null;
    }

    readAttrs() {
      const g = (k) => this.getAttribute(k) || "";
      return { sitio: g("sitio"), modulo: g("modulo"), empresa: g("empresa"), vertical: g("vertical"), idea: g("idea"), fx: g("fx") === "1" || g("fx") === "true", numero: g("numero") };
    }

    setup() {
      this.teardown();
      this.perfil = resolvePerfil(this.readAttrs());
      this.model = buildSheets(this.perfil);
      this.states = { a: initialState("a"), b: initialState("b") };
      this.view = this.getAttribute("hoja") === "2" ? "b" : "a";
      this.confirmed = new Set();
      this.wrap.innerHTML = SHELL;
      this.renderAll();
      this.openChannel();
      this.watchVisibility();
    }

    openChannel() {
      if (typeof BroadcastChannel === "undefined") return;
      try {
        this.channel = new BroadcastChannel(`dualidad-n4:${this.perfil.key}`);
        this.channel.onmessage = (e) => {
          const cmd = parseControl(e.data);
          if (cmd) this.control(cmd, true);
        };
      } catch {
        this.channel = null;
      }
    }

    /** Arranca una sola vez cuando la consola entra en pantalla (salvo que se pida menos movimiento). */
    watchVisibility() {
      if (typeof IntersectionObserver === "undefined") return;
      if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      this.observer = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        this.observer?.disconnect();
        this.observer = null;
        if (this.states.a.step === 0 && !this.states.a.running) this.control({ type: "start" }, true);
      }, { threshold: 0.2 });
      this.observer.observe(this);
    }

    /** Comandos de control: se aplican a ambas hojas y se comparten con otras pestañas del mismo sitio. */
    control(cmd, fromPeer = false) {
      this.states = { a: reduce(this.model, this.states.a, cmd), b: reduce(this.model, this.states.b, cmd) };
      if (!fromPeer && this.channel) {
        try {
          this.channel.postMessage(cmd);
        } catch {
          this.channel = null;
        }
      }
      this.schedule();
      this.renderAll();
    }

    dispatchLocal(action) {
      this.states = { ...this.states, [this.view]: reduce(this.model, this.states[this.view], action) };
      this.renderAll();
    }

    schedule() {
      clearTimeout(this.timer);
      this.timer = 0;
      if (!this.states.a.running && !this.states.b.running) return;
      this.timer = setTimeout(() => {
        this.states = { a: reduce(this.model, this.states.a, { type: "tick" }), b: reduce(this.model, this.states.b, { type: "tick" }) };
        this.renderAll();
        this.schedule();
      }, tickMs(this.states.a.speed));
    }

    $(k) {
      return this.wrap.querySelector(`[data-k="${k}"]`);
    }

    renderAll() {
      if (!this.model || !this.$("count")) return;
      const view = this.view;
      const sheet = this.model[view];
      const other = this.model[OTHER[view]];
      const state = this.states[view];
      const done = state.step >= TOTAL_AGENTS;
      this.wrap.style.setProperty("--acc", sheet.accent);
      this.$("kicker").textContent = `${SHEET_NUMBER[view]} · /${sheet.slug} · ${this.perfil.marca} · DUALIDAD N4`;
      this.$("root").textContent = sheet.root;
      this.$("title").textContent = sheet.title;
      const primary = this.$("primary");
      primary.textContent = state.running ? "Pausar" : done ? "Iniciar de nuevo" : state.step > 0 ? "Reanudar" : "Iniciar";
      primary.classList.toggle("pri", !state.running);
      this.$("stepbtn").disabled = done;
      this.wrap.querySelectorAll("[data-speed]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === state.speed)));
      this.$("count").textContent = `${Math.max(1, state.step)}/${TOTAL_AGENTS}`;
      this.$("synctext").textContent = `${other.root} (${SHEET_NUMBER[OTHER[view]]}) corre en paralelo en esta consola: Iniciar, Paso, Reiniciar y velocidad se ejecutan en ambas hojas.`;
      this.$("verbtn").textContent = `Ver ${other.root} (${SHEET_NUMBER[OTHER[view]]}) ⇄`;
      this.$("exp").innerHTML = expedienteHtml(this.model, sheet, state);
      const cur = state.step > 0 ? sheet.agents[Math.min(state.step, TOTAL_AGENTS) - 1] : null;
      this.$("now").innerHTML = cur ? `<b>${esc(cur.id)}</b><span class="mut"> · ${esc(cur.output)}</span>` : "<b>En espera</b>";
      const focusedNode = this.shadow.activeElement?.closest?.("[data-node]")?.dataset.node;
      this.$("svg").innerHTML = ringSvg(sheet, state);
      if (focusedNode) this.wrap.querySelector(`[data-node="${cssEscape(focusedNode)}"]`)?.focus({ preventScroll: true });
      this.$("domain").textContent = sheet.domain;
      this.renderTabs();
      this.$("phases").innerHTML = phasesHtml(this.model, view, sheet, state);
      this.wrap.querySelectorAll(".bar i[data-w]").forEach((i) => { i.style.width = `${i.dataset.w}%`; });
      this.$("live").textContent = done ? `${sheet.root}: 33 de 33 agentes completados` : "";
    }

    renderTabs() {
      const sheet = this.model[this.view];
      const state = this.states[this.view];
      const pending = state.proposals.filter((p) => p.status === "PROPUESTO").length;
      this.wrap.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === this.tab)));
      const pend = this.$("pend-aprendizaje");
      pend.className = pending ? "pend" : "";
      pend.textContent = pending ? String(pending) : "";
      const focusedConfirm = this.shadow.activeElement?.dataset?.confirm;
      const panel = this.$("tabpanel");
      panel.innerHTML = this.tab === "bitacora" ? bitacoraHtml(state)
        : this.tab === "expediente" ? l1Html(state)
          : this.tab === "agente" ? agenteHtml(sheet, state)
            : aprendizajeHtml(sheet, state, this.confirmed);
      if (focusedConfirm) this.wrap.querySelector(`[data-confirm="${cssEscape(focusedConfirm)}"]`)?.focus({ preventScroll: true });
    }

    onClick(e) {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      const cmd = t.closest("[data-cmd]");
      if (cmd) {
        const kind = cmd.dataset.cmd;
        if (kind === "toggle") this.control(this.states[this.view].running ? { type: "pause" } : { type: "start" });
        else this.control({ type: kind });
        return;
      }
      const speed = t.closest("[data-speed]");
      if (speed) {
        this.control({ type: "speed", speed: Number(speed.dataset.speed) });
        return;
      }
      const tab = t.closest("[data-tab]");
      if (tab) {
        this.tab = tab.dataset.tab;
        this.renderTabs();
        return;
      }
      if (t.closest("[data-ver]")) {
        this.view = OTHER[this.view];
        this.renderAll();
        return;
      }
      const node = t.closest("[data-node]");
      if (node) {
        this.tab = "agente";
        this.dispatchLocal({ type: "select", agentId: node.dataset.node });
        return;
      }
      const dec = t.closest("[data-decide]");
      if (dec && !dec.disabled && this.confirmed.has(dec.dataset.decide)) {
        this.dispatchLocal({ type: "decide", proposalId: dec.dataset.decide, approve: dec.dataset.approve === "1" });
      }
    }

    onKey(e) {
      const node = e.target instanceof Element ? e.target.closest("[data-node]") : null;
      if (!node || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      this.tab = "agente";
      this.dispatchLocal({ type: "select", agentId: node.dataset.node });
    }

    onChange(e) {
      const box = e.target instanceof Element ? e.target.closest("[data-confirm]") : null;
      if (!box) return;
      const id = box.dataset.confirm;
      const next = new Set(this.confirmed);
      if (box.checked) next.add(id);
      else next.delete(id);
      this.confirmed = next;
      this.renderTabs();
    }
  }

  customElements.define("dualidad-n4", DualidadN4);
})();
