import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);
const API = process.env.REACT_APP_BACKEND_URL + "/api";

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [cartCount, setCartCount] = useState(0);
  const { user } = useAuth();

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart({ items: [], total: 0 });
      setCartCount(0);
      return;
    }
    try {
      const { data } = await axios.get(`${API}/cart`);
      setCart(data);
      setCartCount(data.items?.reduce((s, i) => s + i.quantity, 0) || 0);
    } catch {
      setCart({ items: [], total: 0 });
      setCartCount(0);
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productType, baseColor, size, quantity = 1, designId = null) => {
    await axios.post(`${API}/cart/add`, {
      product_type: productType,
      base_color: baseColor,
      design_id: designId,
      size,
      quantity,
    });
    await fetchCart();
  };

  const removeFromCart = async (itemId) => {
    await axios.delete(`${API}/cart/${itemId}`);
    await fetchCart();
  };

  const updateCartItem = async (itemId, quantity) => {
    await axios.put(`${API}/cart/${itemId}`, { quantity });
    await fetchCart();
  };

  const clearCart = async () => {
    await axios.delete(`${API}/cart`);
    await fetchCart();
  };

  return (
    <CartContext.Provider value={{ cart, cartCount, fetchCart, addToCart, removeFromCart, updateCartItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
