/**
 * Authoritative catalog product prices mirrored on the backend.
 * Used as a fallback price oracle if the Supabase `products` table has not been seeded yet,
 * ensuring checkout never trusts client-submitted product prices.
 */
const TRUSTED_CATALOG_PRICES: Record<string, number> = {
  'msp-sofa-01': 58500,
  'msp-sofa-02': 94000,
  'msp-sofa-03': 42500,
  'msp-sofa-04': 112000,
  'msp-sofa-05': 64500,
  'msp-takht-01': 46000,
  'msp-takht-02': 51500,
  'msp-takht-03': 39500,
  'msp-takht-04': 54500,
  'msp-takht-05': 49800,
  'msp-teapoy-01': 16800,
  'msp-teapoy-02': 21500,
  'msp-teapoy-03': 24900,
  'msp-teapoy-04': 22800,
  'msp-teapoy-05': 19400,
  'msp-divan-01': 48500,
  'msp-divan-02': 59000,
  'msp-divan-03': 44800,
  'msp-divan-04': 54000,
  'msp-divan-05': 52500,
  'msp-dining-01': 86000,
  'msp-dining-02': 54000,
  'msp-dining-03': 118000,
  'msp-dining-04': 61500,
  'msp-dining-05': 92000,
  'msp-bed-01': 68500,
  'msp-bed-02': 62000,
  'msp-bed-03': 96500,
  'msp-bed-04': 49500,
  'msp-bed-05': 74500,
  'msp-cupboard-01': 52500,
  'msp-cupboard-02': 44000,
  'msp-cupboard-03': 41500,
  'msp-cupboard-04': 48500,
  'msp-cupboard-05': 39500,
  'msp-wardrobe-01': 89500,
  'msp-wardrobe-02': 58000,
  'msp-wardrobe-03': 124000,
  'msp-wardrobe-04': 76000,
  'msp-wardrobe-05': 92500,
  'msp-table-01': 34500,
  'msp-table-02': 19800,
  'msp-table-03': 46500,
  'msp-table-04': 23000,
  'msp-table-05': 26800,
  'msp-other-01': 36500,
  'msp-other-02': 38900,
  'msp-other-03': 43000,
  'msp-other-04': 34900,
  'msp-other-05': 27500,
  'msp-other-06': 32500,
};

export function resolveTrustedUnitPrice(
  productId: string,
  dbPriceMap: Map<string, number>
): number | null {
  if (dbPriceMap.has(productId)) {
    return dbPriceMap.get(productId)!;
  }
  if (Object.prototype.hasOwnProperty.call(TRUSTED_CATALOG_PRICES, productId)) {
    return TRUSTED_CATALOG_PRICES[productId];
  }
  return null;
}
