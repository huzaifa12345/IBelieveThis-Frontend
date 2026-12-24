import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';

const CartRouteRevalidator = () => {
  const location = useLocation();
  const { revalidateCart } = useCart();

  useEffect(() => {
    if (location.pathname === '/cart' || location.pathname === '/checkout') {
      revalidateCart();
    }
  }, [location.pathname, revalidateCart]);

  return null;
};

export default CartRouteRevalidator;
