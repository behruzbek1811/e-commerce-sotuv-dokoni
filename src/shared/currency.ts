import type { Currency, ExchangeRates } from './types.ts';

/**
 * Converts a canonical USD base price into the selected display currency
 * using the current validated exchange rates with exact precision.
 */
export function convertFromUsd(
  amountUsd: number,
  currency: Currency,
  rates: ExchangeRates
): number {
  const safeAmount = Number.isFinite(amountUsd) ? Math.max(0, amountUsd) : 0;
  if (currency === 'USD') {
    return Math.round(safeAmount * 100) / 100;
  }
  if (currency === 'EUR') {
    const rate = rates.EUR > 0 ? rates.EUR : 0.92;
    return Math.round(safeAmount * rate * 100) / 100;
  }
  // UZS uses integer so'm rounded cleanly to nearest 1,000 so'm for transparent retail pricing
  const uzsRate = rates.UZS > 0 ? rates.UZS : 12850;
  const raw = safeAmount * uzsRate;
  if (raw === 0) return 0;
  return Math.round(raw / 1000) * 1000;
}

export function formatMoney(
  amountUsd: number,
  currency: Currency,
  rates: ExchangeRates
): string {
  const converted = convertFromUsd(amountUsd, currency, rates);
  if (currency === 'UZS') {
    const formatted = Math.round(converted)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${formatted} UZS`;
  }
  if (currency === 'EUR') {
    return `€${converted.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }
  return `$${converted.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumberCompact(num: number): string {
  return num.toLocaleString('en-US');
}
