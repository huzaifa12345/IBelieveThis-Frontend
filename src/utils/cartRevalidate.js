import { themeApi } from '../services/themeApi';

export const CART_REVALIDATE_TIMEOUT_MS = 5000;
export const PRICE_CONFIRM_FAILED = "We couldn't confirm current prices";
export const CART_UPDATED_NOTICE = 'Some items were updated: price changed / no longer available';

export function cartLineKey(item) {
  return `${item.id}::${item.selected_size || item.selectedSize || ''}`;
}

export function moneyValue(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function moneyCents(value) {
  return Math.round(moneyValue(value) * 100);
}

export function formatMoney(value) {
  return moneyValue(value).toFixed(2);
}

export function currentSalePrice(product) {
  return product?.discount_price || product?.price;
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function isMissingProductError(error) {
  const status = error?.response?.status;
  return status === 404 || error?.notFound === true;
}

export async function fetchCartProducts(items, timeoutMs = CART_REVALIDATE_TIMEOUT_MS) {
  const ids = [...new Set(items.map((item) => item.id).filter((id) => id != null))];
  if (ids.length === 0) return new Map();

  const results = await withTimeout(
    Promise.all(
      ids.map(async (id) => {
        try {
          const product = await themeApi.getProductById(id);
          if (!product || product.error || product.is_active === false) {
            return [String(id), null];
          }
          return [String(id), product];
        } catch (error) {
          if (isMissingProductError(error)) return [String(id), null];
          throw error;
        }
      })
    ),
    timeoutMs
  );

  return new Map(results);
}

export function applyCartRevalidation(items, productsById) {
  const nextItems = [];
  const priceChanges = [];
  const removed = [];

  for (const item of items) {
    const product = productsById.get(String(item.id));
    if (!product) {
      removed.push(item.name || `Item ${item.id}`);
      continue;
    }

    const nextPrice = currentSalePrice(product);
    if (moneyCents(item.price) !== moneyCents(nextPrice)) {
      priceChanges.push({
        name: product.name || item.name,
        oldPrice: formatMoney(item.price),
        newPrice: formatMoney(nextPrice),
      });
    }

    nextItems.push({
      ...item,
      name: product.name || item.name,
      price: nextPrice,
      discount_price: product.discount_price,
      stock_quantity: product.stock_quantity,
      sizes: product.sizes || item.sizes,
      image_url: product.image_url || item.image_url,
      images: product.images || item.images,
      is_active: product.is_active,
    });
  }

  return { nextItems, priceChanges, removed };
}

export function selectedSizeQuantity(product, selectedSize) {
  const sizes = Array.isArray(product?.sizes) ? product.sizes : [];
  if (!selectedSize || sizes.length === 0) return null;
  const match = sizes.find((entry) => {
    const label = typeof entry === 'string' ? entry : entry?.size;
    return String(label || '') === String(selectedSize);
  });
  if (!match || typeof match === 'string' || match.quantity == null) return null;
  const qty = Number(match.quantity);
  return Number.isFinite(qty) ? qty : null;
}

export function isProductOutOfStock(product, selectedSize) {
  const stockQty = Number(product?.stock_quantity);
  if (Number.isFinite(stockQty) && stockQty <= 0) return true;
  const sizeQty = selectedSizeQuantity(product, selectedSize);
  return sizeQty != null && sizeQty <= 0;
}
