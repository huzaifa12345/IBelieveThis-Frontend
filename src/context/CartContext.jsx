import { createContext, useContext, useReducer, useEffect, useState, useCallback, useRef } from 'react';
import { themeApi } from '../services/themeApi';
import { getShippingConfig, shippingCostForSubtotal } from '../utils/storePolicy';
import { readInitialSettings } from '../utils/initialData';
import { trackAddToCart } from '../utils/metaPixel';
import { gaAddToCart } from '../utils/ga4';
import { trackSiteAddToCart } from '../utils/siteAnalytics';
import {
  applyCartRevalidation,
  CART_UPDATED_NOTICE,
  fetchCartProducts,
  PRICE_CONFIRM_FAILED,
} from '../utils/cartRevalidate';

const CartContext = createContext();

const POLICY_SHIPPING = getShippingConfig({});
const DEFAULT_SHIPPING = {
  standard_cost: POLICY_SHIPPING.standard_cost,
  free_threshold: POLICY_SHIPPING.free_threshold,
  label: POLICY_SHIPPING.label,
  // Missing settings must not invent a tax rate.
  tax_rate_percent: 0,
  tax_rate: 0,
};

function shippingFromEmbeddedSettings() {
  const settings = readInitialSettings();
  if (!settings || settings.tax_rate_percent == null || settings.tax_rate_percent === '') return null;
  const taxPercent = Number(settings.tax_rate_percent);
  if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) return null;
  const policy = getShippingConfig(settings);
  return {
    standard_cost: policy.standard_cost,
    free_threshold: policy.free_threshold,
    label: policy.label,
    tax_rate_percent: taxPercent,
    tax_rate: Number.isFinite(policy.tax_rate) && policy.tax_rate >= 0 ? policy.tax_rate : taxPercent / 100,
  };
}

const BOOT_SHIPPING = shippingFromEmbeddedSettings();

const cartLineKey = (item) => `${item.id}::${item.selected_size || item.selectedSize || ''}`;

const EMPTY_CART_STATE = {
  items: [],
  isOpen: false,
  shippingMethod: 'standard',
};

function readStoredCartState() {
  if (typeof window === 'undefined') return EMPTY_CART_STATE;
  try {
    const raw = window.localStorage.getItem('cart');
    if (!raw) return EMPTY_CART_STATE;
    const parsed = JSON.parse(raw);
    return {
      items: Array.isArray(parsed?.items) ? parsed.items : [],
      isOpen: false,
      shippingMethod: parsed?.shippingMethod || 'standard',
    };
  } catch (error) {
    console.error('Error loading cart from localStorage:', error);
    return EMPTY_CART_STATE;
  }
}

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_TO_CART': {
      const incomingKey = cartLineKey(action.payload);
      const existingItem = state.items.find((item) => cartLineKey(item) === incomingKey);

      if (existingItem) {
        return {
          ...state,
          items: state.items.map((item) =>
            cartLineKey(item) === incomingKey
              ? { ...item, quantity: item.quantity + action.payload.quantity }
              : item
          )
        };
      }

      return {
        ...state,
        items: [...state.items, { ...action.payload, cartKey: incomingKey }]
      };
    }

    case 'REMOVE_FROM_CART':
      return {
        ...state,
        items: state.items.filter((item) => cartLineKey(item) !== action.payload)
      };

    case 'UPDATE_QUANTITY':
      return {
        ...state,
        items: state.items.map((item) =>
          cartLineKey(item) === action.payload.key
            ? { ...item, quantity: action.payload.quantity }
            : item
        )
      };

    case 'CLEAR_CART':
      return {
        ...state,
        items: []
      };

    case 'TOGGLE_CART':
      return {
        ...state,
        isOpen: !state.isOpen
      };

    case 'SET_CART_OPEN':
      return {
        ...state,
        isOpen: action.payload
      };

    case 'SET_CART_ITEMS':
      return {
        ...state,
        items: action.payload
      };

    case 'SET_SHIPPING_METHOD':
      return {
        ...state,
        shippingMethod: action.payload
      };

    default:
      return state;
  }
};

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, EMPTY_CART_STATE, readStoredCartState);
  const [shippingConfig, setShippingConfig] = useState(BOOT_SHIPPING || DEFAULT_SHIPPING);
  const [shippingSettingsReady, setShippingSettingsReady] = useState(Boolean(BOOT_SHIPPING));
  const [shippingSettingsFailed, setShippingSettingsFailed] = useState(false);
  const [pricesConfirmed, setPricesConfirmed] = useState(() => readStoredCartState().items.length === 0);
  const [revalidating, setRevalidating] = useState(false);
  const [cartNotice, setCartNotice] = useState(null);
  const itemsRef = useRef(state.items);
  const revalidateSeq = useRef(0);
  itemsRef.current = state.items;

  const refreshShippingSettings = useCallback(async () => {
    try {
      const data = await themeApi.getShippingSettings();
      if (!data?.shipping) {
        throw new Error('Shipping settings missing');
      }
      const policy = getShippingConfig({ shipping: data.shipping });
      const taxPercent = Number(data.shipping.tax_rate_percent);
      const taxRate = Number(data.shipping.tax_rate);
      const safePercent =
        Number.isFinite(taxPercent) && taxPercent >= 0 && taxPercent <= 100
          ? taxPercent
          : 0;
      setShippingConfig({
        standard_cost: policy.standard_cost,
        free_threshold: policy.free_threshold,
        label: policy.label,
        tax_rate_percent: safePercent,
        tax_rate: Number.isFinite(taxRate) && taxRate >= 0 ? taxRate : safePercent / 100,
      });
      setShippingSettingsReady(true);
      setShippingSettingsFailed(false);
      return true;
    } catch (error) {
      console.warn('Shipping settings unavailable:', error.message);
      setShippingConfig((prev) => ({
        ...prev,
        tax_rate_percent: 0,
        tax_rate: 0,
      }));
      setShippingSettingsReady(false);
      setShippingSettingsFailed(true);
      return false;
    }
  }, []);

  useEffect(() => {
    refreshShippingSettings();
  }, [refreshShippingSettings]);

  const revalidateCart = useCallback(async () => {
    const items = itemsRef.current;
    const seq = ++revalidateSeq.current;
    if (!items.length) {
      setPricesConfirmed(true);
      setRevalidating(false);
      setCartNotice(null);
      return true;
    }

    setRevalidating(true);
    setPricesConfirmed(false);
    try {
      const productsById = await fetchCartProducts(items);
      if (seq !== revalidateSeq.current) return false;
      const { nextItems, priceChanges, removed } = applyCartRevalidation(items, productsById);
      dispatch({ type: 'SET_CART_ITEMS', payload: nextItems });
      if (priceChanges.length || removed.length) {
        setCartNotice({
          message: CART_UPDATED_NOTICE,
          priceChanges,
          removed,
        });
      } else {
        setCartNotice((prev) => (prev?.message === PRICE_CONFIRM_FAILED ? null : prev));
      }
      setPricesConfirmed(true);
      return true;
    } catch {
      if (seq !== revalidateSeq.current) return false;
      setCartNotice({
        message: PRICE_CONFIRM_FAILED,
        priceChanges: [],
        removed: [],
      });
      setPricesConfirmed(false);
      return false;
    } finally {
      if (seq === revalidateSeq.current) setRevalidating(false);
    }
  }, []);

  useEffect(() => {
    revalidateCart();
  }, [revalidateCart]);

  // Initial state already comes from localStorage, so the first persist cannot wipe a saved cart.
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify({
      items: state.items,
      shippingMethod: state.shippingMethod,
    }));
  }, [state.items, state.shippingMethod]);

  const shippingOptions = [
    {
      id: 'standard',
      label: shippingConfig.label,
      cost: shippingConfig.standard_cost,
    },
  ];

  const addToCart = (product, quantity = 1) => {
    const selected_size = product.selected_size || product.selectedSize || null;
    dispatch({
      type: 'ADD_TO_CART',
      payload: {
        ...product,
        quantity,
        selected_size,
        selectedSize: selected_size,
      },
    });
    try {
      trackAddToCart(product, quantity);
      gaAddToCart(product, quantity);
      trackSiteAddToCart(product, quantity);
    } catch {
      /* analytics optional */
    }
  };

  const removeFromCart = (productOrKey) => {
    const key =
      typeof productOrKey === 'string'
        ? productOrKey
        : cartLineKey(productOrKey);
    dispatch({ type: 'REMOVE_FROM_CART', payload: key });
  };

  const updateQuantity = (productOrKey, quantity) => {
    const key =
      typeof productOrKey === 'string'
        ? productOrKey
        : cartLineKey(productOrKey);
    if (quantity <= 0) {
      removeFromCart(key);
    } else {
      dispatch({ type: 'UPDATE_QUANTITY', payload: { key, quantity } });
    }
  };

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
  };

  const toggleCart = () => {
    dispatch({ type: 'TOGGLE_CART' });
  };

  const setCartOpen = (isOpen) => {
    dispatch({ type: 'SET_CART_OPEN', payload: isOpen });
  };

  const setShippingMethod = (methodId) => {
    const isValid = shippingOptions.some((o) => o.id === methodId);
    dispatch({
      type: 'SET_SHIPPING_METHOD',
      payload: isValid ? methodId : 'standard'
    });
  };

  const getCartTotal = () => {
    return state.items.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const getCartItemsCount = () => {
    return state.items.reduce((total, item) => total + item.quantity, 0);
  };

  const getShippingCost = (subtotal) => shippingCostForSubtotal(subtotal, { shipping: shippingConfig });

  const value = {
    ...state,
    shippingOptions,
    freeShippingThreshold: shippingConfig.free_threshold,
    taxRate: shippingConfig.tax_rate,
    taxRatePercent: shippingConfig.tax_rate_percent,
    shippingSettingsReady,
    shippingSettingsFailed,
    shippingConfig,
    refreshShippingSettings,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    toggleCart,
    setCartOpen,
    setShippingMethod,
    getCartTotal,
    getCartItemsCount,
    getShippingCost,
    pricesConfirmed,
    revalidating,
    cartNotice,
    revalidateCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
