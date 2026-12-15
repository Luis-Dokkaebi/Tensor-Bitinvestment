/**
 * LAB 2 — FX Shield. Exposure, sensitivity and hedge scenarios for a single
 * foreign-currency cash flow. All inputs are user-provided (no live FX feed is
 * connected). Nothing here executes a hedge or promises protection; any
 * financial product requires legal, operational and licensing review.
 */

export type FlowDirection = 'receivable' | 'payable';

export interface FxInput {
  readonly baseCcy: string;
  readonly exposureCcy: string;
  /** Amount in exposure currency. */
  readonly amount: number;
  readonly direction: FlowDirection;
  readonly maturityDays: number;
  /** Spot: units of base currency per 1 unit of exposure currency. */
  readonly spot: number;
  readonly volAnnual: number;
  /** Simple annual rates. */
  readonly baseRate: number;
  readonly exposureRate: number;
  readonly hedgeRatio: number;
  readonly shocks: readonly number[];
}

export interface FxScenarioRow {
  readonly shock: number;
  readonly spotAtMaturity: number;
  readonly unhedgedPnl: number;
  readonly forwardHedgedPnl: number;
  readonly optionHedgedPnl: number;
}

export interface FxResult {
  readonly exposureBase: number;
  readonly sensitivityPer1Pct: number;
  readonly var95Base: number;
  readonly forwardRate: number;
  readonly forwardPoints: number;
  readonly optionType: 'put' | 'call';
  readonly optionPremiumBase: number;
  readonly optionStrike: number;
  readonly scenarios: readonly FxScenarioRow[];
  readonly hedgeIdeas: readonly string[];
  readonly disclaimer: string;
}

export function validateFxInput(i: FxInput): string[] {
  const errors: string[] = [];
  if (!/^[A-Z]{3}$/.test(i.baseCcy) || !/^[A-Z]{3}$/.test(i.exposureCcy)) errors.push('Las monedas deben ser códigos ISO de 3 letras.');
  if (i.baseCcy === i.exposureCcy) errors.push('La moneda base y la de exposición deben ser distintas.');
  if (!(i.amount > 0)) errors.push('El monto debe ser > 0.');
  if (!(i.maturityDays > 0 && i.maturityDays <= 3650)) errors.push('El vencimiento debe estar entre 1 y 3650 días.');
  if (!(i.spot > 0)) errors.push('El tipo de cambio spot debe ser > 0 (ingresado por el usuario; no hay feed conectado).');
  if (!(i.volAnnual > 0 && i.volAnnual < 3)) errors.push('La volatilidad anual debe estar entre 0 y 300%.');
  if (!(i.hedgeRatio >= 0 && i.hedgeRatio <= 1)) errors.push('El ratio de cobertura debe estar entre 0 y 1.');
  if (!(i.baseRate > -1 && i.exposureRate > -1)) errors.push('Las tasas deben ser > −100%.');
  return errors;
}

/** Standard normal CDF (Abramowitz–Stegun 7.1.26, |error| < 1.5e-7). */
export function normCdf(x: number): number {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  const erf = 1 - poly * Math.exp(-z * z);
  return x >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/** Covered interest parity with simple rates: F = S · (1 + r_base·τ) / (1 + r_exp·τ). */
export function forwardRate(spot: number, baseRate: number, exposureRate: number, years: number): number {
  return (spot * (1 + baseRate * years)) / (1 + exposureRate * years);
}

/** Garman–Kohlhagen price (base ccy per 1 unit of exposure ccy), continuously compounded rates. */
export function garmanKohlhagen(type: 'call' | 'put', spot: number, strike: number, years: number, vol: number, baseRate: number, exposureRate: number): number {
  const rd = Math.log(1 + baseRate);
  const rf = Math.log(1 + exposureRate);
  const sd = vol * Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rd - rf + (vol * vol) / 2) * years) / sd;
  const d2 = d1 - sd;
  return type === 'call'
    ? spot * Math.exp(-rf * years) * normCdf(d1) - strike * Math.exp(-rd * years) * normCdf(d2)
    : strike * Math.exp(-rd * years) * normCdf(-d2) - spot * Math.exp(-rf * years) * normCdf(-d1);
}

export function analyzeFx(i: FxInput): FxResult {
  const errors = validateFxInput(i);
  if (errors.length) throw new Error(errors.join(' '));
  const years = i.maturityDays / 365;
  const sign = i.direction === 'receivable' ? 1 : -1;
  const fwd = forwardRate(i.spot, i.baseRate, i.exposureRate, years);
  const optionType = i.direction === 'receivable' ? 'put' : 'call';
  const strike = fwd; // at-the-money forward
  const premium = garmanKohlhagen(optionType, i.spot, strike, years, i.volAnnual, i.baseRate, i.exposureRate) * i.amount * i.hedgeRatio;
  const scenarios = i.shocks.map((shock) => {
    const sT = i.spot * (1 + shock);
    const unhedged = sign * i.amount * (sT - i.spot);
    const forwardLeg = sign * i.amount * i.hedgeRatio * (fwd - sT);
    const payoff = optionType === 'put' ? Math.max(strike - sT, 0) : Math.max(sT - strike, 0);
    const optionLeg = i.amount * i.hedgeRatio * payoff - premium;
    return { shock, spotAtMaturity: sT, unhedgedPnl: unhedged, forwardHedgedPnl: unhedged + forwardLeg, optionHedgedPnl: unhedged + optionLeg };
  });
  return {
    exposureBase: sign * i.amount * i.spot,
    sensitivityPer1Pct: sign * i.amount * i.spot * 0.01,
    var95Base: 1.6449 * i.amount * i.spot * i.volAnnual * Math.sqrt(years),
    forwardRate: fwd,
    forwardPoints: fwd - i.spot,
    optionType,
    optionPremiumBase: premium,
    optionStrike: strike,
    scenarios,
    hedgeIdeas: [
      `Forward a ${i.maturityDays} días (${(i.hedgeRatio * 100).toFixed(0)}% del monto): fija ${fwd.toFixed(4)} ${i.baseCcy}/${i.exposureCcy}; renuncia al beneficio si la moneda se mueve a favor.`,
      `Opción ${optionType} ATM-forward: limita el lado adverso con prima estimada ${premium.toFixed(2)} ${i.baseCcy} (modelo Garman–Kohlhagen; requiere cotización real).`,
      'Cobertura natural: emparejar flujos en la misma moneda y vencimiento cuando sea posible.',
    ],
    disclaimer:
      'Análisis educativo con datos ingresados por el usuario. No ejecuta coberturas ni promete protección. Cualquier producto requiere revisión legal, operativa y de licencias aplicables.',
  };
}
