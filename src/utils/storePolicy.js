/**
 * Shared shipping + return policy config.
 * Schema, FAQ, checkout display, Return Policy, and prerender must read this module.
 * Defaults apply only when the admin/settings value is missing.
 */

export const DEFAULT_SHIPPING_COST_USD = 0;
/** Fallback only when return_window_days is missing from settings. Owner window is 7 days. */
export const DEFAULT_RETURN_WINDOW_DAYS = 7;
/** Handling: min 0, max 3 days (orders processed within 3 days). */
export const HANDLING_DAYS = { min: 0, max: 3 };
/** Transit is unknown — omit transitTime from OfferShippingDetails. */
export const TRANSIT_DAYS = null;

const DEFAULT_RETURN_SHIPPING_RULE =
  'If the item is defective, damaged, or incorrect, we pay return shipping. If the return is for a change of mind, the customer pays return shipping unless we state otherwise in writing.';

function readSetting(settings, key) {
  if (!settings) return '';
  if (typeof settings.get === 'function') {
    const value = settings.get(key, '');
    return value == null ? '' : String(value).trim();
  }
  const value = settings[key];
  return value == null ? '' : String(value).trim();
}

function parseMoney(value, fallback) {
  if (value === '' || value == null) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 100) / 100;
}

function parseDays(value, fallback) {
  if (value === '' || value == null) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.round(n);
}

/**
 * @param {Record<string, unknown> | { shipping?: Record<string, unknown> }} settings
 */
export function getShippingConfig(settings = {}) {
  const nested = settings?.shipping && typeof settings.shipping === 'object' ? settings.shipping : null;
  const standardCost = parseMoney(
    nested?.standard_cost ?? readSetting(settings, 'shipping_standard_cost') ?? readSetting(settings, 'standard_cost'),
    DEFAULT_SHIPPING_COST_USD
  );
  const freeThreshold = parseMoney(
    nested?.free_threshold ?? readSetting(settings, 'shipping_free_threshold') ?? readSetting(settings, 'free_threshold'),
    0
  );
  const label =
    String(nested?.label || readSetting(settings, 'shipping_standard_label') || 'Standard Delivery').trim() ||
    'Standard Delivery';
  const taxPercent = parseMoney(
    nested?.tax_rate_percent ?? readSetting(settings, 'tax_rate_percent'),
    0
  );
  const taxRateRaw = nested?.tax_rate ?? readSetting(settings, 'tax_rate');
  const taxRate = Number.isFinite(Number(taxRateRaw)) && Number(taxRateRaw) >= 0
    ? Number(taxRateRaw)
    : taxPercent / 100;

  const alwaysFree = standardCost === 0 || freeThreshold === 0;
  const schemaRate = alwaysFree ? 0 : standardCost;

  return {
    standard_cost: standardCost,
    free_threshold: freeThreshold,
    label,
    tax_rate_percent: taxPercent,
    tax_rate: taxRate,
    currency: 'USD',
    country: 'US',
    alwaysFree,
    schemaRate,
    handlingDays: HANDLING_DAYS,
    transitDays: TRANSIT_DAYS,
  };
}

export function shippingCostForSubtotal(subtotal, settings = {}) {
  const config = getShippingConfig(settings);
  if (!subtotal || Number.isNaN(Number(subtotal))) return 0;
  if (Number(subtotal) >= config.free_threshold) return 0;
  return config.standard_cost;
}

export function getReturnConfig(settings = {}) {
  const days = parseDays(readSetting(settings, 'return_window_days'), DEFAULT_RETURN_WINDOW_DAYS);
  const storedRule = readSetting(settings, 'return_shipping_rule');
  const feeRaw = readSetting(settings, 'return_shipping_fees_amount');
  const fee = feeRaw === '' ? null : parseMoney(feeRaw, null);
  const hasFee = fee != null && Number.isFinite(fee) && fee > 0;

  return {
    days,
    country: 'US',
    changeOfMindShippingPaidBy: 'customer',
    defectShippingPaidBy: 'seller',
    shippingRule: storedRule || DEFAULT_RETURN_SHIPPING_RULE,
    returnShippingFeesAmount: hasFee ? fee : null,
  };
}

export function shippingPolicySummary(settings = {}) {
  const shipping = getShippingConfig(settings);
  const processDays = shipping.handlingDays?.max;
  const processLine =
    Number.isFinite(processDays) && processDays >= 0
      ? ` Orders are processed within ${processDays} days, and a tracking number is sent by email.`
      : ' A tracking number is sent by email.';
  if (shipping.alwaysFree || shipping.schemaRate === 0) {
    return `Shipping is free on every US order.${processLine}`;
  }
  return `US shipping is $${shipping.schemaRate.toFixed(2)} unless the order meets the free-shipping threshold in store settings.${processLine}`;
}

export function returnPolicySummary(settings = {}) {
  const returns = getReturnConfig(settings);
  return `Returns are accepted within ${returns.days} days. Contact us first; we provide the return address after approval. We pay return shipping when the item is defective, damaged, or incorrect. The customer pays return shipping for change-of-mind returns unless we state otherwise in writing.`;
}
