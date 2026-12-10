import { BUSINESS_CONFIG } from '../config/business';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat(BUSINESS_CONFIG.currency.locale, {
    style: 'currency',
    currency: BUSINESS_CONFIG.currency.code,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
