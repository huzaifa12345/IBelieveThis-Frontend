import { useEffect, useMemo, useState } from 'react';
import { setPageSeo } from '../utils/seo';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { Plus, Minus, Trash2, ShoppingBag, ArrowLeft, CreditCard } from 'lucide-react';
import { motion } from 'framer-motion';
import SideDrawer from '../components/SideDrawer';
import TopBar from '../components/TopBar';
import ThemeFooter from '../components/ThemeFooter';
import CartPriceNotice from '../components/CartPriceNotice';
import '../assets/css/Cart.css'; // Make sure this is the main CSS file

const Cart = () => {
  const { 
    items, 
    shippingMethod,
    setShippingMethod,
    shippingOptions,
    freeShippingThreshold,
    taxRate,
    taxRatePercent,
    shippingSettingsReady,
    shippingSettingsFailed,
    removeFromCart, 
    updateQuantity, 
    getCartTotal, 
    getCartItemsCount,
    getShippingCost,
    clearCart,
    pricesConfirmed,
    revalidating,
  } = useCart();

  const [sideDrawerOpen, setSideDrawerOpen] = useState(false);

  useEffect(() => {
    setPageSeo({
      title: 'Cart',
      description: 'Your IBelieveThis shopping cart.',
      path: '/cart',
      noindex: true,
    });
  }, []);

  const subtotal = getCartTotal();
  const itemsCount = getCartItemsCount();
  const shippingCost = getShippingCost(subtotal, shippingMethod);
  const totalsReady = shippingSettingsReady && !shippingSettingsFailed;
  const tax = subtotal * (taxRate || 0);
  const total = Math.max(0, subtotal + tax + shippingCost);

  if (items.length === 0) {
    return (
      <div className="cart-page-wrapper">
        <TopBar onMenuToggle={() => setSideDrawerOpen(true)} />
        <div className="container py-5 text-center empty-cart-container">
          <CartPriceNotice />
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="empty-cart-circle">
              <ShoppingBag size={80} />
            </div>
            <h1 className="navy-title mt-4">Your Cart is Empty</h1>
            <p className="text-muted mb-5">Browse motorcycle gear and add your favorites when you are ready.</p>
            <Link to="/all-products" className="industrial-btn-primary px-5">
               RETURN TO SHOP
            </Link>
          </motion.div>
        </div>
        <ThemeFooter />
        <SideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />
      </div>
    );
  }

  return (
    <div className="cart-page-wrapper">
      <TopBar onMenuToggle={() => setSideDrawerOpen(true)} />
      
      <div className="container py-5">
        <div className="cart-header-modern mb-4">
          <h2 className="navy-title">Cart</h2>
          <span className="item-count-badge">{itemsCount} Items Reserved</span>
        </div>
        <CartPriceNotice />

        <div className="row g-4">
          {/* Cart Items List */}
          <div className="col-lg-8">
            <div className="cart-items-card">
              {items.map((item) => {
                const lineKey = item.cartKey || `${item.id}::${item.selected_size || item.selectedSize || ''}`;
                const sizeLabel = item.selected_size || item.selectedSize;
                return (
                <div className="cart-item-row" key={lineKey}>
                  <div className="item-img-box">
                    <img src={item.images?.[0] || item.image_url || '/placeholder.png'} alt={item.name} />
                  </div>
                  
                  <div className="item-details">
                    <h5 className="item-name">{item.name}</h5>
                    <p className="item-sku">
                      SKU: IND-{String(item.id).slice(0, 5)}
                      {sizeLabel ? ` · Size: ${sizeLabel}` : ''}
                    </p>
                    <button className="remove-link" onClick={() => removeFromCart(lineKey)}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>

                  <div className="item-qty-control">
                    <div className="qty-stepper">
                      <button onClick={() => updateQuantity(lineKey, item.quantity - 1)} disabled={item.quantity <= 1}><Minus size={16}/></button>
                      <input type="text" value={item.quantity} readOnly />
                      <button onClick={() => updateQuantity(lineKey, item.quantity + 1)}><Plus size={16}/></button>
                    </div>
                  </div>

                  <div className="item-price-box text-end">
                    <span className="unit-price">${item.price}</span>
                    <h5 className="total-price">${(item.price * item.quantity).toFixed(2)}</h5>
                  </div>
                </div>
              );
              })}

              <div className="cart-footer-actions">
                <Link to="/all-products" className="btn-continue">
                  <ArrowLeft size={16} /> Continue Shopping
                </Link>
                <button className="btn-clear-all" onClick={clearCart}>
                  Clear Cart
                </button>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="col-lg-4">
            <div className="order-summary-card">
              <h4 className="summary-title">Order Summary</h4>
              
              <div className="summary-line">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
 
              <div className="summary-line vertical">
                <span>Shipping Method</span>
                <select 
                  className="cart-select" 
                  value={shippingMethod}
                  onChange={(e) => setShippingMethod(e.target.value)}
                >
                  {shippingOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} (${opt.cost})
                    </option>
                  ))}
                </select>
                {subtotal >= freeShippingThreshold && (
                  <small className="success-text">Order qualifies for FREE shipping!</small>
                )}
              </div>

              <div className={`summary-line${totalsReady ? '' : ' is-pending'}`} data-cart-tax="true">
                {totalsReady ? (
                  <>
                    <span>Tax ({Number(taxRatePercent || 0)}%)</span>
                    <span>${tax.toFixed(2)}</span>
                  </>
                ) : (
                  <>
                    <span className="summary-skel" aria-hidden="true" />
                    <span className="summary-skel" aria-hidden="true" />
                  </>
                )}
              </div>

              <div className="divider-dashed"></div>

              <div className={`summary-line total${totalsReady ? '' : ' is-pending'}`} data-cart-total="true">
                <span>Total Amount</span>
                {totalsReady ? (
                  <span className="total-val">${total.toFixed(2)}</span>
                ) : (
                  <span className="summary-skel summary-skel-total" aria-hidden="true" />
                )}
              </div>

              {pricesConfirmed && !revalidating ? (
                <Link to="/checkout" className="checkout-btn-full" data-continue-payment="true">
                  PROCEED TO CHECKOUT <CreditCard size={18} />
                </Link>
              ) : (
                <button type="button" className="checkout-btn-full" data-continue-payment="true" disabled>
                  PROCEED TO CHECKOUT <CreditCard size={18} />
                </button>
              )}

              <div className="trust-badges-cart mt-4">
                <img src="https://cdn-icons-png.flaticon.com/512/1162/1162499.png" alt="Secure" />
                <p>Secure SSL Encryption</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ThemeFooter />
      <SideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />
    </div>
  );
};

export default Cart;