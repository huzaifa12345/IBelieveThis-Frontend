import { useCart } from '../context/CartContext';

const CartPriceNotice = () => {
  const {
    cartNotice,
    pricesConfirmed,
    revalidating,
    revalidateCart,
    shippingSettingsFailed,
    refreshShippingSettings,
  } = useCart();

  if (!cartNotice && pricesConfirmed && !revalidating && !shippingSettingsFailed) return null;

  return (
    <div className="alert alert-warning mb-4" role="status" data-cart-notice="true">
      {revalidating ? <p className="mb-0">Checking current prices…</p> : null}
      {!revalidating && cartNotice?.message ? <p className="mb-2">{cartNotice.message}</p> : null}
      {!revalidating && cartNotice?.priceChanges?.length ? (
        <ul className="mb-2">
          {cartNotice.priceChanges.map((change) => (
            <li key={`${change.name}-${change.oldPrice}-${change.newPrice}`}>
              {change.name}: ${change.oldPrice} -&gt; ${change.newPrice}
            </li>
          ))}
        </ul>
      ) : null}
      {!revalidating && cartNotice?.removed?.length ? (
        <p className="mb-2">No longer available: {cartNotice.removed.join(', ')}</p>
      ) : null}
      {shippingSettingsFailed ? (
        <p className="mb-2" data-tax-unconfirmed="true">We couldn't confirm tax and the order total.</p>
      ) : null}
      {!revalidating && (!pricesConfirmed || shippingSettingsFailed) ? (
        <button
          type="button"
          className="btn btn-sm btn-outline-dark"
          data-retry-prices="true"
          onClick={() => {
            revalidateCart();
            refreshShippingSettings();
          }}
        >
          Retry
        </button>
      ) : null}
    </div>
  );
};

export default CartPriceNotice;
