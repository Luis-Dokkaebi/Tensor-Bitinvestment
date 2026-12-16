/*!
 * Venture N4 · Mapa del fundador, Mapa VC y demo de agentes por venture
 * PAY MEX × KIILONOVA × BITINVESTMENT — 20 repositorios, 22 experiencias.
 *
 * Web component sin dependencias (compatible con CSP script-src 'self'):
 *   <script src="/n4/venture-n4.js" defer></script>
 *   <venture-n4 venture="01"></venture-n4>
 *
 * Fuente canónica: Luis-Dokkaebi/Pay-Mex-deep-supplier · n4/venture-n4.js
 * Copiar este archivo tal cual a public/n4/ de cada sitio; no editar las copias.
 * Es un solo archivo a propósito (se copia sin build a 20 repositorios), por eso pasa de 800 líneas.
 *
 * Reglas de veracidad que este archivo respeta:
 * - Toda métrica económica es SIMULACIÓN editable, nunca un dato histórico.
 * - $1K / $10K / $100K ARR son hitos ilustrativos del mapa, no ingresos.
 * - Un hito solo está COMPLETADO con evidencia verificable (repositorio, URL publicada).
 * - Ningún texto afirma clientes pagadores, alianzas, acuerdos de inversión o rendimientos.
 * - El fondo de activos digitales es un concepto separado de la inversión en equity.
 */
(() => {
  "use strict";

  /* ======================= DATOS POR VENTURE =======================
   * eco: escenario BASE simulado (USD). arpa = ingreso mensual por cuenta; cac = costo de adquisición;
   * margen = margen bruto; churn = cancelación mensual supuesta; lp = lead→piloto; pc = piloto→cliente;
   * c12 / c24 = cuentas pagadoras objetivo a 12 y 24 meses; tam = cuentas potenciales (supuesto bottom-up).
   * ag: [agente, qué hace, entrada, salida que aparece en el teléfono, permiso]. */
  const V = [
    { id: "01", key: "deep-supplier", nombre: "Deep Supplier", marca: "Supplier Intelligence", capa: "PAY MEX",
      cat: "Inteligencia de proveedores B2B", repo: "Pay-Mex-deep-supplier", rama: "main", urls: ["https://pay-mex-swarm.vercel.app"],
      tagline: "Compara proveedores y cotizaciones con criterios normalizados antes de comprar.",
      problema: "El importador PyME elige proveedor en China con WhatsApp, Excel y fotos: no compara costo puesto real ni confiabilidad.",
      solucion: "RFQ normalizada, proveedores verificados, costo puesto en México y un dossier comparativo listo para decidir.",
      icp: "Importadora PyME mexicana (textil, hogar, accesorios) que compra en China 4 o más órdenes al año",
      comprador: "Dueño o director de compras", unidad: "Suscripción por cuenta + dossier adicional", tam: 18000, geo: "México → China; luego Vietnam e India",
      alternativas: "Marketplaces B2B directos, agentes de compra en China, Excel y WhatsApp",
      competidores: "Marketplaces B2B, agencias de sourcing, software global de procurement",
      integraciones: "Correo del comprador, hojas de cotización, catálogo de aranceles (fracción y tasa)",
      datos: "Cotizaciones del propio cliente y datos públicos del proveedor; sin datos de terceros sin permiso",
      cambio: "Historial de cotizaciones y proveedores calificados del cliente",
      fm: { idea: "Comparar proveedores y cotizaciones con criterios normalizados", producto: "Búsqueda, perfil, RFQ, landed cost y dossier",
        dist: "Importadores, compradores, asociaciones y venta founder-led", ingresos: "Licencia de procurement, dossier o SaaS",
        contratacion: "Ventas B2B o especialista de procurement, cuando haya pipeline", fundraising: "Financiar integraciones, verificación y distribución",
        pmf: "Uso recurrente por compradores y repetición de órdenes", escala: "Categorías y corredores comerciales adicionales",
        canal2: "Asociaciones de importadores y agentes aduanales (propuesta)", canal3: "Guías de costo puesto por categoría", canal4: "Integración con marketplaces B2B",
        metricas: ["RFQ → orden", "Repeat order", "Tiempo de sourcing", "Gross margin por cuenta"], retencion: "Cuentas que lanzan otra RFQ en 90 días" },
      phone: { app: "Deep Supplier", campos: [["Producto", "Calcetas deportivas de algodón"], ["Cantidad", "2,000 pares"], ["Destino", "CDMX"], ["Incoterm", "FOB Shenzhen"]],
        final: "RFQ lista para enviar a 3 proveedores (simulado)" },
      ag: [["Ingesta RFQ", "Normaliza la ficha del producto", "Ficha y fotos del comprador", "RFQ normalizada: algodón peinado 80/20, talla 25–28", "Lectura"],
        ["Búsqueda", "Encuentra proveedores candidatos", "RFQ normalizada", "8 candidatos · 3 cumplen MOQ (DEMO)", "Lectura de fuentes públicas"],
        ["Verificación", "Revisa licencia e historial exportador", "Candidatos", "2 proveedores verificados (DEMO)", "Lectura"],
        ["Landed cost", "Calcula costo puesto en México", "Precio FOB, flete, arancel, IVA", "Costo puesto: $31.40 MXN por par (DEMO)", "Cálculo"],
        ["Dossier", "Arma el comparativo", "Resultados anteriores", "Dossier comparativo: 3 opciones", "Escritura en borrador"]],
      validador: "Cada cotización tiene fuente, misma unidad y mismo Incoterm", gate: "El comprador aprueba enviar la RFQ",
      eco: { arpa: 450, cac: 2400, margen: 0.78, churn: 0.03, lp: 0.25, pc: 0.4, c12: 40, c24: 160 } },

    { id: "02", key: "tendencias", nombre: "Living Neural Brain", marca: "Trend Intelligence", capa: "KIILONOVA",
      cat: "Inteligencia de tendencias para inventario", repo: "Pay-Mex-Tendencias-", rama: "claude/compassionate-thompson-yqgv2j", urls: ["https://pay-mex-tendencias.vercel.app"],
      tagline: "Convierte señales de mercado en decisiones de inventario con fuente y confianza.",
      problema: "Retailers compran inventario por intuición y llegan tarde al pico de demanda o se quedan con sobrante.",
      solucion: "Tendencias por categoría con señales, confianza, fuentes y una sugerencia de compra medible contra un baseline.",
      icp: "Retailer o distribuidor mediano de moda u hogar en México con 20 o más puntos de venta o e-commerce",
      comprador: "Director comercial o de planeación de inventario", unidad: "Licencia por categoría al mes", tam: 2500, geo: "México; luego LatAm",
      alternativas: "Reportes de agencias, intuición del comprador, ventas del año anterior",
      competidores: "Plataformas de social listening, analítica retail, consultoras de tendencias",
      integraciones: "Conectores de servidor ya escritos (YouTube, Banxico, Shopify, WooCommerce, Magento) sin autorizar todavía",
      datos: "Solo fuentes con API oficial y permiso; sin scraping",
      cambio: "Histórico de señales contra ventas del propio cliente",
      fm: { idea: "Convertir señales de mercado en decisiones de inventario", producto: "Tendencias por categoría, señales, confianza y fuentes",
        dist: "Pilotos con retailers y distribuidores", ingresos: "Licencia por categoría o dashboard", contratacion: "Data partnerships / retail analytics",
        fundraising: "Cobertura de datos, conectores y validación de modelos", pmf: "Compradores usan la señal de forma recurrente y pagan por ella",
        escala: "Más categorías, retailers y mercados", canal2: "Alianzas con plataformas de e-commerce (propuesta)", canal3: "Reporte mensual de tendencias",
        canal4: "App en marketplaces de e-commerce", metricas: ["Lift frente a baseline", "Forecast error", "Activación", "Retención", "Paid conversion"],
        retencion: "Categorías activas que siguen pagando al mes 6" },
      phone: { app: "Living Neural Brain", campos: [["Categoría", "Calzado urbano"], ["Región", "Norte"], ["Horizonte", "30 días"], ["Fuentes", "Canales autorizados (DEMO)"]],
        final: "Sugerencia de compra lista para el comprador (simulado)" },
      ag: [["Señales", "Reúne menciones de fuentes autorizadas", "Categoría y región", "4,120 menciones · +38% semanal (DEMO)", "Lectura con API oficial"],
        ["Clasificación", "Agrupa señales por producto", "Menciones", "Tenis chunky · segmento 18–30", "Lectura"],
        ["Pronóstico", "Estima demanda a 30 días", "Señales y ventas base", "Demanda: 1,850 pares (1,400–2,300)", "Cálculo"],
        ["Confianza", "Mide confianza y fuentes", "Pronóstico", "Confianza media · 3 fuentes", "Cálculo"],
        ["Inventario", "Propone cantidad de compra", "Pronóstico y stock", "Sugerencia: 1,200 pares antes del pico", "Escritura en borrador"]],
      validador: "El pronóstico se compara contra el baseline de ventas del año anterior", gate: "El comprador aprueba la orden sugerida",
      eco: { arpa: 1800, cac: 9000, margen: 0.8, churn: 0.025, lp: 0.2, pc: 0.35, c12: 12, c24: 45 } },

    { id: "03", key: "open-bank", nombre: "Open Bank", marca: "Modular Financial Workflows", capa: "PAY MEX",
      cat: "Workflows financieros para instituciones", repo: "Pay-Mex-Open-bank", rama: "main", urls: ["https://pay-mex-open-bank.vercel.app"],
      tagline: "Conecta workflows financieros para PyMEs sin reemplazar el core bancario.",
      problema: "Los bancos tardan meses en lanzar un flujo PyME nuevo porque cada cambio toca el core y varios equipos.",
      solucion: "Workflows modulares de onboarding, documentos, solicitudes y estados que leen del core por API y no lo reemplazan.",
      icp: "Banco digital o fintech regulada en México que quiere lanzar flujos PyME",
      comprador: "VP de producto o de transformación digital", unidad: "Licencia de workflow + implementación", tam: 120, geo: "México; luego Colombia y Perú",
      alternativas: "Desarrollo interno, consultoras de implementación, BPM genérico",
      competidores: "Plataformas de onboarding digital, BPM bancario, integradores",
      integraciones: "API de lectura del core (sandbox), OCR de documentos, firma electrónica",
      datos: "Datos del banco bajo su control y su política; Pay Mex no los retiene",
      cambio: "Workflows configurados y reglas del banco",
      enterprise: true,
      fm: { idea: "Conectar workflows financieros sin reemplazar el core bancario", producto: "Onboarding, documentos, solicitudes y estados",
        dist: "Fintechs, bancos e integradores; acuerdos solo cuando existan", ingresos: "Licencia de workflow / implementación",
        contratacion: "Enterprise integration / compliance operations", fundraising: "Seguridad, certificaciones, integraciones y ventas enterprise",
        pmf: "Workflows repetidos y renovaciones institucionales", escala: "Más instituciones y procesos", canal2: "Integradores bancarios (propuesta)",
        canal3: "Casos de estudio técnicos", canal4: "Marketplace de APIs bancarias", metricas: ["Tiempo de integración", "Costo por workflow", "Completion rate", "Renovación"],
        retencion: "Renovación anual del contrato institucional" },
      phone: { app: "Open Bank PyME", campos: [["Empresa", "Comercializadora Norte (demo)"], ["Trámite", "Capital de trabajo"], ["Monto", "$800,000 MXN"], ["Canal", "App del banco"]],
        final: "Expediente completo enviado al analista del banco (simulado)" },
      ag: [["Onboarding", "Identifica a la empresa", "RFC, acta, poderes", "KYB: RFC, acta y poderes extraídos", "Lectura"],
        ["Documentos", "Revisa completitud", "Archivos del cliente", "7 de 8 documentos · falta comprobante", "Lectura"],
        ["Solicitud", "Arma la solicitud con reglas del banco", "Documentos y reglas", "Solicitud armada con reglas del banco", "Escritura en borrador"],
        ["Estados", "Notifica avance al cliente", "Solicitud", "En revisión · SLA 48 h", "Notificación"],
        ["Conector core", "Consulta datos del core", "ID del cliente", "Lectura del core por API sandbox, sin escritura", "Solo lectura"]],
      validador: "Las reglas del banco y la completitud se revisan antes de enviar", gate: "Un analista del banco aprueba el expediente",
      eco: { arpa: 6500, cac: 45000, margen: 0.7, churn: 0.01, lp: 0.15, pc: 0.3, c12: 2, c24: 6 } },

    { id: "04", key: "quantum-hft", nombre: "Quantum HFT", marca: "Quant Execution Research", capa: "BITINVESTMENT", quant: true,
      cat: "Investigación de ejecución cuantitativa", repo: "Quantum-HFT-Pay-Mex", rama: "main", urls: ["https://quantum-hft-pay-mex.vercel.app"],
      tagline: "Mide y optimiza la ejecución bajo condiciones reproducibles. Sin promesas de «quantum advantage».",
      problema: "Los equipos de trading no pueden comparar algoritmos de ejecución con el mismo dataset, la misma semilla y costos reales.",
      solucion: "Simulador, benchmark de latencia, slippage y TCA reproducibles, con motor de referencia en C++ / Rust.",
      icp: "Equipo cuantitativo o de trading technology en un broker o fondo", comprador: "Head of trading technology",
      unidad: "Licencia anual de software (mostrada en mensual)", tam: 400, geo: "México y LatAm; luego EE. UU.",
      alternativas: "Herramientas internas, hojas de cálculo, TCA del broker",
      competidores: "Proveedores de TCA, plataformas de backtesting, herramientas internas",
      integraciones: "Replay de datos de mercado, FIX en sandbox, almacenamiento Parquet",
      datos: "Datos de mercado con licencia del cliente; demo con datos sintéticos",
      cambio: "Benchmarks históricos y configuración del laboratorio", enterprise: true,
      fm: { idea: "Medir y optimizar ejecución bajo condiciones reproducibles", producto: "Simulador, benchmark, latencia, slippage y TCA",
        dist: "Equipos cuantitativos y trading technology", ingresos: "Licencia de software / research infrastructure",
        contratacion: "Systems engineer / quantitative developer", fundraising: "Market data, compute, testing y seguridad",
        pmf: "Adopción de benchmark y licencias renovables", escala: "Más mercados, conectores y motores", canal2: "Brokers e integradores FIX (propuesta)",
        canal3: "Benchmarks abiertos y papers técnicos", canal4: "Marketplace de herramientas cuantitativas", metricas: ["p50 / p95 / p99", "Implementation shortfall", "Uptime", "Costo por benchmark"],
        retencion: "Licencias renovadas al año" },
      phone: { app: "Quant Execution Lab", campos: [["Mercado", "MXN/USD sintético"], ["Orden", "Compra 5M USD"], ["Estrategias", "TWAP vs VWAP"], ["Semilla", "42"]],
        final: "Reporte TCA reproducible listo (simulado)" },
      ag: [["Datos", "Carga replay sintético", "Mercado y semilla", "Replay de 1 día cargado (semilla 42)", "Lectura"],
        ["Simulador", "Ejecuta la orden en el libro", "Orden y estrategia", "TWAP ejecutado en 48 tramos", "Sandbox"],
        ["Latencia", "Mide el camino crítico", "Ejecución", "p50 38 µs · p99 210 µs (simulado)", "Medición"],
        ["TCA", "Calcula costos de ejecución", "Fills simulados", "Shortfall: TWAP 2.1 bps vs VWAP 1.6 bps", "Cálculo"],
        ["Reporte", "Documenta el benchmark", "Resultados", "Reporte con semilla, versión y supuestos", "Escritura en borrador"]],
      validador: "Misma semilla y misma versión reproducen el mismo resultado", gate: "El quant lead aprueba publicar el benchmark",
      eco: { arpa: 4000, cac: 30000, margen: 0.75, churn: 0.015, lp: 0.15, pc: 0.3, c12: 3, c24: 8 } },

    { id: "05", key: "investment", nombre: "Semantic Financial OS", marca: "Financial Workflow OS", capa: "KIILONOVA",
      cat: "Sistema operativo financiero para importadores", repo: "Pay-Mex-investment", rama: "main", urls: ["https://pay-mex-investment.vercel.app"],
      tagline: "Facturas, pagos, conciliación, FX y flujo de caja del importador en un solo lugar.",
      problema: "El CFO de una importadora concilia facturas, pagos en dos monedas y flujo de caja en hojas separadas cada cierre.",
      solucion: "Un sistema que lee facturas, programa pagos, concilia, mide la exposición FX y proyecta 13 semanas de caja.",
      icp: "Importadora de 20 a 200 empleados con CFO o contador externo y ERP básico", comprador: "CFO",
      unidad: "SaaS por cuenta + módulos", tam: 9000, geo: "México; luego corredores con EE. UU. y Asia",
      alternativas: "ERP con hojas de cálculo, despachos contables, software contable genérico",
      competidores: "ERPs para PyME, software de cuentas por pagar, herramientas de tesorería",
      integraciones: "CFDI del SAT (lectura), bancos por archivo, ERP por conector",
      datos: "Datos contables del cliente, bajo su autorización", cambio: "Reglas de conciliación y catálogo del cliente",
      fm: { idea: "Unificar datos y operaciones financieras de importadores", producto: "Facturas, pagos, conciliación, FX y cash flow",
        dist: "CFOs, contadores, importadores y ERP integrators", ingresos: "SaaS por cuenta y módulos", contratacion: "Implementación / customer success",
        fundraising: "Conectores, seguridad y expansión comercial", pmf: "Uso frecuente de varios módulos y retención", escala: "Segmentos y ERP adicionales",
        canal2: "Despachos contables como revendedores (propuesta)", canal3: "Plantillas de cierre para importadores", canal4: "Marketplaces de apps de ERP",
        metricas: ["ARPA", "Attach rate", "Reconciliation time", "Gross margin", "Net retention"], retencion: "Cuentas con 2 o más módulos activos al mes 6" },
      phone: { app: "Financial OS", campos: [["Empresa", "Importadora Bajío (demo)"], ["Periodo", "Noviembre 2026"], ["Facturas", "42"], ["Monedas", "MXN / USD"]],
        final: "Cierre listo para revisión del contador (simulado)" },
      ag: [["Facturas", "Lee CFDI y facturas comerciales", "XML y PDF", "42 facturas leídas · 3 sin XML", "Lectura"],
        ["Pagos", "Programa pagos por vencimiento", "Facturas", "18 pagos programados en borrador", "Escritura en borrador"],
        ["Conciliación", "Cruza pagos y estados de cuenta", "Movimientos bancarios", "39 de 42 cuadran", "Lectura"],
        ["FX", "Mide exposición en USD", "Facturas en USD", "Exposición: USD 112,000 (DEMO)", "Cálculo"],
        ["Cash flow", "Proyecta 13 semanas", "Todo lo anterior", "Mínimo de caja en la semana 6", "Cálculo"]],
      validador: "La cuadratura contable debe cerrar antes de proponer pagos", gate: "El CFO aprueba los pagos programados",
      eco: { arpa: 900, cac: 5000, margen: 0.8, churn: 0.02, lp: 0.25, pc: 0.4, c12: 25, c24: 90 } },

    { id: "06", key: "gil", nombre: "Pay Mex GIL", marca: "Trade Finance Intelligence Lab", capa: "BITINVESTMENT", quant: true,
      cat: "Inteligencia de riesgo para comercio exterior", repo: "Pay-Mex-Bitinvestment", rama: "main", urls: ["https://pay-mex-bitinvestment.vercel.app"],
      tagline: "Convierte cada operación de comercio en información estructurada de riesgo.",
      problema: "Quien financia o cubre una importación decide con documentos sueltos y sin escenarios de tipo de cambio.",
      solucion: "Estructura la operación, mide la exposición, corre escenarios Monte Carlo y entrega un dossier de riesgo.",
      icp: "Importadores con exposición recurrente y proveedores financieros que evalúan esas operaciones",
      comprador: "Director de riesgo o de tesorería", unidad: "Licencia de analítica o proyecto enterprise", tam: 1500, geo: "México",
      alternativas: "Análisis manual del área de riesgo, consultoras",
      competidores: "Plataformas de riesgo de crédito comercial, analítica de tesorería",
      integraciones: "Carga de documentos, tipo de cambio de referencia, exportación del dossier",
      datos: "Documentos entregados por el cliente; tracción del fundador marcada sin validar",
      cambio: "Biblioteca de operaciones y modelos calibrados del cliente",
      fm: { idea: "Transformar operaciones de comercio en información estructurada de riesgo", producto: "Exposición, escenarios, documentos y dossier",
        dist: "Importadores, proveedores financieros y equipos de riesgo", ingresos: "Licencia de analítica o proyecto enterprise",
        contratacion: "Risk/data analyst o enterprise seller", fundraising: "Validación de datos, modelos y alianzas autorizadas",
        pmf: "Decisiones repetidas respaldadas por el producto", escala: "Corredores, monedas y segmentos", canal2: "Proveedores de factoraje (propuesta)",
        canal3: "Notas de riesgo del corredor México–China", canal4: "API de dossier para financieras", metricas: ["Forecast error", "Paid pilot conversion", "Renewal", "Time-to-decision"],
        retencion: "Operaciones analizadas por cuenta cada trimestre" },
      phone: { app: "GIL Risk Lab", campos: [["Operación", "Importación textil"], ["Monto", "USD 180,000"], ["Plazo", "90 días"], ["Contraparte", "Proveedor CN (demo)"]],
        final: "Dossier de riesgo listo para el comité (simulado)" },
      ag: [["Estructura", "Ordena la operación", "Factura, orden, BL", "Operación estructurada en 6 campos", "Lectura"],
        ["Exposición", "Mide exposición cambiaria", "Monto y plazo", "Exposición: USD 180,000 a 90 días", "Cálculo"],
        ["Escenarios", "Corre Monte Carlo", "Tipo de cambio de referencia", "VaR 95%: $412,000 MXN (simulado)", "Cálculo"],
        ["Documentos", "Verifica consistencia", "Documentos", "Montos y fechas consistentes", "Lectura"],
        ["Dossier", "Redacta el dossier", "Resultados", "Dossier de riesgo de 4 páginas", "Escritura en borrador"]],
      validador: "Montos y fechas se concilian con los documentos fuente", gate: "El comité de riesgo aprueba el dossier",
      eco: { arpa: 2500, cac: 15000, margen: 0.72, churn: 0.02, lp: 0.2, pc: 0.3, c12: 6, c24: 20 } },

    { id: "07", key: "tensor", nombre: "Tensor Intelligence", marca: "Digital Asset Factor Research", capa: "BITINVESTMENT", quant: true,
      cat: "Investigación de factores en activos digitales", repo: "Tensor-Bitinvestment", rama: "main", urls: ["https://tensor-bitinvestment.vercel.app"],
      tagline: "Encuentra estructura multivariable en activos digitales con validación fuera de muestra. Sin prometer alpha.",
      problema: "Los equipos de research miden activos digitales con indicadores sueltos que no separan factores ni regímenes.",
      solucion: "Factores tensoriales (CP / Tucker), regímenes y validación fuera de muestra con costos.",
      icp: "Fondo cuantitativo de activos digitales o research desk", comprador: "Head of research",
      unidad: "Research license / suscripción de analítica", tam: 600, geo: "Global, en inglés y español",
      alternativas: "Notebooks internos, proveedores de datos con analítica básica",
      competidores: "Plataformas de datos on-chain, proveedores de factores cuantitativos",
      integraciones: "Datos de mercado con licencia, exportación Parquet", datos: "Demo con simulador determinista; datos reales solo con licencia",
      cambio: "Biblioteca de factores y validaciones del cliente",
      fm: { idea: "Encontrar estructura multivariable en datos de activos digitales", producto: "Factores tensoriales, regímenes y validación OOS",
        dist: "Fondos cuantitativos y equipos de research", ingresos: "Research license / analytics subscription", contratacion: "Quant researcher / data engineer",
        fundraising: "Datos, compute, validación independiente y seguridad", pmf: "Usuarios institucionales renuevan por utilidad de investigación",
        escala: "Activos, venues y datasets", canal2: "Proveedores de datos (propuesta)", canal3: "Notas de research abiertas", canal4: "API de factores",
        metricas: ["OOS stability", "Turnover", "Net-of-cost performance", "Retention"], retencion: "Licencias de research renovadas" },
      phone: { app: "Tensor Intelligence", campos: [["Universo", "20 activos (sintético)"], ["Ventana", "2 años"], ["Variables", "Retorno, volumen, funding"], ["Validación", "Walk-forward"]],
        final: "Reporte de factores con validación OOS (simulado)" },
      ag: [["Universo", "Registra procedencia de datos", "Lista de activos", "20 activos · fuente sintética declarada", "Lectura"],
        ["Tensor", "Construye el tensor", "Series", "Tensor 20 × 6 × 730 × 3", "Cálculo"],
        ["Factores", "Descompone con CP / Tucker", "Tensor", "Rango 4: 61% de varianza (simulado)", "Cálculo"],
        ["Regímenes", "Detecta régimen actual", "Factores", "Régimen de riesgo alto (p = 0.72)", "Cálculo"],
        ["Validación", "Prueba fuera de muestra", "Factores", "Estabilidad OOS 0.68 (simulado)", "Cálculo"]],
      validador: "Walk-forward fuera de muestra con costos antes de publicar", gate: "El research lead aprueba publicar el reporte",
      eco: { arpa: 3000, cac: 20000, margen: 0.8, churn: 0.02, lp: 0.2, pc: 0.3, c12: 4, c24: 12 } },

    { id: "08", key: "alfa", nombre: "Alfa", marca: "13 Quantitative Engines", capa: "BITINVESTMENT", quant: true,
      cat: "Motores cuantitativos licenciables", repo: "PayMexAlfa", rama: "main", urls: ["https://paymexalfa.vercel.app"],
      tagline: "Trece motores especializados y medibles, con risk gate y custodia cero.",
      problema: "Las mesas no pueden adoptar un motor nuevo sin probarlo contra su ruta actual con el mismo dataset.",
      solucion: "Selección del motor, benchmark contra la ruta actual, resultado y risk gate antes de cualquier piloto.",
      icp: "Desk, broker o fondo con equipo de tecnología de ejecución", comprador: "CTO de trading",
      unidad: "Licencia por motor o plataforma", tam: 300, geo: "México y LatAm",
      alternativas: "Desarrollo interno, proveedores de algoritmos del broker",
      competidores: "Proveedores de algoritmos de ejecución, librerías cuantitativas comerciales",
      integraciones: "Sandbox FIX, datos del cliente, exportación de resultados", datos: "Datos del cliente en su entorno; demo sintética",
      cambio: "Motores configurados y benchmarks históricos", enterprise: true,
      fm: { idea: "Empaquetar motores especializados y medibles", producto: "Selección, benchmark, resultado y risk gate",
        dist: "Desks, brokers, fondos y equipos de tecnología", ingresos: "Licencia por motor / plataforma", contratacion: "Quant systems engineer",
        fundraising: "Benchmarks, conectores y fiabilidad", pmf: "Motores adoptados en workflows reales y renovados", escala: "Licencias por engine y enterprise",
        canal2: "Integradores de trading (propuesta)", canal3: "Benchmarks publicados", canal4: "Catálogo de motores por API",
        metricas: ["Benchmark improvement", "Latency", "Reliability", "Conversion to license"], retencion: "Motores que siguen en producción del cliente al año" },
      phone: { app: "Alfa Engines", campos: [["Mesa", "Desk de FX (demo)"], ["Motor", "Ejecución adaptativa"], ["Dataset", "30 días sintéticos"], ["Custodia", "Cero"]],
        final: "Resultado del benchmark listo para decidir piloto (simulado)" },
      ag: [["Selector", "Elige el motor adecuado", "Perfil de la mesa", "Motor 07 · ejecución adaptativa", "Lectura"],
        ["Benchmark", "Compara contra la ruta actual", "Dataset", "Mejora de 0.8 bps (simulado)", "Sandbox"],
        ["Latencia", "Mide tiempos", "Ejecución", "~35 µs vs ~15 ms ruta actual (simulado)", "Medición"],
        ["Risk gate", "Revisa límites", "Resultados", "Dentro de límites de exposición", "Cálculo"],
        ["Resultado", "Resume para la mesa", "Todo lo anterior", "Resumen de 1 página con supuestos", "Escritura en borrador"]],
      validador: "Mismo dataset para el motor y la ruta actual", gate: "El CTO aprueba iniciar un piloto sin custodia",
      eco: { arpa: 5000, cac: 35000, margen: 0.78, churn: 0.012, lp: 0.15, pc: 0.3, c12: 3, c24: 9 } },

    { id: "09", key: "gamma", nombre: "Gamma", marca: "Pay Mex Capital", capa: "PAY MEX",
      cat: "Workflows recurrentes del importador", repo: "PayMexGamma", rama: "main", urls: ["https://paymexgamma.vercel.app"],
      tagline: "Monetiza los workflows recurrentes del importador: perfil, viaje comercial, tesorería y cross-sell.",
      problema: "El comerciante que importa de China repite cada orden desde cero y nadie le da continuidad entre compra, pago y cobertura.",
      solucion: "Perfil del importador, viaje de cada orden, tesorería y módulos adicionales cuando el cliente los necesita.",
      icp: "Comerciante que ya importa de China; la cohorte inicial de 13 es reportada por el fundador y no está verificada",
      comprador: "Dueño del negocio", unidad: "SaaS por cuenta + servicios permitidos", tam: 25000, geo: "México → China",
      alternativas: "Agente de compras, banco tradicional, hojas de cálculo",
      competidores: "Plataformas de importación, fintechs de pagos internacionales",
      integraciones: "Proveedores de pago autorizados (propuesta), cotizador de flete",
      datos: "Datos operativos del comerciante con su permiso", cambio: "Historial de órdenes y proveedores",
      fm: { idea: "Monetizar workflows recurrentes de importadores", producto: "Perfil, trade journey, tesorería y cross-sell",
        dist: "Comunidades de importadores, outbound y partners", ingresos: "SaaS y servicios permitidos", contratacion: "B2B sales / account management",
        fundraising: "Distribución, producto y compliance", pmf: "Cohortes con repetición y expansión de cuenta", escala: "Módulos y corredores",
        canal2: "Agentes aduanales y forwarders (propuesta)", canal3: "Comunidad de importadores", canal4: "Referidos entre comerciantes",
        metricas: ["Cohort retention", "ARPA", "Attach rate", "CAC payback", "Gross profit/account"], retencion: "Comerciantes con otra orden en 60 días" },
      phone: { app: "Pay Mex Capital", campos: [["Comerciante", "Integrante de cohorte (demo)"], ["Orden", "Recurrente #4"], ["Proveedor", "Calificado"], ["Monto", "USD 22,000"]],
        final: "Orden recurrente lista con tesorería y módulo sugerido (simulado)" },
      ag: [["Perfil", "Recupera el perfil", "ID del comerciante", "Perfil: 4 órdenes en 12 meses (DEMO)", "Lectura"],
        ["Journey", "Arma la orden", "Orden anterior", "Orden #4 basada en la anterior", "Escritura en borrador"],
        ["Tesorería", "Calcula pago y fechas", "Orden", "Pago en MXN con fecha sugerida", "Cálculo"],
        ["Cross-sell", "Sugiere módulo útil", "Perfil y orden", "Sugerencia: módulo de riesgo FX", "Lectura"],
        ["Retención", "Programa el siguiente contacto", "Historial", "Recordatorio en 45 días", "Notificación"]],
      validador: "La orden respeta límites del perfil y datos del proveedor", gate: "El comerciante confirma la orden",
      eco: { arpa: 350, cac: 1500, margen: 0.75, churn: 0.035, lp: 0.3, pc: 0.45, c12: 60, c24: 220 } },

    { id: "10", key: "omega", nombre: "Omega", marca: "Pay Mex Risk", capa: "PAY MEX",
      cat: "Visibilidad de exposición cambiaria", repo: "PayMexOmega", rama: "main", urls: ["https://paymexomega.vercel.app"],
      tagline: "Da visibilidad a la exposición cambiaria de cada factura antes de pagar.",
      problema: "El CFO importador descubre su pérdida cambiaria cuando paga la factura, no cuando la recibe.",
      solucion: "Exposición por factura, escenarios, VaR / CVaR y reporte comparativo de estrategias, sin ejecutar coberturas.",
      icp: "CFO de importadora con facturas en USD o CNY a 30–90 días", comprador: "CFO o tesorero",
      unidad: "SaaS por cuenta / análisis", tam: 12000, geo: "México; corredores USD y CNY",
      alternativas: "Cotizaciones del banco, hoja de cálculo, no hacer nada",
      competidores: "Herramientas de tesorería, mesas de cambio de bancos",
      integraciones: "Carga de facturas, tipo de cambio de referencia, exportación PDF",
      datos: "Facturas del cliente; insumos de mercado marcados como estimados", cambio: "Historial de exposiciones y decisiones",
      fm: { idea: "Dar visibilidad a la exposición cambiaria", producto: "Invoice exposure, escenarios, VaR/CVaR y reporte",
        dist: "CFOs, tesorería y proveedores autorizados", ingresos: "SaaS por cuenta / análisis", contratacion: "Treasury/risk specialist",
        fundraising: "Datos, calibración, seguridad y canal", pmf: "Uso recurrente en decisiones y renovaciones", escala: "Divisas, plazos y ERP",
        canal2: "Proveedores de cobertura autorizados (propuesta)", canal3: "Calculadora pública de exposición", canal4: "Conector de ERP",
        metricas: ["Model calibration", "Forecast error", "Adoption", "Paid conversion"], retencion: "Facturas analizadas por cuenta cada mes" },
      phone: { app: "Pay Mex Risk", campos: [["Factura", "#EX-2026-89"], ["Monto", "USD 250,000"], ["Plazo", "60 días"], ["Corredor", "México–China"]],
        final: "Reporte de exposición con 5 estrategias comparadas (simulado)" },
      ag: [["Factura", "Lee la factura", "PDF o XML", "USD 250,000 · vence en 60 días", "Lectura"],
        ["Exposición", "Mide la exposición", "Factura y spot", "Exposición: $4.75M MXN", "Cálculo"],
        ["Escenarios", "Calcula VaR y CVaR", "Volatilidad estimada", "CVaR 95%: $312,000 MXN (simulado)", "Cálculo"],
        ["Estrategias", "Compara 5 estrategias", "Escenarios", "Collar costo cero reduce CVaR 41% (simulado)", "Cálculo"],
        ["Reporte", "Prepara el reporte", "Resultados", "Reporte para el CFO", "Escritura en borrador"]],
      validador: "La calibración se revisa contra el histórico antes del reporte", gate: "El CFO decide; Pay Mex no ejecuta coberturas",
      eco: { arpa: 600, cac: 3500, margen: 0.8, churn: 0.025, lp: 0.25, pc: 0.4, c12: 30, c24: 110 } },

    { id: "11", key: "safe", nombre: "Safe", marca: "Cargo & FX Risk Intelligence", capa: "PAY MEX",
      cat: "Expediente de carga y riesgo", repo: "PayMexSafe", rama: "main", urls: ["https://paymex-safe.vercel.app"],
      tagline: "Estructura el expediente de carga y sus riesgos. No emite pólizas ni asume riesgo asegurador.",
      problema: "El importador arma su expediente de carga incompleto y pide cotizaciones de seguro sin datos comparables.",
      solucion: "Expediente, checklist, escenarios de tipo de cambio y de carga, y entrega ordenada a un broker autorizado.",
      icp: "Importador o agente de carga que mueve contenedores desde Asia", comprador: "Gerente de logística o comercio exterior",
      unidad: "SaaS por expediente / licencia", tam: 15000, geo: "Puertos de Manzanillo, Lázaro Cárdenas y Veracruz",
      alternativas: "Correo con el broker, carpetas compartidas, Excel",
      competidores: "Plataformas de visibilidad logística, brokers de seguro digitales",
      integraciones: "Documentos de embarque, broker autorizado (propuesta), Incoterms 2020",
      datos: "Documentos del importador", cambio: "Plantillas de expediente y historial",
      fm: { idea: "Estructurar expediente de carga y riesgos relacionados", producto: "Shipment file, checklist, escenarios y partner handoff",
        dist: "Importadores, logística y brokers autorizados", ingresos: "SaaS por expediente / licencia", contratacion: "Logistics operations / partnerships",
        fundraising: "Integraciones, seguridad y validación", pmf: "Expedientes recurrentes y reducción de tiempos demostrable", escala: "Rutas, tipos de carga y partners",
        canal2: "Brokers de seguro autorizados (propuesta)", canal3: "Checklist público de expediente", canal4: "Integración con forwarders",
        metricas: ["Completeness", "Quote turnaround", "Partner conversion", "Renewal"], retencion: "Expedientes nuevos por cuenta cada mes" },
      phone: { app: "Pay Mex Safe", campos: [["Expediente", "EXP-DEMO-0001"], ["Ruta", "Shenzhen → Manzanillo"], ["Valor", "USD 64,000"], ["Incoterm", "FOB"]],
        final: "Expediente completo listo para el broker autorizado (simulado)" },
      ag: [["Expediente", "Abre el expediente", "Datos del embarque", "EXP-DEMO-0001 creado", "Escritura en borrador"],
        ["Checklist", "Revisa documentos", "BL, factura, packing list", "9 de 10 documentos · falta certificado", "Lectura"],
        ["FX", "Escenarios de tipo de cambio", "Valor y plazo", "VaR 99%: $96,000 MXN (simulado)", "Cálculo"],
        ["Carga", "Escenarios de pérdida de carga", "Ruta y mercancía", "Pérdida esperada: 0.4% (supuesto)", "Cálculo"],
        ["Handoff", "Prepara entrega al broker", "Expediente", "Paquete listo · Safe no emite pólizas", "Escritura en borrador"]],
      validador: "El expediente no sale sin documentos obligatorios completos", gate: "El importador aprueba enviar al broker autorizado",
      eco: { arpa: 500, cac: 2500, margen: 0.75, churn: 0.03, lp: 0.25, pc: 0.4, c12: 35, c24: 120 } },

    { id: "12", key: "appaymex", nombre: "Appaymex", marca: "Importer Mobile Companion", capa: "PAY MEX",
      cat: "App móvil del importador", repo: "Appaymex", rama: "main", urls: ["https://appaymex.vercel.app"],
      tagline: "Seguimiento simple de cada importación en el teléfono.",
      problema: "El comerciante pequeño no sabe dónde está su pedido ni qué documento falta hasta que es tarde para la temporada.",
      solucion: "Una app con pedidos, documentos, estados, alertas y soporte.",
      icp: "Comerciante pequeño que importa para la temporada (24 de diciembre)", comprador: "El propio comerciante",
      unidad: "Suscripción mensual / workflow fee permitido", tam: 120000, geo: "México",
      alternativas: "WhatsApp con el agente, llamadas, hojas de cálculo",
      competidores: "Apps de forwarders, apps bancarias genéricas",
      integraciones: "Estados del forwarder (propuesta), notificaciones", datos: "Datos del pedido del usuario", cambio: "Historial de pedidos y documentos",
      fm: { idea: "Hacer simple el seguimiento de la importación", producto: "App de pedidos, documentos, estados y soporte",
        dist: "Comunidades de comerciantes, referidos y onboarding", ingresos: "Suscripción / workflow fee permitido", contratacion: "Growth / product support",
        fundraising: "Mobile UX, integraciones y distribución", pmf: "WAU/MAU, repetición y pago", escala: "Usuarios, categorías y partners",
        canal2: "Forwarders que regalan la app a sus clientes (propuesta)", canal3: "Contenido corto para comerciantes", canal4: "Tiendas de apps",
        metricas: ["Activation", "Weekly retention", "Repeat orders", "CAC", "Support cost"], retencion: "Usuarios activos cada semana" },
      phone: { app: "Appaymex", campos: [["Pedido", "Juguetes de temporada"], ["Origen", "China"], ["Llegada objetivo", "10 dic 2026"], ["Estado", "En tránsito"]],
        final: "Pedido al día y alerta programada (simulado)" },
      ag: [["Pedido", "Recupera el pedido", "ID del pedido", "Pedido #118 · 3 bultos", "Lectura"],
        ["Documentos", "Revisa documentos", "Pedido", "Falta factura comercial firmada", "Lectura"],
        ["Logística", "Estima llegada", "Estado del forwarder", "ETA 8 de diciembre (DEMO)", "Lectura"],
        ["Alertas", "Programa avisos", "ETA y documentos", "Aviso si falta documento en 48 h", "Notificación"],
        ["Soporte", "Prepara respuesta", "Pregunta del usuario", "Respuesta sugerida con próximos pasos", "Escritura en borrador"]],
      validador: "Las fechas se confirman con el forwarder antes de avisar", gate: "El usuario confirma cualquier acción",
      eco: { arpa: 25, cac: 60, margen: 0.8, churn: 0.06, lp: 0.4, pc: 0.5, c12: 1500, c24: 6000 } },

    { id: "13A", key: "fx-shield", nombre: "FX Shield", marca: "Currency Exposure Lab", capa: "PAY MEX",
      cat: "Laboratorio de exposición cambiaria", repo: "PayMexTriple", rama: "main", urls: ["https://paymex-fx-shield.vercel.app"],
      tagline: "Compara escenarios de tipo de cambio antes de cada pago relevante.",
      problema: "El importador no compara alternativas de cobertura porque no entiende sus escenarios.",
      solucion: "Exposición, vencimientos, escenarios Monte Carlo y alternativas explicadas, con dossier.",
      icp: "CFO o dueño de importadora con pagos en USD", comprador: "CFO", unidad: "SaaS / risk dossier", tam: 12000, geo: "México",
      alternativas: "Cotización del banco, intuición", competidores: "Herramientas de tesorería, mesas de cambio",
      integraciones: "Tipo de cambio de referencia, exportación de dossier", datos: "Exposiciones del cliente", cambio: "Historial de exposiciones",
      fm: { idea: "Comparar escenarios de tipo de cambio", producto: "Exposición, vencimiento, escenarios y alternativas",
        dist: "CFOs, importadores y proveedores FX autorizados", ingresos: "SaaS / risk dossier", contratacion: "FX/risk analyst",
        fundraising: "Data quality, calibration y enterprise sales", pmf: "Uso recurrente antes de pagos relevantes", escala: "Monedas y cuentas",
        canal2: "Proveedores FX autorizados (propuesta)", canal3: "Simulador público", canal4: "Conector bancario",
        metricas: ["Active exposures", "Decision adoption", "Renewal", "CAC payback"], retencion: "Exposiciones activas por cuenta" },
      phone: { app: "FX Shield", campos: [["Pago", "USD 90,000"], ["Vence", "45 días"], ["Spot", "Referencia (estimado)"], ["Política", "Cubrir 50%"]],
        final: "Dossier con alternativas explicadas (simulado)" },
      ag: [["Exposición", "Registra la exposición", "Pago y fecha", "USD 90,000 a 45 días", "Escritura en borrador"],
        ["Vencimientos", "Ordena vencimientos", "Pagos", "3 pagos en el trimestre", "Lectura"],
        ["Escenarios", "Monte Carlo con Markov", "Volatilidad estimada", "Rango 90%: 17.9–19.6 MXN/USD (simulado)", "Cálculo"],
        ["Alternativas", "Explica forward y opción", "Escenarios", "Forward fija costo; opción limita pérdida", "Lectura"],
        ["Dossier", "Resume la decisión", "Todo lo anterior", "Dossier de 2 páginas", "Escritura en borrador"]],
      validador: "Los escenarios usan insumos marcados como estimados", gate: "El CFO decide con un proveedor FX autorizado",
      eco: { arpa: 400, cac: 2500, margen: 0.8, churn: 0.025, lp: 0.25, pc: 0.4, c12: 40, c24: 140 } },

    { id: "13B", key: "risk-treasury", nombre: "Risk & Treasury", marca: "Liquidity Control", capa: "PAY MEX",
      cat: "Control de liquidez", repo: "PayMexTriple", rama: "main", urls: ["https://paymex-risk-treasury.vercel.app"],
      tagline: "Reduce puntos ciegos de caja y vencimientos.",
      problema: "La PyME descubre faltantes de caja tarde porque vencimientos y cobros viven en sistemas distintos.",
      solucion: "Posición de caja, calendario de vencimientos, conciliación y alertas tempranas.",
      icp: "Empresa con varias cuentas bancarias y pagos al exterior", comprador: "CFO o contador", unidad: "SaaS por empresa / integración", tam: 20000, geo: "México",
      alternativas: "Hoja de cálculo diaria", competidores: "Software de tesorería, módulos de ERP",
      integraciones: "Estados de cuenta por archivo, ERP por conector", datos: "Movimientos del cliente", cambio: "Reglas de conciliación",
      fm: { idea: "Reducir puntos ciegos de caja y vencimientos", producto: "Cash position, calendario, conciliación y alertas",
        dist: "CFOs, contadores y ERP partners", ingresos: "SaaS por empresa / integración", contratacion: "Implementation specialist",
        fundraising: "Conectores y seguridad", pmf: "Uso semanal, conciliación recurrente y renovación", escala: "Cuentas, ERP y módulos",
        canal2: "Partners de ERP (propuesta)", canal3: "Plantillas de flujo de caja", canal4: "Marketplace del ERP",
        metricas: ["Forecast error", "Overdue rate", "Reconciliation time", "Net retention"], retencion: "Empresas que concilian cada semana" },
      phone: { app: "Risk & Treasury", campos: [["Cuentas", "4 bancos"], ["Saldo", "$2.1M MXN"], ["Vencimientos", "11 este mes"], ["Moneda", "MXN / USD"]],
        final: "Alerta de caja y plan de pagos listo (simulado)" },
      ag: [["Caja", "Consolida saldos", "Estados de cuenta", "Saldo consolidado: $2.1M MXN", "Lectura"],
        ["Calendario", "Ordena vencimientos", "Facturas", "11 vencimientos · 2 en USD", "Lectura"],
        ["Conciliación", "Cruza movimientos", "Movimientos", "96% conciliado", "Lectura"],
        ["Pronóstico", "Proyecta caja", "Todo lo anterior", "Faltante posible el día 22", "Cálculo"],
        ["Alertas", "Avisa a tiempo", "Pronóstico", "Alerta: mover pago USD al día 24", "Notificación"]],
      validador: "La conciliación debe superar 95% antes de pronosticar", gate: "El CFO aprueba mover pagos",
      eco: { arpa: 550, cac: 3000, margen: 0.8, churn: 0.02, lp: 0.25, pc: 0.4, c12: 35, c24: 120 } },

    { id: "13C", key: "dynamic", nombre: "Dynamic", marca: "Governed Agent Orchestration", capa: "KIILONOVA",
      cat: "Orquestación de agentes con gobernanza", repo: "PayMexTriple", rama: "main", urls: ["https://paymex-dynamic.vercel.app"],
      tagline: "Automatiza workflows con agentes sujetos a permisos, validación, aprobación y bitácora.",
      problema: "Las empresas no confían en agentes que actúan sin permisos, sin evaluación y sin forma de revertir.",
      solucion: "Workflow builder, agentes con permisos, validación independiente, aprobación humana, bitácora y rollback.",
      icp: "Empresa con procesos repetitivos y datos fragmentados (cuentas por pagar, compras)", comprador: "COO o director de operaciones",
      unidad: "SaaS por workflow / licencia enterprise", tam: 3000, geo: "México; luego LatAm", enterprise: true,
      alternativas: "RPA, scripts internos, operación manual", competidores: "Plataformas de RPA, frameworks de agentes, iPaaS",
      integraciones: "Correo, ERP, almacenamiento de documentos", datos: "Datos del cliente con acceso mínimo", cambio: "Workflows, evaluaciones y bitácora",
      fm: { idea: "Automatizar workflows con agentes sujetos a permisos", producto: "Workflow builder, agentes, validación, aprobación y audit log",
        dist: "Empresas con procesos repetitivos y datos fragmentados", ingresos: "SaaS por workflow / enterprise license", contratacion: "Solutions engineer / AI reliability",
        fundraising: "Sandbox, evals, seguridad, conectores y ventas", pmf: "Workflows completados con costo y tasa de error controlados", escala: "Plantillas verticales y despliegues empresariales",
        canal2: "Integradores de ERP (propuesta)", canal3: "Plantillas abiertas de workflows", canal4: "Marketplace de agentes",
        metricas: ["Successful task rate", "Exception rate", "Cost/workflow", "Override rate"], retencion: "Workflows activos por cuenta" },
      phone: { app: "Dynamic", campos: [["Workflow", "Cuentas por pagar"], ["Entrada", "12 facturas"], ["Permisos", "Lectura + borrador"], ["Modo", "Sandbox"]],
        final: "Workflow completado con bitácora y rollback disponible (simulado)" },
      ag: [["Planificador", "Divide la tarea", "Workflow", "Plan de 4 pasos", "Lectura"],
        ["Extracción", "Lee las facturas", "PDF y XML", "12 facturas extraídas", "Lectura"],
        ["Reglas", "Aplica políticas", "Datos y políticas", "2 excepciones por monto", "Lectura"],
        ["Acción", "Prepara pagos", "Facturas válidas", "10 pagos en borrador, sin ejecutar", "Escritura en borrador"],
        ["Evaluación", "Mide calidad", "Resultados", "Éxito 10/12 · 2 excepciones a humano", "Cálculo"]],
      validador: "Un validador independiente revisa cada salida contra la política", gate: "Un humano aprueba excepciones y pagos",
      eco: { arpa: 2500, cac: 12000, margen: 0.7, churn: 0.015, lp: 0.2, pc: 0.35, c12: 8, c24: 30 } },

    { id: "14", key: "user", nombre: "Pay Mex User", marca: "Buyer Decision App", capa: "PAY MEX",
      cat: "App de decisión de compra", repo: "Usuario-Pay-Mex", rama: "main", urls: ["https://pay-mex-user.vercel.app"],
      tagline: "El comprador ve el costo total antes de decidir.",
      problema: "El comprador decide sin ver el costo puesto en su estado y paga sorpresas de flete, arancel e IVA.",
      solucion: "Producto, proveedor, costo puesto por estado y una recomendación clara antes de pagar.",
      icp: "Comprador o revendedor que importa por lote pequeño", comprador: "El propio comprador", unidad: "Suscripción o fee transparente permitido", tam: 300000, geo: "México (32 estados)",
      alternativas: "Marketplaces con costo incompleto, cotizar a mano", competidores: "Marketplaces, calculadoras de importación",
      integraciones: "Catálogo DEMO, tipo de cambio supuesto, Supabase (pendiente de configurar)", datos: "Decisiones del usuario con su permiso", cambio: "Cotizaciones guardadas",
      fm: { idea: "Que el comprador vea el costo total antes de decidir", producto: "Producto, proveedor, landed cost y decisión",
        dist: "Compradores, comunidades y referidos", ingresos: "Suscripción o fee transparente permitido", contratacion: "Growth / buyer success",
        fundraising: "Catálogo, integración y adquisición", pmf: "Repetición de cotizaciones y órdenes", escala: "Categorías y compradores",
        canal2: "Comunidades de revendedores (propuesta)", canal3: "Contenido de costo puesto", canal4: "Referidos",
        metricas: ["Quote-to-order", "Repeat purchase", "Gross profit/buyer", "CAC"], retencion: "Compradores con otra cotización en 30 días" },
      phone: { app: "Pay Mex", campos: [["Producto", "Sudadera térmica"], ["Cantidad", "300 piezas"], ["Estado", "Chihuahua"], ["Proveedor", "Calificado (DEMO)"]],
        final: "Recomendación: COMPRAR · costo puesto visible (simulado)" },
      ag: [["Producto", "Recupera ficha", "SKU", "Sudadera térmica · tendencia alta (DEMO)", "Lectura"],
        ["Proveedor", "Elige proveedor", "SKU", "Proveedor calificado 4.6/5 (DEMO)", "Lectura"],
        ["Costo puesto", "Calcula al estado", "Precio, flete, IGI, DTA, IVA", "$212 MXN por pieza puesta en Chihuahua", "Cálculo"],
        ["Recomendación", "Decide", "Costo y tendencia", "COMPRAR · margen estimado 38%", "Cálculo"],
        ["Pedido", "Prepara pedido", "Decisión", "Pedido listo; no se compra sin autorización", "Escritura en borrador"]],
      validador: "El costo puesto se recalcula con las tasas vigentes del catálogo", gate: "Ninguna compra ocurre sin autorización explícita del usuario",
      eco: { arpa: 12, cac: 18, margen: 0.75, churn: 0.08, lp: 0.4, pc: 0.5, c12: 3000, c24: 12000 } },

    { id: "15", key: "vc", nombre: "Pay Mex VC", marca: "Sourcing & Deal Intelligence", capa: "KIILONOVA",
      cat: "Inteligencia de sourcing y deals", repo: "PayMexVC", rama: "main", urls: ["https://paymex-vc.vercel.app"],
      tagline: "Convierte oportunidades en decisiones documentadas.",
      problema: "Los equipos de sourcing deciden con evidencia dispersa y sin costo puesto ni memo comparable.",
      solucion: "Radar de oportunidades, dossier con evidencia, costo puesto y memo para el comité.",
      icp: "Equipos de sourcing, fondos y compradores estratégicos", comprador: "Head of sourcing o socio del fondo",
      unidad: "Licencia institucional", tam: 800, geo: "México y LatAm", enterprise: true,
      alternativas: "Notas en documentos, CRM genérico", competidores: "Plataformas de deal flow, analítica de mercado",
      integraciones: "CRM, almacenamiento de documentos", datos: "Datos de demostración; fuentes reales solo con licencia", cambio: "Memos y dossiers históricos",
      fm: { idea: "Convertir oportunidades en decisiones documentadas", producto: "Opportunity radar, dossier, costo y memo",
        dist: "Sourcing teams, fondos y compradores estratégicos", ingresos: "Licencia institucional", contratacion: "Enterprise sales / research analyst",
        fundraising: "Integraciones, data quality y distribución", pmf: "Uso recurrente en comités y renovaciones", escala: "Equipos, sectores y regiones",
        canal2: "Consultoras de sourcing (propuesta)", canal3: "Memos públicos de ejemplo", canal4: "Integración con CRM",
        metricas: ["Time-to-diligence", "Dossier completion", "Pilot conversion", "Renewal"], retencion: "Comités que usan el memo cada mes" },
      phone: { app: "Pay Mex VC", campos: [["Oportunidad", "Botella térmica 1 L"], ["Evidencia", "Creadores y demanda (DEMO)"], ["Costo puesto", "Por calcular"], ["Decisión", "Pendiente"]],
        final: "Memo listo para el comité (simulado)" },
      ag: [["Radar", "Detecta la oportunidad", "Señales", "Oportunidad con score 78/100 (DEMO)", "Lectura"],
        ["Evidencia", "Adjunta evidencia", "Fuentes", "6 evidencias con fuente", "Lectura"],
        ["Costo puesto", "Calcula costo en México", "FOB, flete, IGI, DTA, IVA", "$96 MXN por unidad (DEMO)", "Cálculo"],
        ["Memo", "Redacta el memo", "Todo lo anterior", "Memo de 1 página con riesgos", "Escritura en borrador"],
        ["Comité", "Prepara decisión", "Memo", "Opciones: participar, lote piloto, no participar", "Lectura"]],
      validador: "Cada afirmación del memo apunta a una evidencia", gate: "El comité decide",
      eco: { arpa: 3500, cac: 18000, margen: 0.8, churn: 0.015, lp: 0.2, pc: 0.35, c12: 5, c24: 16 } },

    { id: "16", key: "btc", nombre: "Pay Mex BTC", marca: "Digital Value Rails Sandbox", capa: "PAY MEX", regulado: true,
      cat: "Sandbox de rieles de liquidación digital", repo: "PayMexBTC", rama: "main", urls: ["https://paymexbtc.vercel.app"],
      tagline: "Modela costos y riesgos de rieles de liquidación digital. No custodia ni mueve activos.",
      problema: "Fintechs no pueden comparar el costo y el riesgo de un riel con activo digital contra la transferencia tradicional antes de invertir.",
      solucion: "Simulador de MXN, activo digital, FX, comisiones, liquidez y estado, con motores de régimen, cobertura y oráculo.",
      icp: "Fintechs y proveedores de pagos autorizados", comprador: "Head of payments o de producto", unidad: "Software e integración", tam: 150, geo: "México ⇄ Hong Kong",
      alternativas: "Transferencia internacional tradicional, análisis interno", competidores: "Proveedores de infraestructura de pagos, simuladores internos",
      integraciones: "Precio público de referencia (agregador), todo lo demás simulado", datos: "Supuestos editables, no métricas observadas", cambio: "Modelos calibrados y escenarios",
      enterprise: true,
      fm: { idea: "Modelar costos y riesgos de rieles de liquidación digital", producto: "Simulador MXN, activo digital, FX, fees, liquidez y estado",
        dist: "Fintechs y proveedores autorizados", ingresos: "Software e integración", contratacion: "Compliance/product integration",
        fundraising: "Seguridad, integraciones con partners, investigación de liquidez y riesgo", pmf: "Pilotos autorizados que se convierten en contratos",
        escala: "Rieles y corredores", canal2: "Proveedores de pago autorizados (propuesta)", canal3: "Notas técnicas de costo por riel", canal4: "API del simulador",
        metricas: ["Quote acceptance", "Cost vs benchmark", "Completion", "Repeat use"], retencion: "Simulaciones por partner cada mes" },
      phone: { app: "PayMexBTC Sandbox", campos: [["Monto", "$500,000 MXN"], ["Destino", "HKD vía FPS (simulado)"], ["Riel", "Activo digital (simulado)"], ["Modo", "Sandbox"]],
        final: "Comparativo de costo y riesgo listo; sin movimiento real (simulado)" },
      ag: [["Cotización", "Cotiza MXN", "Monto", "Cotización indicativa (simulado)", "Cálculo"],
        ["Ruta", "Simula el riel digital", "Cotización", "Ruta simulada en 7 pasos", "Sandbox"],
        ["FX y fees", "Suma costos", "Ruta", "Costo total 0.9% vs 2.4% referencia (simulado)", "Cálculo"],
        ["Liquidez", "Revisa liquidez simulada", "Monto", "Liquidez suficiente en el escenario", "Cálculo"],
        ["Estado", "Muestra el estado", "Ruta", "Estado: simulado completado", "Lectura"]],
      validador: "El oráculo frena la cotización si las fuentes divergen", gate: "Compliance aprueba; no hay custodia ni movimiento real",
      eco: { arpa: 4000, cac: 25000, margen: 0.7, churn: 0.015, lp: 0.15, pc: 0.3, c12: 2, c24: 6 } },

    { id: "17", key: "paymex", nombre: "PAYMEX", marca: "Hong Kong B2B Payment Workflow", capa: "PAY MEX", regulado: true,
      cat: "Workflow de pagos B2B a Hong Kong", repo: "Paymex", rama: "main", urls: ["https://paymex-two.vercel.app"],
      tagline: "Haz visible el costo, los documentos y el estado de cada pago a proveedores en Hong Kong.",
      problema: "El importador paga a Hong Kong sin ver el costo total ni tener el comprobante que pide aduana y SAT.",
      solucion: "Factura, cotización, checklist de compliance y seguimiento; la ejecución sería con proveedores autorizados.",
      icp: "Importador México–Hong Kong con pagos mensuales", comprador: "Tesorero o dueño", unidad: "SaaS e integración", tam: 8000, geo: "México → Hong Kong",
      alternativas: "Transferencia bancaria internacional, casas de cambio", competidores: "Fintechs de pagos internacionales, bancos",
      integraciones: "Proveedores de pago autorizados (sin contrato)", datos: "Facturas y datos de pago del cliente", cambio: "Historial de pagos ligados a factura",
      fm: { idea: "Hacer visible el costo, documentos y estado de pagos a proveedores", producto: "Invoice, quote, compliance checklist y tracking",
        dist: "Importadores México-Hong Kong y partners autorizados", ingresos: "SaaS e integración", contratacion: "Cross-border operations / partnerships",
        fundraising: "Integraciones, compliance y distribución", pmf: "Pagos repetidos gestionados por el workflow", escala: "Corredores y monedas",
        canal2: "Proveedores de pago autorizados (propuesta)", canal3: "Guía de pagos a Hong Kong", canal4: "API de comprobantes",
        metricas: ["Quote acceptance", "Completion rate", "Reconciliation", "Repeat sender"], retencion: "Importadores con otro pago en 45 días" },
      phone: { app: "PAYMEX", campos: [["Factura", "INV-HK-2291"], ["Proveedor", "Fabricante en Hong Kong"], ["Monto", "HKD 310,000"], ["Origen", "SPEI en MXN"]],
        final: "Pago listo para un proveedor autorizado, con comprobante (simulado)" },
      ag: [["Factura", "Lee la factura", "PDF", "INV-HK-2291 · HKD 310,000", "Lectura"],
        ["Cotización", "Cotiza costo total", "Monto", "Costo total visible (simulado)", "Cálculo"],
        ["Compliance", "Revisa checklist", "Datos del pago", "RFC, CLABE y propósito válidos", "Lectura"],
        ["Tracking", "Sigue el estado", "Pago", "Estado simulado en 5 pasos", "Lectura"],
        ["Conciliación", "Liga pago y factura", "Pago y factura", "Comprobante para aduana y SAT", "Escritura en borrador"]],
      validador: "El pago no avanza sin factura y checklist completos", gate: "El tesorero aprueba; ejecución solo con proveedor autorizado",
      eco: { arpa: 300, cac: 2000, margen: 0.75, churn: 0.03, lp: 0.25, pc: 0.4, c12: 40, c24: 150 } },

    { id: "18", key: "lp", nombre: "Paymex LP", marca: "Retail Swarm Control Room", capa: "KIILONOVA",
      cat: "Sala de control de operaciones retail", repo: "PaymexLP", rama: "claude/loving-dijkstra-p6qkda", urls: [],
      tagline: "Coordina pedidos, inventario, logística y excepciones en una sala de control.",
      problema: "Un retailer con muchas sucursales pierde horas resolviendo excepciones de pedidos por teléfono y correo.",
      solucion: "Sala de control de pedidos y una app móvil de excepciones con agentes que proponen y humanos que aprueban.",
      icp: "Retailer con muchas sucursales y proveedores internacionales", comprador: "Director de operaciones o cadena de suministro",
      unidad: "Enterprise SaaS / implementación", tam: 60, geo: "México", enterprise: true,
      alternativas: "Correo, llamadas, módulos del ERP", competidores: "Plataformas de visibilidad de cadena de suministro, WMS",
      integraciones: "ERP y WMS del retailer (por definir)", datos: "Datos del retailer bajo contrato", cambio: "Reglas de excepción y bitácora",
      fm: { idea: "Coordinar pedidos, inventario, logística y excepciones", producto: "Order control room y app móvil de excepciones",
        dist: "Retailers, distribuidores y operadores", ingresos: "Enterprise SaaS / implementación", contratacion: "Retail operations integration",
        fundraising: "Conectores, seguridad y ventas enterprise", pmf: "Uso diario y renovaciones por sitio", escala: "Sucursales, proveedores y cadenas",
        canal2: "Integradores de retail (propuesta)", canal3: "Casos de excepciones resueltas", canal4: "Conectores de ERP",
        metricas: ["Order cycle time", "Exception rate", "Accuracy", "Expansion revenue"], retencion: "Sitios activos que renuevan" },
      phone: { app: "Paymex LP", campos: [["Pedido", "PO-2026-91282 (demo)"], ["Sucursal", "Monterrey"], ["Proveedor", "Hong Kong"], ["Excepción", "Retraso"]],
        final: "Excepción resuelta con aprobación del gerente (simulado)" },
      ag: [["Pedidos", "Detecta el pedido", "ERP", "PO con 38 piezas", "Lectura"],
        ["Inventario", "Revisa stock", "Inventario", "Stock bajo en Monterrey", "Lectura"],
        ["Logística", "Revisa embarque", "Forwarder", "Retraso de 4 días", "Lectura"],
        ["Excepciones", "Propone solución", "Todo lo anterior", "Reasignar desde Saltillo", "Escritura en borrador"],
        ["App móvil", "Avisa al gerente", "Propuesta", "Notificación con botón de aprobación", "Notificación"]],
      validador: "La reasignación respeta stock mínimo de la sucursal origen", gate: "El gerente aprueba la reasignación",
      eco: { arpa: 8000, cac: 60000, margen: 0.7, churn: 0.01, lp: 0.15, pc: 0.3, c12: 1, c24: 4 } },

    { id: "19", key: "paymex3", nombre: "PAYMEX3", marca: "Master Data & Logistics Intelligence", capa: "KIILONOVA",
      cat: "Calidad de datos maestros para logística", repo: "paymex3", rama: "claude/exciting-carson-yer7hc", urls: [],
      tagline: "Corrige los datos maestros antes de que causen errores operativos.",
      problema: "Datos maestros inconsistentes provocan errores logísticos, como asignar una lavadora a una motocicleta.",
      solucion: "Resolución de entidades, validación, propuesta de cambio, aprobación humana, versionado y rollback.",
      icp: "Equipos de datos de ERP en retailers y operadores logísticos", comprador: "Director de datos o de operaciones",
      unidad: "SaaS por volumen / licencia enterprise", tam: 200, geo: "México", enterprise: true,
      alternativas: "Limpieza manual, scripts, consultoras de datos", competidores: "Plataformas de calidad de datos y MDM",
      integraciones: "ERP, API de logística", datos: "Registros del cliente con acceso mínimo", cambio: "Reglas, versiones y bitácora",
      fm: { idea: "Corregir master data antes de que cause errores operativos", producto: "Entity resolution, validación, propuesta de cambio y audit trail",
        dist: "ERP/data teams, retailers y logística", ingresos: "SaaS por volumen / licencia enterprise", contratacion: "Data quality engineer / implementation",
        fundraising: "Conectores, gobernanza y seguridad", pmf: "Registros procesados recurrentemente con reducción de errores demostrada", escala: "Dominios, sistemas y unidades de negocio",
        canal2: "Integradores de ERP (propuesta)", canal3: "Diagnóstico gratuito de datos", canal4: "Conectores de ERP",
        metricas: ["Duplicate rate", "Error rate", "Cost/record", "Retention"], retencion: "Registros procesados por cuenta cada mes" },
      phone: { app: "PAYMEX3", campos: [["Dominio", "Productos y vehículos"], ["Registros", "48,000"], ["Endpoint", "/v1/logistics/assign"], ["Modo", "Propuesta"]],
        final: "Cambio aprobado, versionado y con rollback (simulado)" },
      ag: [["Perfilado", "Perfila los datos", "Registros", "3.2% con dimensiones faltantes", "Lectura"],
        ["Entidades", "Resuelve duplicados", "Registros", "412 duplicados probables", "Lectura"],
        ["Reglas", "Valida reglas", "Catálogo", "Lavadora asignada a moto: inválido", "Lectura"],
        ["Propuesta", "Propone corrección", "Hallazgos", "Cambio v1.2.1 propuesto", "Escritura en borrador"],
        ["Auditoría", "Registra evidencia", "Cambio", "Hash y versión registrados", "Escritura en bitácora"]],
      validador: "Cada corrección se reproduce en sandbox antes de proponerse", gate: "Un data steward aprueba; hay versionado y rollback",
      eco: { arpa: 5000, cac: 40000, margen: 0.72, churn: 0.012, lp: 0.15, pc: 0.3, c12: 2, c24: 6 } },

    { id: "20", key: "paymexx", nombre: "Paymexx", marca: "Mexico-to-China Payout Sandbox", capa: "PAY MEX", regulado: true,
      cat: "Sandbox de pagos México → China", repo: "Paymexx", rama: "claude/vigilant-mendel-ffl6q9", urls: [],
      tagline: "Simplifica la cotización y el seguimiento de pagos empresariales a China. No ejecuta pagos reales.",
      problema: "Quien paga a China desde México no ve el costo total ni el estado de su pago.",
      solucion: "Monto en MXN, cotización indicativa en CNY, compliance y estado del payout, todo simulado.",
      icp: "Importadores que pagan a proveedores en China", comprador: "Tesorero o dueño", unidad: "Software e integración", tam: 30000, geo: "México → China",
      alternativas: "Transferencia bancaria, casas de cambio", competidores: "Fintechs de pagos a China, bancos",
      integraciones: "Proveedores de pago autorizados (sin contrato)", datos: "Datos del envío del cliente", cambio: "Historial de envíos",
      fm: { idea: "Simplificar la cotización y el seguimiento de pagos empresariales", producto: "Monto MXN, cotización CNY indicativa, compliance y payout status simulado",
        dist: "Importadores y payment providers autorizados", ingresos: "Software e integración", contratacion: "Cross-border product / compliance",
        fundraising: "Seguridad, partner integration y distribución", pmf: "Repetición y contratos con proveedores autorizados", escala: "Corredores y volúmenes",
        canal2: "Proveedores de pago autorizados (propuesta)", canal3: "Calculadora pública de costo total", canal4: "API de cotización",
        metricas: ["Quote acceptance", "Total cost", "Completion time", "Failed payout", "Repeat sender"], retencion: "Remitentes con otro envío en 30 días" },
      phone: { app: "Paymexx", campos: [["Monto", "$120,000 MXN"], ["Destino", "Alipay (simulado)"], ["Tasa", "Bloqueada 30 min"], ["Modo", "Sandbox"]],
        final: "Envío simulado acreditado con comprobante (simulado)" },
      ag: [["Monto", "Captura monto", "MXN", "$120,000 MXN", "Lectura"],
        ["Cotización", "Cotiza CNY indicativo", "Monto y tasa", "¥46,800 CNY indicativos (simulado)", "Cálculo"],
        ["Compliance", "Revisa KYC y AML", "Datos del remitente", "KYC simulado aprobado", "Lectura"],
        ["Ruta", "Simula el payout", "Destino", "Ruta simulada a Alipay", "Sandbox"],
        ["Estado", "Muestra el estado", "Ruta", "Acreditado (simulado)", "Lectura"]],
      validador: "Montos mayores a $150,000 MXN pasan a revisión manual", gate: "El remitente confirma; no hay pagos reales sin autorización",
      eco: { arpa: 150, cac: 900, margen: 0.7, churn: 0.04, lp: 0.3, pc: 0.4, c12: 80, c24: 300 } },
  ];

  /* ======================= ECONOMÍA (SIMULACIÓN) ======================= */
  const ESCENARIOS = {
    conservador: { arpa: 0.75, cac: 1.4, churn: 1.5, conv: 0.7, cuentas: 0.5, label: "Conservador" },
    base: { arpa: 1, cac: 1, churn: 1, conv: 1, cuentas: 1, label: "Base" },
    favorable: { arpa: 1.2, cac: 0.8, churn: 0.7, conv: 1.2, cuentas: 1.6, label: "Favorable" },
  };
  const round = (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

  /** Supuestos de un escenario: aplica multiplicadores al escenario base de la venture. */
  function supuestos(v, esc) {
    const m = ESCENARIOS[esc] || ESCENARIOS.base;
    const e = v.eco;
    return {
      arpa: round(e.arpa * m.arpa), cac: round(e.cac * m.cac), margen: e.margen, churn: round(Math.min(0.5, e.churn * m.churn), 4),
      lp: round(Math.min(0.95, e.lp * m.conv), 3), pc: round(Math.min(0.95, e.pc * m.conv), 3),
      c12: Math.max(1, Math.round(e.c12 * m.cuentas)), c24: Math.max(1, Math.round(e.c24 * m.cuentas)),
    };
  }

  /** Fórmulas del mandato. Devuelve también límites de cada fórmula. */
  function calc(s) {
    const mrr12 = s.c12 * s.arpa;
    const gpMes = s.arpa * s.margen;
    const vida = s.churn > 0 ? 1 / s.churn : Infinity; // supuesto, no churn observado
    const ltv = gpMes * vida;
    return {
      mrr12, arr12: mrr12 * 12, arr24: s.c24 * s.arpa * 12, grossProfitMes: mrr12 * s.margen, margen: s.margen,
      vidaMeses: vida, ltv, ltvCac: s.cac > 0 ? ltv / s.cac : Infinity, payback: gpMes > 0 ? s.cac / gpMes : Infinity,
      leadsPorCliente: 1 / (s.lp * s.pc), leads12: Math.ceil(s.c12 / (s.lp * s.pc)), cacTotal12: s.c12 * s.cac,
    };
  }

  /** Sensibilidad de LTV/CAC a ARPA y CAC (±20 %). */
  function sensibilidad(s) {
    const steps = [0.8, 1, 1.2];
    return steps.map((fa) => steps.map((fc) => calc({ ...s, arpa: s.arpa * fa, cac: s.cac * fc }).ltvCac));
  }

  /* ======================= MAPA DEL FUNDADOR (20 hitos) ======================= */
  const ESTADOS = ["COMPLETADO", "EN PROGRESO", "SIGUIENTE", "OBJETIVO", "BLOQUEADO"];

  function founderMap(v) {
    const f = v.fm;
    const enMain = v.rama === "main";
    const url = v.urls[0];
    const evProducto = url ? `Prototipo DEMO publicado en ${url.replace("https://", "")} (repositorio ${v.repo}, rama ${v.rama})`
      : `Código en la rama ${v.rama} de ${v.repo}, sin fusionar a main y sin URL de Vercel confirmada`;
    const ent = v.enterprise;
    const H = [
      ["IDEA", f.idea, "COMPLETADO", "README y concepto documentados en el repositorio " + v.repo, "Fundador", "Problema validado con 10 entrevistas de " + v.icp.toLowerCase(), "Tiempo del fundador", "Problema real pero sin urgencia de pago", "Agendar 10 entrevistas de descubrimiento"],
      ["PRODUCTO", f.producto, "EN PROGRESO", evProducto, "Fundador + ingeniería", "Demo end-to-end con datos sintéticos y un usuario real probándola", "Supuesto: 4–8 semanas de ingeniería", "Construir funciones que nadie usa", enMain ? "Probar la demo con 3 usuarios del ICP" : "Fusionar la rama y publicar una URL estable"],
      ["DISTRIBUCIÓN", "10 conversaciones founder-led con el ICP", "SIGUIENTE", "Pendiente: notas de llamadas con fecha y empresa", "Fundador", "10 conversaciones con " + v.comprador.toLowerCase(), "Supuesto: 20 horas del fundador", "Hablar con usuarios que no deciden la compra", "Armar lista de 50 cuentas objetivo"],
      ["DISTRIBUCIÓN", "5 demos con el comprador económico", "OBJETIVO", "Pendiente: demos agendadas y registradas", "Fundador", "5 demos con " + v.comprador.toLowerCase(), "Supuesto: 15 horas", "Demo sin problema urgente detrás", "Convertir conversaciones en demos"],
      ["DISTRIBUCIÓN", ent ? "2 pilotos pagados acotados" : "5 pilotos con uso semanal", "OBJETIVO", "Pendiente: pilotos con criterio de éxito escrito", "Fundador", "Pilotos con criterio de éxito acordado", "Supuesto: soporte del fundador", "Pilotos gratuitos que nunca convierten", "Definir criterio de éxito antes de iniciar"],
      ["DISTRIBUCIÓN", v.regulado ? "Primer contrato con proveedor autorizado y primer cliente" : "Primer contrato firmado", v.regulado ? "BLOQUEADO" : "OBJETIVO",
        v.regulado ? "Bloqueado: requiere un proveedor de pagos autorizado con contrato firmado" : "Pendiente: contrato firmado", "Fundador", "Contrato con precio y plazo", "Supuesto: asesoría legal", "Términos que no escalan", v.regulado ? "Identificar proveedores autorizados y su proceso de alta" : "Proponer contrato a 12 meses"],
      ["PRIMEROS INGRESOS RECURRENTES", f.ingresos, "OBJETIVO", "Pendiente: facturas recurrentes emitidas", "Fundador", "Referencia visual $1K ARR (objetivo ilustrativo, no ingreso actual)", "—", "Confundir pagos únicos con ARR", "Cobrar el primer mes recurrente"],
      ["PRIMERA CONTRATACIÓN", f.contratacion, "OBJETIVO", "Pendiente: pipeline que justifique la contratación", "Fundador", "Rol que libera el cuello de botella principal", "Supuesto: salario de 6 meses", "Contratar antes del pipeline", "Escribir el perfil y la métrica de éxito del rol"],
      ["FUNDRAISING", f.fundraising, "OBJETIVO", "Pendiente: data room y métricas verificables", "Fundador", "Ronda que compra un hito medible", "Editable en Mapa VC", "Levantar sin hito claro", "Preparar data room con evidencia real"],
      ["CRECIMIENTO DE INGRESOS RECURRENTES", "Más cuentas pagando cada mes", "OBJETIVO", "Pendiente: cohortes con ingresos", "Ventas", "Referencia visual $10K ARR (objetivo ilustrativo)", "—", "Crecer con descuentos insostenibles", "Medir cohortes mensuales"],
      ["AJUSTE PRODUCTO-MERCADO (PMF)", f.pmf, "OBJETIVO", "Pendiente: retención, uso repetido, pago, expansión y referencias", "Fundador + producto", f.retencion, "—", "Declarar PMF por una sola métrica", "Definir el umbral de PMF por escrito"],
      ["DISTRIBUCIÓN", f.canal2, "OBJETIVO", "Pendiente: acuerdo firmado (hoy solo propuesta)", "Partnerships", "Clientes originados por el canal", "Supuesto: comisión al partner", "Depender de un solo partner", "Listar 5 partners posibles"],
      ["DISTRIBUCIÓN", f.canal3, "OBJETIVO", "Pendiente: leads atribuibles al contenido", "Marketing", "Leads inbound por mes", "Supuesto: 10 horas por semana", "Contenido sin conversión", "Publicar 4 piezas y medir leads"],
      ["DISTRIBUCIÓN", f.canal4, "OBJETIVO", "Pendiente: canal publicado", "Producto", "Activaciones por el canal", "Supuesto: integración", "Canal sin demanda", "Validar demanda antes de integrar"],
      ["ESCALA DE INGRESOS RECURRENTES", "Ingresos recurrentes con payback sano", "OBJETIVO", "Pendiente: ARR verificado", "CEO", "Referencia visual $100K ARR (objetivo ilustrativo)", "—", "Escalar un canal con CAC creciente", "Revisar CAC y payback por canal"],
      ["CRECIMIENTO DEL EQUIPO", "Equipo por función: ventas, producto, operación", "OBJETIVO", "Pendiente", "CEO", "Equipo que sostiene el crecimiento", "Según plan de capital", "Contratar más rápido que el ingreso", "Plan de contratación ligado a ingresos"],
      ["INGRESOS EMPRESARIALES", ent ? "Contratos con varias unidades del mismo cliente" : "Primeras cuentas enterprise", "OBJETIVO", "Pendiente", "Ventas", "Contratos anuales enterprise", "Supuesto: ciclo de 3–9 meses", "Concentración en pocos clientes", "Definir paquete enterprise"],
      ["CONSEJO DIRECTIVO / GOBIERNO CORPORATIVO", "Consejo con reportes mensuales", "OBJETIVO", "Pendiente", "CEO", "Reporte mensual con métricas verificadas", "Supuesto: gobierno básico", "Decisiones sin control", "Plantilla de reporte mensual"],
      ["MÁS CONTRATACIONES", "Contratar para el siguiente cuello de botella", "OBJETIVO", "Pendiente", "CEO", "Roles cubiertos sin bajar eficiencia", "Según plan", "Burn sin crecimiento", "Revisar runway antes de contratar"],
      ["DISTRIBUCIÓN ESCALABLE", f.escala, "OBJETIVO", "Pendiente", "CEO", "Canal repetible con CAC y payback sostenibles", "—", "Expandir antes de dominar el primer mercado", "Elegir la siguiente expansión por evidencia"],
    ];
    return H.map(([etapa, titulo, estado, evidencia, responsable, metrica, coste, riesgo, accion], i) =>
      ({ n: i + 1, etapa, titulo, estado, evidencia, responsable, metrica, coste, riesgo, accion }));
  }

  /** Progreso: solo hitos COMPLETADOS cuentan. EN PROGRESO se informa aparte. */
  function progreso(hitos) {
    const hechos = hitos.filter((h) => h.estado === "COMPLETADO").length;
    return { hechos, enProgreso: hitos.filter((h) => h.estado === "EN PROGRESO").length, total: hitos.length, pct: Math.round((100 * hechos) / hitos.length) };
  }

  /** Las 12 preguntas del fundador. */
  function preguntas(v) {
    const s = supuestos(v, "base");
    const c = calc(s);
    return [
      ["¿Qué problema concreto resuelve?", v.problema],
      ["¿Quién es el primer cliente ideal?", v.icp + ". Compra: " + v.comprador + "."],
      ["¿Cuál es el producto mínimo que alguien pagaría?", v.fm.producto + "."],
      ["¿Cómo consigue sus primeros 10 clientes?", "Venta founder-led: " + v.fm.dist + ". Embudo simulado: " + Math.ceil(c.leadsPorCliente) + " leads por cliente."],
      ["¿Qué canal puede repetirse?", v.fm.canal2 + "; " + v.fm.canal3 + "."],
      ["¿Qué evidencia demuestra disposición a pagar?", "Hoy ninguna verificada. Se necesita: piloto pagado o contrato firmado con precio."],
      ["¿Qué métrica confirma retención?", v.fm.retencion + "."],
      ["¿Qué tendría que ocurrir para decir que existe PMF?", v.fm.pmf + ", con retención, uso repetido, pago, expansión y referencias demostradas."],
      ["¿Qué contratación desbloquea el siguiente cuello de botella?", v.fm.contratacion + "."],
      ["¿Qué capital se necesita, para qué y qué hito compra?", v.fm.fundraising + ". El monto es editable en Mapa VC; ninguna ronda está acordada."],
      ["¿Qué riesgos podrían matar la empresa?", riesgos(v).map((r) => r[0]).join("; ") + "."],
      ["¿Por qué un VC invertiría o un estratégico adquiriría?", "Problema y comprador claros (" + v.comprador.toLowerCase() + "), producto demostrable y hitos medibles. Ver tesis de adquisición en Mapa VC."],
    ];
  }

  function riesgos(v) {
    const r = [["Sin disposición a pagar demostrada", "Cobrar desde el piloto con criterio de éxito escrito"],
      ["Ciclo de venta más largo que el runway", "Elegir un ICP con decisión rápida y medir tiempo de venta"],
      ["Dependencia de datos o integraciones de terceros", "Usar solo fuentes con permiso y tener alternativas"]];
    if (v.regulado) r.push(["Regulación de pagos y activos digitales", "Operar solo con proveedores autorizados; sin custodia ni movimiento real"]);
    if (v.quant) r.push(["Resultados de modelos que no se sostienen fuera de muestra", "Validación OOS con costos y revisión independiente"]);
    if (v.enterprise) r.push(["Concentración en pocos clientes grandes", "Pipeline mínimo de 10 cuentas antes de contratar"]);
    return r;
  }

  /** Mapa VC (secciones A–H). Todo dato externo sin fuente se etiqueta como supuesto. */
  function vcMap(v) {
    const s = supuestos(v, "base");
    const c = calc(s);
    const precioAnual = s.arpa * 12;
    const tam = v.tam * precioAnual;
    const sam = tam * 0.3;
    const som = c.arr24;
    return {
      A: [["Venture", `${v.nombre} · ${v.marca}`], ["Categoría", v.cat], ["Capa", v.capa], ["Problema", v.problema], ["Solución", v.solucion],
        ["Cliente comprador", v.comprador], ["Estado real del producto", v.rama === "main" ? "Prototipo DEMO publicado (verificado por URL)" : "Prototipo en rama sin fusionar (verificado en repositorio)"],
        ["Etapa propuesta", "Pre-seed (propuesta, no asumida)"], ["Modelo de ingresos", v.unidad], ["Diferenciación", v.tagline],
        ["Evidencia disponible", "Repositorio, código y demo con datos sintéticos"], ["Evidencia faltante", "Clientes pagadores, retención, contratos, ARR verificado"]],
      B: [["TAM (supuesto bottom-up)", `${fmtN(v.tam)} cuentas × ${usd(precioAnual)} al año = ${usd(tam)}`], ["SAM (supuesto: 30% alcanzable)", usd(sam)],
        ["SOM (objetivo simulado a 24 meses)", `${fmtN(s.c24)} cuentas = ${usd(som)} ARR`], ["Geografía", v.geo], ["ICP", v.icp], ["Comprador económico", v.comprador],
        ["Alternativas actuales", v.alternativas], ["Competidores (tipos)", v.competidores], ["Costo de no hacer nada", v.problema],
        ["Fuentes", "Sin fuente externa: todas las cifras de mercado son supuestos del fundador, fecha 16 dic 2026"]],
      C: [["Flujo real del producto", v.ag.map((a) => a[0]).join(" → ") + " → validador → aprobación humana"], ["Datos y derechos de uso", v.datos], ["Integraciones", v.integraciones],
        ["Costo de cambio", v.cambio], ["Ventaja de distribución", "Pendiente de demostrar: " + v.fm.dist], ["Ventaja de datos", "Solo con datos autorizados y demostrables; hoy no se afirma"],
        ["Riesgo de réplica", "Medio: el flujo es replicable; la ventaja depende de distribución y datos del cliente"]],
      D: { canales: [["Canal 1 · founder-led / outbound", v.fm.dist], ["Canal 2 · alianzas (solo propuesta hasta firmar)", v.fm.canal2], ["Canal 3 · contenido / inbound", v.fm.canal3], ["Canal 4 · marketplaces / APIs", v.fm.canal4]],
        embudo: [["Lead", 1], ["Discovery", 0.6], ["Demo", 0.4], ["Piloto", s.lp], ["Contrato", s.lp * s.pc], ["Expansión", s.lp * s.pc * 0.3]],
        experimento: `Experimento de 30 días: 50 cuentas del ICP por canal 1, meta ${Math.max(1, Math.round(50 * s.lp))} pilotos; medir conversión, tiempo de venta y CAC real.` },
      F: { ronda: Math.max(250000, round(c.cacTotal12 * 2.5, -4)), uso: [["Producto", 0.35], ["Seguridad y cumplimiento", 0.15], ["Integraciones", 0.15], ["Ventas", 0.25], ["Operación", 0.1]],
        hitos: ["Primer contrato recurrente", "Retención de cohorte medida 6 meses", "Canal repetible con payback < 18 meses"],
        sinCapital: "Validar problema, demos y 1–2 pilotos con el tiempo del fundador." },
      G: [["Compradores estratégicos (tipos, no interesados)", v.competidores], ["Por qué comprarían", "Tecnología del flujo, integración en sus workflows y base de clientes si existe"],
        ["Activos que suben el valor", "Clientes recurrentes, datos autorizados, integraciones y propiedad intelectual con derechos verificados"],
        ["Riesgos de integración", "Dependencia del fundador y de integraciones de terceros"], ["Escenarios", "Adquisición de tecnología, de equipo o de producto con clientes; sin valoración inventada"],
        ["Aclaración", "No hay oferta ni proceso de venta; PAY MEX y KIILONOVA no están en venta"]],
      H: [["¿Por qué ahora?", "Corredores México–Asia activos y herramientas de IA que bajan el costo de automatizar con control."],
        ["¿Por qué este equipo?", "Fundador-operador con prototipos en 20 repositorios; falta demostrar ejecución comercial."],
        ["¿Por qué este mercado?", v.icp + "."], ["¿Por qué este producto?", v.solucion],
        ["¿Quién paga y cuánto?", `${v.comprador}; ${usd(s.arpa)} al mes en el escenario base simulado.`], ["¿Cómo se adquieren clientes?", v.fm.dist + "."],
        ["¿Qué demuestra retención?", v.fm.retencion + "."], ["¿Qué impide que incumbentes lo copien?", "Hoy poco; la defensa vendría de distribución, integraciones y datos autorizados."],
        ["¿Qué puede salir mal?", riesgos(v).map((r) => r[0]).join("; ") + "."], ["¿Qué evidencia falta?", "Pagos, retención, contratos y ARR verificado."],
        ["¿Qué hito justifica la siguiente ronda?", "Canal repetible con payback sano y retención de cohorte medida."], ["¿Qué la hace adquirible?", "Flujo integrable en workflows de compradores estratégicos y clientes recurrentes."]],
    };
  }

  /* ======================= FONDO DE ACTIVOS DIGITALES (CONCEPTO) =======================
   * Separado de las startups. Simulación con semilla fija: no es track record. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function gaussFrom(r) { let u = 0; let w = 0; while (u === 0) u = r(); while (w === 0) w = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * w); }

  /** Backtest SIMULADO: canasta con regla de tendencia y volatilidad objetivo; costos y comisiones incluidos. */
  function fondo(p) {
    const r = rng(p.seed);
    const dias = 730;
    const ret = [];
    let precio = 100; const hist = [];
    for (let d = 0; d < dias; d += 1) {
      const regimen = Math.sin(d / 90) > 0 ? 0.0009 : -0.0006;
      const x = regimen + 0.035 * gaussFrom(r);
      precio *= Math.exp(x); hist.push(precio);
      const sma = hist.slice(-50).reduce((a, b) => a + b, 0) / Math.min(50, hist.length);
      const peso = d > 50 && hist[d - 1] > sma ? Math.min(1, p.volObjetivo / 0.035 / Math.sqrt(365)) : 0;
      ret.push({ bruto: peso * x, peso });
    }
    let nav = p.aum; let navBruto = p.aum; let pico = p.aum; let maxDD = 0; let pesoPrev = 0; let hwm = p.aum;
    const netos = []; const brutos = [];
    ret.forEach((d, i) => {
      const costo = Math.abs(d.peso - pesoPrev) * p.slippageBps / 10000; pesoPrev = d.peso;
      navBruto *= Math.exp(d.bruto);
      let n = nav * Math.exp(d.bruto - costo) - nav * (p.mgmt / 365);
      if ((i + 1) % 365 === 0 && n > hwm) { n -= (n - hwm) * p.perf; hwm = n; }
      netos.push(Math.log(n / nav)); brutos.push(d.bruto); nav = n;
      pico = Math.max(pico, nav); maxDD = Math.min(maxDD, nav / pico - 1);
    });
    const stats = (arr) => {
      const m = arr.reduce((a, b) => a + b, 0) / arr.length;
      const sd = Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length);
      const ord = [...arr].sort((a, b) => a - b); const k = Math.floor(0.05 * ord.length);
      const var95 = -ord[k]; const cvar95 = -ord.slice(0, k + 1).reduce((a, b) => a + b, 0) / (k + 1);
      return { anual: Math.exp(m * 365) - 1, vol: sd * Math.sqrt(365), var95, cvar95 };
    };
    const corte = Math.floor(netos.length * 0.7);
    return { navFinal: nav, navBruto, maxDD, bruto: stats(brutos), neto: stats(netos), inSample: stats(netos.slice(0, corte)), oos: stats(netos.slice(corte)), dias };
  }

  /* ======================= FORMATO ======================= */
  const fmtN = (v) => Math.round(v).toLocaleString("es-MX");
  const usd = (v) => (Number.isFinite(v) ? "$" + Math.round(v).toLocaleString("en-US") + " USD" : "∞");
  const pct = (v, d = 0) => (v * 100).toFixed(d) + "%";
  const x1 = (v) => (Number.isFinite(v) ? v.toFixed(1) + "×" : "∞");
  const meses = (v) => (Number.isFinite(v) ? v.toFixed(1) + " meses" : "∞");

  const CORE = { V, ESCENARIOS, ESTADOS, supuestos, calc, sensibilidad, founderMap, progreso, preguntas, riesgos, vcMap, fondo };
  if (typeof globalThis !== "undefined") globalThis.VentureN4Core = CORE;

  /* ======================= INTERFAZ ======================= */
  if (typeof window === "undefined" || !window.customElements || customElements.get("venture-n4")) return;

  const SIMBOLO = `<svg aria-hidden="true" focusable="false" viewBox="0 0 962 1296"><path fill="currentColor" d="M302 3C264 11 235 38 225 76c-3 10-3 10-3 52v42h-64-64l-10 3C45 184 15 213 4 253l-3 10v385c0 417 0 390 6 407 10 32 36 58 68 69 17 5 15 5 84 6h64v27c0 15 0 31 1 37 6 57 54 100 112 100 54 0 99-37 110-91 1-7 1-29 2-151V910h-98-98l-5-3c-7-4-16-14-21-24l-4-9V657c0-241-1-221 7-237 5-10 13-19 23-24 15-7-3-6 235-6h215l6 2c14 6 26 16 31 26l2 5v94 94h110 110V445c0-182 0-177-6-195-11-35-38-63-72-75-15-5-22-5-89-5h-61v-42c0-42 0-42-3-52C720 40 694 14 659 4c-14-4-53-5-69-1-38 8-68 35-78 73-2 9-3 10-3 52v42h-31-32v-42c0-42 0-42-3-52C433 40 407 14 372 4 359 1 317 0 302 3m234 684c-10 3-17 11-19 21-1 4-1 49-1 157v151l3 6c3 6 8 11 15 14l4 2h155 154l6-3c6-3 11-8 14-14l2-5V862 708l-2-5c-3-7-8-11-14-15l-6-3H694c-145 0-153 0-158 2"/></svg>`;

  const CSS = `
:host{all:initial;display:block;--bg:#07080d;--panel:#11131c;--panel2:#171a26;--line:#262a3a;--tx:#eceaf4;--mut:#9b98ad;--acc:#a78bfa;--ok:#34d399;--warn:#fbbf24;--bad:#f87171;--blue:#60a5fa;
font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--tx);background:radial-gradient(70% 60% at 30% 20%,#1b1440 0%,var(--bg) 60%)}
*{box-sizing:border-box}button,input,select,textarea{font:inherit;color:inherit}button{cursor:pointer}[hidden]{display:none!important}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:2px solid #fff;outline-offset:2px}
.wrap{max-width:1480px;margin:0 auto;padding:18px 18px 40px}
.bar{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;justify-content:space-between;margin-bottom:14px}
.brand{display:flex;align-items:center;gap:12px;min-width:0}.brand .sym{color:#fff;flex:none}.brand .sym svg{height:72px;width:auto;display:block}
.brand b{display:block;font-size:22px}.brand span{font-size:12px;color:var(--mut)}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{border:1px solid var(--line);border-radius:99px;padding:3px 10px;font-size:11px;color:var(--mut);letter-spacing:.04em}
.chip.demo{border-color:var(--warn);color:var(--warn)}.chip.capa{border-color:var(--acc);color:#fff}
nav.tabs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid var(--line);margin-bottom:16px}
nav.tabs button{background:none;border:0;border-bottom:2px solid transparent;padding:9px 12px;font-size:13px;color:var(--mut)}
nav.tabs button[aria-selected=true]{color:#fff;border-color:var(--acc)}nav.tabs button.fund{color:var(--warn)}
.hero{display:grid;grid-template-columns:minmax(0,58fr) minmax(0,42fr);gap:20px;align-items:start}
.lead h1{font-size:clamp(24px,3vw,38px);line-height:1.15;margin:0 0 8px}.lead p.sub{color:var(--mut);font-size:15px;line-height:1.5;margin:0 0 12px;max-width:640px}
.ps{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.ps div{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:13px;line-height:1.4}
.ps h4,.k{margin:0 0 3px;font-size:10px;letter-spacing:.14em;color:var(--acc);text-transform:uppercase}
.graph{background:#0b0c13;border:1px solid var(--line);border-radius:14px;position:relative}
.graph svg{display:block;width:100%;height:auto}
.graph .lbl{fill:#cfcbe0;font-size:12px;paint-order:stroke;stroke:#0b0c13;stroke-width:5px;stroke-linejoin:round}.graph .nid{fill:#fff;font-size:11px;font-weight:700;font-family:ui-monospace,monospace}
.graph line{stroke:#3a3f55;stroke-width:1.5}.graph line.on{stroke:var(--warn);stroke-width:2.5}.graph line.done{stroke:#6d5fb3}
.graph circle.body{fill:#141622;stroke:#5b5f78;stroke-width:2}.graph g.on circle.body{stroke:var(--warn);fill:#2a2310}.graph g.done circle.body{stroke:var(--ok)}
.graph g.sel circle.body{stroke:#fff}.graph g{cursor:pointer}.graph g:focus{outline:none}.graph g:focus-visible circle.body{stroke:#fff;stroke-width:3}
.detail{margin-top:10px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:13px}
.kv{display:grid;grid-template-columns:auto 1fr;gap:4px 12px}.kv span:nth-child(odd){color:var(--mut)}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 6px}
.btn{background:#ffffff0d;border:1px solid var(--line);border-radius:10px;padding:10px 14px;font-size:13px}
.btn.pri{background:var(--acc);border-color:var(--acc);color:#140c2c;font-weight:800;letter-spacing:.04em}.btn.ok{background:var(--ok);border-color:var(--ok);color:#06251a;font-weight:700}
.btn.sm{padding:5px 10px;font-size:12px;border-radius:8px}.btn[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:#140c2c;font-weight:700}
.status{font-size:13px;color:var(--mut);min-height:20px}
.audit{margin-top:10px;max-height:180px;overflow:auto;font-size:12px;background:#0b0c13;border:1px solid var(--line);border-radius:10px;padding:8px}
.audit div{display:grid;grid-template-columns:44px 1fr;gap:6px;padding:2px 0}.audit time{color:var(--mut)}
.side{display:flex;flex-direction:column;align-items:center;gap:14px}
.phone{width:min(100%,370px);aspect-ratio:9/18.5;border-radius:46px;background:#000;border:10px solid #1d1f2b;box-shadow:0 30px 80px #000c,0 0 0 2px #333a inset;position:relative;overflow:hidden}
.phone .notch{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:110px;height:26px;background:#000;border-radius:16px;z-index:2}
.scr{position:absolute;inset:0;background:#f6f5fb;color:#141320;display:flex;flex-direction:column;font-size:13px}
.scr .ah{padding:44px 16px 10px;background:#141320;color:#fff}.scr .ah b{font-size:17px;display:block}.scr .ah span{font-size:11px;color:#b9b5cf}
.scr .st{display:inline-block;margin-top:6px;font-size:10px;padding:2px 8px;border-radius:99px;background:#2b2450;color:#d9d0ff}
.scr .body{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.card2{background:#fff;border:1px solid #e3e0ee;border-radius:12px;padding:9px 11px}.card2 .r{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:2px 0}
.card2 .r span:first-child{color:#6a6680}.res{border-left:3px solid #7c5cf0;animation:in .35s ease}.res small{display:block;color:#6a6680;font-size:10px;text-transform:uppercase;letter-spacing:.08em}
.val{border-left-color:#10b981}.gatebox{border:1px solid #f59e0b;background:#fffbeb}.final{background:#141320;color:#fff;border:0}.final small{color:#b9b5cf}
@keyframes in{from{opacity:0;transform:translateY(6px)}}
.scr .foot{padding:8px 14px 18px;font-size:10px;color:#6a6680;text-align:center}
.mets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(100%,370px)}
.met{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px}.met b{display:block;font-size:24px}.met span{font-size:11px;color:var(--mut)}
.sim{font-size:11px;color:var(--warn);text-align:center;width:min(100%,370px)}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:12px}
.card h3{margin:0 0 10px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#fff}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:13px}th{text-align:left;color:var(--mut);font-weight:600;font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding:6px 8px;border-bottom:1px solid var(--line)}
table{color:inherit;font-family:inherit}td{padding:7px 8px;border-bottom:1px solid #ffffff0a;vertical-align:top;line-height:1.4}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut)}.field input,.field textarea,.field select{background:#0b0c13;border:1px solid var(--line);border-radius:8px;padding:7px 9px;color:var(--tx);width:100%}
.out{background:#0b0c13;border:1px solid var(--line);border-radius:10px;padding:10px}.out b{display:block;font-size:20px}.out span{font-size:11px;color:var(--mut)}
.banner{border:1px solid var(--warn);color:var(--warn);background:#fbbf2412;border-radius:10px;padding:8px 12px;font-size:12px;margin-bottom:12px}
.fund .banner{font-size:13px}
.prog{height:10px;border-radius:6px;background:#ffffff12;overflow:hidden;margin:6px 0}.prog i{display:block;height:100%;background:var(--ok)}
.road{position:relative;padding-left:26px}.road:before{content:"";position:absolute;left:10px;top:4px;bottom:4px;width:2px;background:var(--line)}
.hito{position:relative;margin-bottom:8px}.hito>button{width:100%;text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:9px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.hito:before{content:"";position:absolute;left:-21px;top:14px;width:12px;height:12px;border-radius:50%;background:var(--bg);border:2px solid var(--line)}
.hito.COMPLETADO:before{background:var(--ok);border-color:var(--ok)}.hito.EN.PROGRESO:before,.hito.ENPROGRESO:before{background:var(--warn);border-color:var(--warn)}
.hito.SIGUIENTE:before{border-color:var(--blue)}.hito.BLOQUEADO:before{border-color:var(--bad);background:#f8717133}
.hito.arr>button{border-color:#a78bfa66;background:#a78bfa12}.hito .n{color:var(--mut);font-size:12px;width:24px}.hito .et{font-size:10px;letter-spacing:.12em;color:var(--acc)}
.hito .t{flex:1;min-width:180px;font-size:13px}.est{font-size:10px;border:1px solid;border-radius:99px;padding:2px 8px;white-space:nowrap}
.est.COMPLETADO{color:var(--ok)}.est.EN{color:var(--warn)}.est.SIGUIENTE{color:var(--blue)}.est.OBJETIVO{color:var(--mut)}.est.BLOQUEADO{color:var(--bad)}
.hito .kv{margin:8px 0 2px 36px;font-size:12.5px}
details{background:var(--panel);border:1px solid var(--line);border-radius:12px;margin-bottom:10px;padding:0 14px}
summary{cursor:pointer;padding:12px 0;font-weight:700;font-size:14px}details[open] summary{border-bottom:1px solid var(--line);margin-bottom:10px}details>*:last-child{margin-bottom:14px}
.fun{display:flex;flex-direction:column;gap:4px}.fun div{display:grid;grid-template-columns:110px 1fr 60px;gap:8px;align-items:center;font-size:12px}
.fun i{display:block;height:14px;background:var(--acc);border-radius:4px}
.ok{color:var(--ok)}.bad{color:var(--bad)}.muted{color:var(--mut)}.note{font-size:12px;color:var(--mut);line-height:1.45}
@media (max-width:960px){.hero,.grid2{grid-template-columns:1fr}.side{order:-1}.grid3{grid-template-columns:1fr 1fr}.ps{grid-template-columns:1fr}}
@media (max-width:520px){.brand .sym svg{height:52px}.wrap{padding:12px 10px 30px}.grid3{grid-template-columns:1fr}.mets{grid-template-columns:1fr 1fr}.met b{font-size:19px}.phone{border-width:7px;border-radius:36px}}
@media (prefers-reduced-motion:reduce){.res{animation:none}}`;

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v === undefined || v === null || v === false) return;
      if (k === "style") n.style.cssText = String(v); // CSSOM: permitido con CSP style-src sin 'unsafe-inline'
      else n.setAttribute(k, v === true ? "" : String(v));
    });
    kids.flat().forEach((k) => n.append(k instanceof Node ? k : document.createTextNode(String(k))));
    return n;
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs = {}) => { const n = document.createElementNS(SVGNS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v))); return n; };
  const kvList = (rows) => { const d = el("div", { class: "kv" }); rows.forEach(([a, b]) => d.append(el("span", {}, a), el("span", {}, b))); return d; };
  const table = (heads, rows) => {
    const t = el("table"); const hr = el("tr"); heads.forEach((h) => hr.append(el("th", {}, h)));
    const tb = el("tbody"); rows.forEach((r) => { const tr = el("tr"); r.forEach((c) => tr.append(el("td", {}, c instanceof Node ? c : String(c)))); tb.append(tr); });
    t.append(el("thead", {}, hr), tb); return el("div", { class: "tw" }, t);
  };
  const SIM = "SIMULACIÓN — no representa resultados reales";

  class VentureN4 extends HTMLElement {
    connectedCallback() {
      if (this.root) return;
      const id = (this.getAttribute("venture") || "01").toUpperCase();
      this.v = V.find((x) => x.id === id) || V[0];
      this.root = this.attachShadow({ mode: "open" });
      if ("adoptedStyleSheets" in ShadowRoot.prototype && "replaceSync" in CSSStyleSheet.prototype) {
        const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); this.root.adoptedStyleSheets = [sheet];
      } else this.root.append(el("style", {}, CSS));
      this.reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.esc = "base";
      this.s = supuestos(this.v, "base");
      this.hitos = founderMap(this.v);
      this.fp = { aum: 10000000, mgmt: 0.02, perf: 0.2, slippageBps: 10, volObjetivo: 0.4, seed: 7 };
      this.build();
      this.root.addEventListener("click", (e) => this.onClick(e));
      this.root.addEventListener("input", (e) => this.onInput(e));
    }

    disconnectedCallback() { clearTimeout(this.timer); }

    build() {
      const v = this.v;
      const wrap = el("div", { class: "wrap" });
      const sym = el("span", { class: "sym" }); sym.innerHTML = SIMBOLO; // SVG estático propio
      const head = el("div", { class: "bar" },
        el("div", { class: "brand" }, sym, el("div", {}, el("b", {}, `${v.nombre} · ${v.marca}`), el("span", {}, `${v.id} · ${v.cat} · Orquestación Semántica Recursiva Autoevolutiva Nivel 4`))),
        el("div", { class: "chips" }, el("span", { class: "chip capa" }, v.capa), el("span", { class: "chip demo" }, "DEMO · DATOS SIMULADOS"),
          el("span", { class: "chip" }, v.rama === "main" ? "Prototipo publicado" : "Prototipo en rama")));
      const tabs = [["producto", "Producto"], ["como", "Cómo funciona"], ["eco", "Economía"], ["fundador", "Mapa del fundador"], ["vc", "Mapa VC"], ["evidencia", "Evidencia"]];
      if (v.quant) tabs.push(["fondo", "Fondo (concepto)"]);
      const nav = el("nav", { class: "tabs", role: "tablist", "aria-label": "Secciones de la venture" });
      tabs.forEach(([k, t]) => nav.append(el("button", { type: "button", role: "tab", "data-tab": k, class: k === "fondo" ? "fund" : undefined, "aria-selected": String(k === "producto") }, t)));
      this.panel = el("div", { role: "tabpanel" });
      wrap.append(head, nav, this.panel);
      this.root.append(wrap);
      this.show("producto");
    }

    show(tab) {
      this.tab = tab;
      clearTimeout(this.timer);
      this.root.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
      const r = { producto: () => this.vProducto(), como: () => this.vComo(), eco: () => this.vEco(), fundador: () => this.vFundador(), vc: () => this.vVC(), evidencia: () => this.vEvidencia(), fondo: () => this.vFondo() }[tab];
      this.panel.replaceChildren(r());
    }

    onClick(e) {
      const b = e.target.closest("button,[data-node]");
      if (!b) return;
      const d = b.dataset;
      if (d.tab) this.show(d.tab);
      else if (d.a === "demo") this.startDemo();
      else if (d.a === "vcmap") this.show("vc");
      else if (d.a === "approve") this.approve(true);
      else if (d.a === "reject") this.approve(false);
      else if (d.a === "reset") this.show("producto");
      else if (d.a === "download") this.download();
      else if (d.a === "eco") this.show("eco");
      else if (d.esc) { this.esc = d.esc; this.s = supuestos(this.v, d.esc); this.show("eco"); }
      else if (d.hito) { const box = this.root.querySelector(`[data-hd="${d.hito}"]`); const open = box.hidden; box.hidden = !open; b.setAttribute("aria-expanded", String(open)); }
      else if (d.node) this.selectNode(d.node);
      else if (d.a === "fundgate") this.root.querySelector("[data-k=fundgate]").textContent = "Requiere autorización humana documentada del comité. En esta demo no se puede activar paper trading ni operar.";
    }

    onInput(e) {
      const t = e.target;
      if (t.dataset.s) {
        const n = Number(t.value);
        if (Number.isFinite(n) && n >= 0) { this.s = { ...this.s, [t.dataset.s]: n }; this.renderEcoOut(); }
      } else if (t.dataset.f) {
        const n = Number(t.value);
        if (Number.isFinite(n) && n >= 0) { this.fp = { ...this.fp, [t.dataset.f]: n }; this.renderFondoOut(); }
      } else if (t.dataset.r) this.renderRonda();
    }

    /* ---------- Producto: red neuronal + teléfono protagonista ---------- */
    vProducto() {
      const v = this.v; const c = calc(supuestos(v, "base"));
      const left = el("div", { class: "lead" },
        el("h1", {}, v.tagline),
        el("div", { class: "ps" }, el("div", {}, el("h4", {}, "Problema"), v.problema), el("div", {}, el("h4", {}, "Solución"), v.solucion)),
        this.graph(),
        el("div", { class: "detail", "data-k": "detail" }, el("span", { class: "muted" }, "Toca un nodo para ver función, entrada, salida, permiso y validación.")),
        el("div", { class: "cta" }, el("button", { class: "btn pri", type: "button", "data-a": "demo" }, "EMPEZAR DEMO"),
          el("button", { class: "btn", type: "button", "data-a": "vcmap" }, "VER MAPA DE INVERSIÓN")),
        el("div", { class: "status", role: "status", "aria-live": "polite", "data-k": "status" }, "Demo con datos sintéticos locales. Ningún agente está en producción."),
        el("div", { class: "audit", "data-k": "audit", "aria-label": "Registro de auditoría" }));
      const mets = el("div", { class: "mets" },
        this.met(usd(c.arr12), "ARR objetivo a 12 meses"), this.met(x1(c.ltvCac), "LTV / CAC"),
        this.met(meses(c.payback), "Payback del CAC"), this.met(pct(c.margen), "Margen bruto"));
      const side = el("div", { class: "side" }, this.phone(), mets, el("div", { class: "sim" }, SIM + " · escenario base"));
      this.step = -1;
      return el("div", { class: "hero" }, left, side);
    }

    met(val, label) { return el("div", { class: "met" }, el("b", { class: "mono" }, val), el("span", {}, label)); }

    graph() {
      const v = this.v; const n = v.ag.length;
      const svg = sv("svg", { viewBox: "0 0 600 400", role: "img", "aria-label": `Red de ${n} agentes de ${v.nombre} con orquestador, validador, aprobación humana y auditoría` });
      const pos = { ORQ: [300, 185], VAL: [450, 330], GATE: [300, 360], AUD: [150, 330] };
      v.ag.forEach((a, i) => { const ang = Math.PI * (1.08 + (0.84 * i) / Math.max(1, n - 1)); pos["A" + i] = [300 + 235 * Math.cos(ang), 190 + 150 * Math.sin(ang)]; });
      const edges = [];
      v.ag.forEach((a, i) => { edges.push(["ORQ", "A" + i]); if (i < n - 1) edges.push(["A" + i, "A" + (i + 1)]); });
      edges.push(["A" + (n - 1), "VAL"], ["VAL", "GATE"], ["GATE", "AUD"], ["ORQ", "AUD"]);
      this.edgeEls = {};
      const gl = sv("g");
      edges.forEach(([a, b]) => { const l = sv("line", { x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1] }); this.edgeEls[a + ">" + b] = l; gl.append(l); });
      svg.append(gl);
      this.nodeEls = {};
      const node = (key, label, short, r) => {
        const [x, y] = pos[key];
        const g = sv("g", { tabindex: 0, role: "button", "data-node": key, "aria-label": label });
        g.append(sv("circle", { class: "body", cx: x, cy: y, r }));
        const t = sv("text", { class: "nid", x, y: y + 4, "text-anchor": "middle" }); t.textContent = short; g.append(t);
        const l = sv("text", { class: "lbl", x, y: y + r + 15, "text-anchor": "middle" }); l.textContent = label; g.append(l);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.selectNode(key); } });
        svg.append(g); this.nodeEls[key] = g;
      };
      node("ORQ", "Orquestador", "ORQ", 30);
      v.ag.forEach((a, i) => node("A" + i, a[0], "A" + (i + 1), 22));
      node("VAL", "Validador", "VAL", 20); node("GATE", "Aprobación humana", "HUM", 20); node("AUD", "Auditoría", "LOG", 18);
      return el("div", { class: "graph" }, svg);
    }

    nodeInfo(key) {
      const v = this.v;
      if (key === "ORQ") return ["Orquestador", "Planifica y activa a los agentes en orden", "Solicitud del usuario", "Plan de ejecución", "Solo coordina; no actúa fuera de permisos"];
      if (key === "VAL") return ["Validador independiente", v.validador, "Salidas de los agentes", "Aprobado o devuelto", "Lectura"];
      if (key === "GATE") return ["Aprobación humana", v.gate, "Resultado validado", "Decisión humana registrada", "Solo una persona autoriza"];
      if (key === "AUD") return ["Auditoría", "Registra cada paso con hora", "Eventos", "Bitácora descargable", "Escritura en bitácora"];
      const a = v.ag[Number(key.slice(1))];
      return [a[0], a[1], a[2], a[3], a[4]];
    }

    selectNode(key) {
      Object.entries(this.nodeEls || {}).forEach(([k, g]) => g.classList.toggle("sel", k === key));
      const [nombre, func, ent, sal, perm] = this.nodeInfo(key);
      const box = this.root.querySelector("[data-k=detail]");
      if (box) box.replaceChildren(el("b", {}, nombre), kvList([["Función", func], ["Entrada", ent], ["Salida", sal], ["Permiso", perm], ["Validación", this.v.validador], ["Estado", "Activo en demo con datos sintéticos · no en producción"]]));
    }

    phone() {
      const v = this.v;
      this.scr = el("div", { class: "body", "data-k": "pbody" });
      const campos = el("div", { class: "card2" }); v.phone.campos.forEach(([k, val]) => campos.append(el("div", { class: "r" }, el("span", {}, k), el("b", {}, val))));
      this.scr.append(campos);
      this.pst = el("span", { class: "st" }, "Listo para empezar");
      return el("div", { class: "phone", role: "img", "aria-label": `Pantalla de ${v.phone.app}` }, el("div", { class: "notch" }),
        el("div", { class: "scr" }, el("div", { class: "ah" }, el("b", {}, v.phone.app), el("span", {}, v.marca), el("br"), this.pst), this.scr, el("div", { class: "foot" }, "DEMO · datos sintéticos")));
    }

    /* ---------- Demo coordinada de agentes ---------- */
    startDemo() {
      clearTimeout(this.timer);
      if (this.tab !== "producto") this.show("producto");
      this.panel.replaceChildren(this.vProducto());
      this.step = 0; this.t0 = 0; this.events = [];
      this.root.querySelector("[data-a=demo]").disabled = true;
      this.log("Estado inicial en el teléfono.");
      this.next();
    }

    log(text) {
      this.events.push(text);
      const a = this.root.querySelector("[data-k=audit]");
      const t = `00:${String(this.events.length).padStart(2, "0")}`;
      if (a) a.prepend(el("div", {}, el("time", { class: "mono" }, t), el("span", {}, text)));
      const st = this.root.querySelector("[data-k=status]"); if (st) st.textContent = text;
    }

    mark(key, cls) { const g = this.nodeEls[key]; if (g) { g.classList.remove("on", "done"); if (cls) g.classList.add(cls); } }
    edge(a, b, cls) { const l = this.edgeEls[a + ">" + b]; if (l) { l.classList.remove("on", "done"); if (cls) l.classList.add(cls); } }
    add(cardCls, small, text) { this.scr.append(el("div", { class: "card2 res " + cardCls }, el("small", {}, small), text)); this.scr.scrollTop = this.scr.scrollHeight; }

    next() {
      const v = this.v; const n = v.ag.length; const s = this.step;
      const wait = this.reduced ? 250 : 1100;
      if (s === 0) { this.mark("ORQ", "on"); this.pst.textContent = "Orquestador planificando"; this.log("Orquestador activo: plan de " + n + " agentes."); }
      else if (s >= 1 && s <= n) {
        const i = s - 1; const prev = i === 0 ? "ORQ" : "A" + (i - 1);
        if (i > 0) { this.mark(prev, "done"); this.edge(prev, "A" + i, "on"); }
        this.edge("ORQ", "A" + i, "on"); this.mark("A" + i, "on");
        if (i > 0) this.edge("A" + (i - 1), "A" + i, "on");
        this.pst.textContent = v.ag[i][0] + " trabajando";
        this.add("", `${v.ag[i][0]} · ${v.ag[i][4]}`, v.ag[i][3]);
        this.log(`${v.ag[i][0]}: ${v.ag[i][1].toLowerCase()} → ${v.ag[i][3]}`);
      } else if (s === n + 1) {
        this.mark("A" + (n - 1), "done"); this.mark("ORQ", "done"); this.edge("A" + (n - 1), "VAL", "on"); this.mark("VAL", "on");
        this.pst.textContent = "Validación independiente";
        this.add("val", "Validador independiente", "OK · " + v.validador);
        this.log("Validador independiente: " + v.validador + ".");
      } else if (s === n + 2) {
        this.mark("VAL", "done"); this.edge("VAL", "GATE", "on"); this.mark("GATE", "on");
        this.pst.textContent = "Esperando aprobación humana";
        const box = el("div", { class: "card2 res gatebox" }, el("small", {}, "Aprobación humana requerida"), v.gate,
          el("div", { style: "display:flex;gap:6px;margin-top:8px" }, el("button", { class: "btn sm ok", type: "button", "data-a": "approve" }, "Aprobar"), el("button", { class: "btn sm", type: "button", "data-a": "reject" }, "Rechazar")));
        this.scr.append(box); this.scr.scrollTop = this.scr.scrollHeight;
        this.log("Aprobación humana requerida: " + v.gate + ".");
        return; // espera a la persona
      } else if (s === n + 3) {
        this.mark("GATE", "done"); this.edge("GATE", "AUD", "on"); this.edge("ORQ", "AUD", "done"); this.mark("AUD", "done");
        const c = calc(this.s);
        this.pst.textContent = "Resultado final";
        this.scr.append(el("div", { class: "card2 res final" }, el("small", {}, "Resultado"), v.phone.final));
        this.log("Resultado final registrado en auditoría.");
        const st = this.root.querySelector("[data-k=status]");
        st.replaceChildren(document.createTextNode(`Impacto económico potencial (${SIM}): ${usd(c.arr12)} ARR objetivo a 12 meses con ${this.s.c12} cuentas. `),
          el("button", { class: "btn sm", type: "button", "data-a": "eco" }, "Abrir calculadora"), " ",
          el("button", { class: "btn sm", type: "button", "data-a": "reset" }, "Reiniciar"), " ",
          el("button", { class: "btn sm", type: "button", "data-a": "download" }, "Descargar resumen"));
        return;
      }
      this.step += 1;
      this.timer = setTimeout(() => this.next(), wait);
    }

    approve(ok) {
      this.root.querySelectorAll("[data-a=approve],[data-a=reject]").forEach((b) => { b.disabled = true; });
      if (!ok) {
        this.mark("GATE", "done"); this.pst.textContent = "Rechazado por la persona";
        this.log("Aprobación humana: RECHAZADO. No se ejecuta ninguna acción.");
        const st = this.root.querySelector("[data-k=status]");
        st.append(" ", el("button", { class: "btn sm", type: "button", "data-a": "reset" }, "Reiniciar"));
        return;
      }
      this.log("Aprobación humana: APROBADO.");
      this.step += 1; this.next();
    }

    download() {
      const v = this.v; const c = calc(this.s);
      const txt = [`${v.nombre} · ${v.marca} — resumen de demo`, `Fecha: ${new Date().toISOString()}`, "DEMO / SIMULACIÓN: datos sintéticos; no representa resultados reales.", "",
        "Bitácora:", ...this.events.map((e, i) => `${i + 1}. ${e}`), "", `Escenario: ${ESCENARIOS[this.esc].label}`,
        `ARR objetivo 12 meses: ${usd(c.arr12)} (simulado)`, `LTV/CAC: ${x1(c.ltvCac)} (simulado)`, `Payback: ${meses(c.payback)} (simulado)`, "",
        `Repositorio: github.com/Luis-Dokkaebi/${v.repo} (rama ${v.rama})`, `URL: ${v.urls.join(", ") || "sin URL confirmada"}`].join("\n");
      const a = el("a", { href: URL.createObjectURL(new Blob([txt], { type: "text/plain;charset=utf-8" })), download: `resumen-demo-${v.key}.txt` });
      this.root.append(a); a.click(); a.remove();
    }

    /* ---------- Cómo funciona ---------- */
    vComo() {
      const v = this.v;
      const flujo = "ingesta → OCR/NLP → clasificación semántica → planificación → agentes especialistas → validación independiente → aprobación humana → ejecución permitida → evidencia/auditoría → evaluación y mejora controlada";
      const ctrl = [["Sandbox", "Sí: la demo corre en el navegador con datos sintéticos"], ["Pruebas unitarias e integración", "Las del repositorio; la demo de agentes es determinista"],
        ["Evaluación de calidad", "Pendiente con datos reales"], ["Control de permisos", "Cada agente declara su permiso (tabla de arriba)"], ["Registro de decisiones", "Bitácora de auditoría descargable"],
        ["Aprobación humana", v.gate], ["Monitoreo", "Pendiente: no hay agentes en producción"], ["Rollback", "Pendiente en producción; en demo, Reiniciar"],
        ["Gestión de secretos", "Ningún secreto en el frontend"], ["Protección de datos", "Acceso mínimo; datos sintéticos en la demo"]];
      return el("div", {},
        el("div", { class: "card" }, el("h3", {}, "Agentes de " + v.nombre),
          table(["Agente", "Función", "Entrada", "Salida", "Permiso", "Estado"], v.ag.map((a) => [a[0], a[1], a[2], a[3], a[4], "Demo"]).concat([["Validador independiente", v.validador, "Salidas", "Aprobado o devuelto", "Lectura", "Demo"], ["Aprobación humana", v.gate, "Resultado", "Decisión", "Persona", "Demo"]])),
          el("p", { class: "note" }, "Estados posibles: diseñado, prototipo, activo en demo, producción. Hoy todos están activos solo en demo con datos sintéticos; ninguno opera en producción ni tiene autonomía ilimitada.")),
        el("div", { class: "card" }, el("h3", {}, "KIILONOVA · gobernanza de agentes"), el("p", { class: "note" }, "Arquitectura semántica de agentes para interpretar información, orquestar procesos, validar resultados y desplegar automatización bajo gobernanza."),
          el("p", { class: "mono", style: "font-size:12px;line-height:1.6" }, flujo), table(["Control obligatorio", "Estado en esta venture"], ctrl)));
    }

    /* ---------- Economía ---------- */
    vEco() {
      const box = el("div", {});
      box.append(el("div", { class: "banner" }, SIM + ". Cifras de planeación editables, no benchmarks observados ni promesas."));
      const escs = el("div", { class: "cta" }, ...Object.entries(ESCENARIOS).map(([k, e]) => el("button", { class: "btn sm", type: "button", "data-esc": k, "aria-pressed": String(k === this.esc) }, "Escenario " + e.label.toLowerCase())));
      const f = (k, label, step) => el("label", { class: "field" }, label, el("input", { type: "number", min: "0", step, value: String(this.s[k]), "data-s": k }));
      const inputs = el("div", { class: "grid3" }, f("arpa", "ARPA mensual (USD)", "1"), f("cac", "CAC (USD)", "1"), f("margen", "Margen bruto (0–1)", "0.01"),
        f("churn", "Cancelación mensual supuesta (0–1)", "0.001"), f("lp", "Conversión lead → piloto", "0.01"), f("pc", "Conversión piloto → cliente", "0.01"),
        f("c12", "Cuentas pagadoras objetivo a 12 meses", "1"), f("c24", "Cuentas pagadoras objetivo a 24 meses", "1"));
      this.ecoOut = el("div", {});
      box.append(el("div", { class: "card" }, el("h3", {}, "Supuestos"), escs, inputs), el("div", { class: "card" }, el("h3", {}, "Resultados simulados"), this.ecoOut));
      const v = this.v;
      box.append(el("div", { class: "card" }, el("h3", {}, "Fórmulas y límites"), table(["Métrica", "Fórmula", "Límite"], [
        ["Ingresos mensuales", "cuentas pagadoras × ARPA mensual", "Solo cuentas que pagan"], ["ARR", "ingresos recurrentes mensuales × 12", "No incluye GMV, volumen, AUM ni pagos únicos"],
        ["Gross margin", "(ingresos − costos directos) / ingresos", "Supuesto hasta tener costos reales"], ["LTV", "ARPA × margen × vida (1 / cancelación)", "La vida es supuesta, no churn observado"],
        ["LTV / CAC", "LTV / CAC", "Depende de la vida supuesta"], ["Payback", "CAC / (ARPA × margen)", "No incluye costo de implementación"],
        ["Net revenue retention", "ingreso de la cohorte al cierre / ingreso inicial, con expansión, contracción y churn", "Requiere cohortes reales: hoy no calculable"]]),
        v.enterprise ? el("p", { class: "note" }, "Venta enterprise (supuestos): ciclo de 3–9 meses, 3–5 decisores, costo de implementación por separado, margen de servicios menor al de software, renovación anual y riesgo de concentración en pocas cuentas.") : ""));
      this.renderEcoOut();
      return box;
    }

    renderEcoOut() {
      if (!this.ecoOut) return;
      const c = calc(this.s); const sens = sensibilidad(this.s);
      const o = (v, l) => el("div", { class: "out" }, el("b", { class: "mono" }, v), el("span", {}, l));
      this.ecoOut.replaceChildren(
        el("div", { class: "grid3" }, o("No verificado", "ARR actual verificado"), o(usd(c.arr12), "ARR objetivo a 12 meses"), o(usd(c.arr24), "ARR objetivo a 24 meses"),
          o(usd(c.mrr12), "Ingreso mensual objetivo"), o(usd(c.ltv), "LTV"), o(x1(c.ltvCac), "LTV / CAC"), o(meses(c.payback), "Payback del CAC"),
          o(pct(this.s.margen), "Margen bruto"), o(fmtN(c.leads12), "Leads necesarios a 12 meses"), o(pct(this.s.lp) + " · " + pct(this.s.pc), "Lead→piloto · piloto→cliente"),
          o(pct(this.s.churn, 1) + " / mes", "Cancelación (cohorte mensual supuesta)"), o(usd(c.cacTotal12), "Inversión en adquisición a 12 meses")),
        el("p", { class: "note", style: "color:var(--warn)" }, SIM),
        el("h3", { style: "margin-top:14px" }, "Sensibilidad de LTV / CAC"),
        table(["ARPA \\ CAC", "CAC −20%", "CAC base", "CAC +20%"], ["ARPA −20%", "ARPA base", "ARPA +20%"].map((l, i) => [l, ...sens[i].map(x1)])));
    }

    /* ---------- Mapa del fundador ---------- */
    vFundador() {
      const p = progreso(this.hitos);
      const road = el("div", { class: "road" });
      this.hitos.forEach((h) => {
        const arr = h.etapa.includes("INGRESOS RECURRENTES");
        const box = el("div", { class: "kv", "data-hd": String(h.n), hidden: true });
        [["Qué significa", h.titulo], ["Evidencia que lo valida", h.evidencia], ["Responsable", h.responsable], ["Métrica de salida", h.metrica], ["Costo estimado", h.coste], ["Riesgo", h.riesgo], ["Siguiente acción", h.accion]]
          .forEach(([a, b]) => box.append(el("span", {}, a), el("span", {}, b)));
        road.append(el("div", { class: `hito ${h.estado.replace(" ", "")}${arr ? " arr" : ""}` },
          el("button", { type: "button", "data-hito": String(h.n), "aria-expanded": "false" }, el("span", { class: "n mono" }, String(h.n).padStart(2, "0")),
            el("span", { class: "t" }, el("span", { class: "et" }, h.etapa), el("br"), h.titulo), el("span", { class: "est " + h.estado.split(" ")[0] }, h.estado)), box));
      });
      return el("div", {},
        el("div", { class: "card" }, el("h3", {}, "Mapa del fundador · " + this.v.nombre),
          el("div", { class: "prog" }, el("i", { style: `width:${p.pct}%` })),
          el("p", { class: "note" }, `Progreso verificado: ${p.hechos} de ${p.total} hitos (${p.pct}%). En progreso con evidencia: ${p.enProgreso}. El progreso solo cuenta hitos completados con evidencia. $1K, $10K y $100K ARR son referencias visuales del mapa, no ingresos actuales: ARR = ingreso recurrente anualizado, no GMV, volumen, AUM ni ahorro.`)),
        road,
        el("div", { class: "card" }, el("h3", {}, "Las 12 preguntas del fundador"), table(["Pregunta", "Respuesta"], preguntas(this.v))));
    }

    /* ---------- Mapa VC ---------- */
    vVC() {
      const m = vcMap(this.v); const s = supuestos(this.v, "base"); const c = calc(s);
      const sec = (t, body, open) => { const d = el("details", { open }); d.append(el("summary", {}, t), body); return d; };
      const fun = el("div", { class: "fun" }, ...m.D.embudo.map(([k, v]) => el("div", {}, el("span", {}, k), el("i", { style: `width:${Math.max(2, v * 100)}%` }), el("span", { class: "mono" }, pct(v, 1)))));
      const sizes = [0.5, 1, 2].map((fct) => { const cc = calc({ ...s, arpa: s.arpa * fct }); return [`${fct}× (${usd(s.arpa * fct)}/mes)`, x1(cc.ltvCac), meses(cc.payback)]; });
      this.ronda = el("div", {});
      const F = el("div", {},
        el("div", { class: "grid3" }, el("label", { class: "field" }, "Ronda hipotética (USD)", el("input", { type: "number", min: "0", step: "10000", value: String(m.F.ronda), "data-r": "ronda" })),
          el("label", { class: "field" }, "Burn mensual supuesto (USD)", el("input", { type: "number", min: "1", step: "1000", value: String(Math.round(m.F.ronda / 18)), "data-r": "burn" })),
          el("label", { class: "field" }, "Valuación pre-money ilustrativa (USD)", el("input", { type: "number", min: "1", step: "100000", value: String(m.F.ronda * 5), "data-r": "pre" }))),
        this.ronda,
        table(["Uso del capital", "%"], m.F.uso.map(([k, p]) => [k, pct(p)])),
        el("p", { class: "note" }, "Hitos que el capital debe comprar: " + m.F.hitos.join("; ") + ". Sin levantar capital: " + m.F.sinCapital + " Cap table: no hay datos reales; cualquier ejemplo sería ficticio. Nada aquí es una oferta vinculante."));
      const out = el("div", {},
        el("div", { class: "banner" }, "Mapa para comité. Todas las cifras son supuestos o simulaciones; no hay ronda acordada, ni inversionistas, ni proceso de venta."),
        sec("A · Investment snapshot", table(["Campo", "Valor"], m.A), true),
        sec("B · Market map", table(["Campo", "Valor"], m.B)),
        sec("C · Product & moat", table(["Campo", "Valor"], m.C)),
        sec("D · Distribution map", el("div", {}, table(["Canal", "Hipótesis"], m.D.canales), el("h4", { class: "k", style: "margin-top:10px" }, "Embudo simulado"), fun,
          el("p", { class: "note" }, `CAC ${usd(s.cac)} · payback ${meses(c.payback)} · tiempo de venta supuesto ${this.v.enterprise ? "3–9 meses" : "2–6 semanas"} · owner: fundador. ${m.D.experimento}`))),
        sec("E · Unit economics", el("div", {}, table(["Concepto", "Valor (escenario base simulado)"], [["Precio por unidad", `${usd(s.arpa)} al mes · ${this.v.unidad}`], ["Costo variable", usd(s.arpa * (1 - s.margen)) + " al mes"],
          ["Margen bruto", pct(s.margen)], ["CAC", usd(s.cac)], ["LTV", usd(c.ltv)], ["Retención (supuesta)", pct(1 - s.churn, 1) + " mensual"], ["Payback", meses(c.payback)]]),
          el("h4", { class: "k", style: "margin-top:10px" }, "Sensibilidad por tamaño de cuenta"), table(["Tamaño de cuenta", "LTV / CAC", "Payback"], sizes),
          el("button", { class: "btn sm", type: "button", "data-a": "eco", style: "margin-top:8px" }, "Escenarios conservador / base / favorable"))),
        sec("F · Fundraising & use of funds", F),
        sec("G · Exit / acquisition thesis", table(["Campo", "Valor"], m.G)),
        sec("H · Investment committee questions", table(["Pregunta", "Respuesta transparente"], m.H)));
      this.vcInputs = out;
      queueMicrotask(() => this.renderRonda());
      return out;
    }

    renderRonda() {
      if (!this.ronda || !this.vcInputs) return;
      const g = (k) => Number(this.vcInputs.querySelector(`[data-r=${k}]`).value) || 0;
      const ronda = g("ronda"); const burn = Math.max(1, g("burn")); const pre = Math.max(1, g("pre"));
      this.ronda.replaceChildren(el("div", { class: "grid3", style: "margin:10px 0" },
        el("div", { class: "out" }, el("b", { class: "mono" }, (ronda / burn).toFixed(1) + " meses"), el("span", {}, "Runway con el burn supuesto")),
        el("div", { class: "out" }, el("b", { class: "mono" }, pct(ronda / (pre + ronda), 1)), el("span", {}, "Dilución ilustrativa (no es oferta)")),
        el("div", { class: "out" }, el("b", { class: "mono" }, "18 meses"), el("span", {}, "Runway objetivo"))));
    }

    /* ---------- Evidencia ---------- */
    vEvidencia() {
      const v = this.v;
      const url = v.urls.length ? v.urls.map((u) => el("a", { href: u, target: "_blank", rel: "noopener noreferrer", style: "color:#c4b5fd" }, u.replace("https://", ""))) : ["Sin URL de Vercel confirmada"];
      const pmf = [["Retención de cohorte", v.fm.retencion], ["Uso repetido", "Uso semanal o por ciclo del producto"], ["Disposición a pagar", "Pilotos pagados o contratos"], ["Expansión", "Más módulos, usuarios o volumen por cuenta"], ["Referencias", "Clientes que recomiendan por escrito"]];
      const pcf = [["CAC sostenible", "CAC real por canal"], ["Conversión", "Lead → piloto → cliente medidos"], ["Payback", "Payback real menor al objetivo"], ["Repetible", "El mismo canal produce clientes mes a mes"]];
      const r30 = [["0–30 días", "10 conversaciones con el ICP y 5 demos con el comprador económico"], ["31–60 días", "2 pilotos con criterio de éxito escrito; medir uso semanal"], ["61–90 días", v.regulado ? "Alta con un proveedor autorizado y primer contrato" : "Primer contrato recurrente; medir CAC y conversión reales"]];
      return el("div", {},
        el("div", { class: "card" }, el("h3", {}, "Estado verificado"), kvList([["Repositorio", `github.com/Luis-Dokkaebi/${v.repo}`], ["Rama", v.rama + (v.rama === "main" ? "" : " (sin fusionar a main)")],
          ["URL", el("span", {}, ...url)], ["Producto", v.rama === "main" ? "Prototipo DEMO publicado" : "Prototipo en rama"], ["ARR verificado", "No verificado"], ["Clientes pagadores", "No verificados"]])),
        el("div", { class: "grid2" },
          el("div", { class: "card" }, el("h3", {}, "Evidencia disponible"), table(["Evidencia"], [["Código en el repositorio"], ["Demo con datos sintéticos"], v.urls.length ? ["URL publicada"] : ["URL pendiente"]])),
          el("div", { class: "card" }, el("h3", {}, "Evidencia faltante"), table(["Evidencia"], [["Entrevistas documentadas"], ["Pilotos con criterio de éxito"], ["Contratos y facturas recurrentes"], ["Cohortes de retención"], ["CAC real por canal"]]))),
        el("div", { class: "grid2" },
          el("div", { class: "card" }, el("h3", {}, "PMF scorecard"), table(["Criterio", "Evidencia requerida", "Estado"], pmf.map(([a, b]) => [a, b, "Sin evidencia"])),
            el("p", { class: "note" }, "PMF es una conclusión: requiere retención, uso repetido, disposición a pagar, expansión y referencias. Una puntuación sola no lo demuestra.")),
          el("div", { class: "card" }, el("h3", {}, "Product-Channel Fit scorecard"), table(["Criterio", "Evidencia requerida", "Estado"], pcf.map(([a, b]) => [a, b, "Sin evidencia"])))),
        el("div", { class: "card" }, el("h3", {}, "Riesgos y mitigaciones"), table(["Riesgo", "Mitigación"], riesgos(v))),
        el("div", { class: "card" }, el("h3", {}, "Roadmap de 90 días"), table(["Periodo", "Objetivo"], r30)));
    }

    /* ---------- Fondo de activos digitales (concepto separado) ---------- */
    vFondo() {
      const f = (k, label, step) => el("label", { class: "field" }, label, el("input", { type: "number", min: "0", step, value: String(this.fp[k]), "data-f": k }));
      this.fondoOut = el("div", {});
      const box = el("div", { class: "fund" },
        el("div", { class: "banner" }, "BITINVESTMENT — DIGITAL ASSETS QUANTITATIVE FUND (CONCEPT / RESEARCH SIMULATOR). Separado de la inversión en equity de las ventures, de sus ingresos SaaS, del GMV y del volumen de pagos. No hay AUM, track record, custodia, licencia, mandato, inversionistas ni rendimientos. Ningún backtest equivale a resultados reales. No se promete alpha, rendimiento, protección de capital ni liquidez."),
        el("div", { class: "card" }, el("h3", {}, "Investment mandate (editable, sujeto a aprobación)"),
          el("label", { class: "field" }, "Mandato", el("textarea", { rows: "3" }, "Estrategia sistemática long/flat en activos digitales líquidos, con volatilidad objetivo, límites de exposición por activo y por contraparte, y autorización humana para cualquier operación."))),
        el("div", { class: "card" }, el("h3", {}, "Supuestos del simulador"), el("div", { class: "grid3" }, f("aum", "AUM simulado (USD)", "100000"), f("mgmt", "Management fee anual (supuesto)", "0.005"),
          f("perf", "Performance fee (supuesto)", "0.05"), f("slippageBps", "Slippage y costos (bps por rebalanceo)", "1"), f("volObjetivo", "Volatilidad objetivo anual", "0.05"), f("seed", "Semilla", "1"))),
        el("div", { class: "card" }, el("h3", {}, "Backtest simulado con costos"), this.fondoOut),
        el("div", { class: "grid2" },
          el("div", { class: "card" }, el("h3", {}, "Universo y procedencia"), el("p", { class: "note" }, "Serie sintética generada con semilla fija y cambio de régimen. Datos reales solo con licencia y procedencia documentada."),
            el("h3", {}, "Hipótesis de research"), el("p", { class: "note" }, "La tendencia con volatilidad objetivo podría reducir drawdown frente a mantener el activo. Es una hipótesis por probar fuera de muestra, con costos y validación independiente.")),
          el("div", { class: "card" }, el("h3", {}, "Validación"), table(["Etapa", "Estado"], [["Fuera de muestra (último 30%)", "Simulado"], ["Walk-forward", "Pendiente con datos reales"], ["Validación independiente del modelo", "Pendiente"], ["Paper trading / shadow mode", "No activo"]]))),
        el("div", { class: "card" }, el("h3", {}, "Contraparte, custodia y exchange"), table(["Exposición", "Estado"], [["Custodia", "No contratada"], ["Exchanges", "No contratados"], ["OTC / contraparte", "No contratada"], ["Licencia / regulación", "No obtenida"], ["Seguridad operativa", "Por diseñar"]]),
          el("div", { class: "cta" }, el("button", { class: "btn", type: "button", "data-a": "fundgate" }, "Solicitar autorización humana para paper trading")), el("p", { class: "note", "data-k": "fundgate" })),
        el("div", { class: "card" }, el("h3", {}, "Factsheet mensual (plantilla)"), el("p", { class: "note" }, "SIMULATED — esta plantilla seguirá marcada como simulada hasta que existan registros reales auditados.")));
      this.renderFondoOut();
      return box;
    }

    renderFondoOut() {
      if (!this.fondoOut) return;
      const r = fondo(this.fp);
      const row = (k, st) => [k, pct(st.anual, 1), pct(st.vol, 1), pct(st.var95, 2), pct(st.cvar95, 2)];
      this.fondoOut.replaceChildren(
        el("div", { class: "grid3" }, el("div", { class: "out" }, el("b", { class: "mono" }, usd(this.fp.aum)), el("span", {}, "AUM simulado inicial")),
          el("div", { class: "out" }, el("b", { class: "mono" }, usd(r.navFinal)), el("span", {}, "NAV simulado neto final")),
          el("div", { class: "out" }, el("b", { class: "mono bad" }, pct(r.maxDD, 1)), el("span", {}, "Máximo drawdown simulado"))),
        table(["Serie", "Retorno anual hipotético", "Volatilidad", "VaR 95% diario", "CVaR 95% diario"], [row("Bruto", r.bruto), row("Neto de fees y costos", r.neto), row("Neto · dentro de muestra (70%)", r.inSample), row("Neto · fuera de muestra (30%)", r.oos)]),
        el("p", { class: "note" }, `Metodología: ${r.dias} días sintéticos, regla de tendencia de 50 días con volatilidad objetivo, costos por rebalanceo, management fee diario y performance fee anual con high-water mark. Sesgos: datos sintéticos, sin impacto de mercado ni liquidez real, sin costos de custodia. ${SIM}.`));
    }
  }

  customElements.define("venture-n4", VentureN4);
})();
