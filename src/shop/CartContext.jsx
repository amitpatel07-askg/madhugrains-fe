import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { priceOf } from './catalog';

// The order list ("cart"): products and packs the visitor wants, kept in this browser until they send the order.
const CartContext = createContext(null);
const KEY = 'madhugrains-order-list';

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((i) => i && i.id && i.pack && i.qty > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  const [open, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* private mode: the list just isn't kept */
    }
  }, [items]);

  const add = useCallback((id, pack, qty = 1) => {
    setItems((list) => {
      const i = list.findIndex((x) => x.id === id && x.pack === pack);
      if (i < 0) return [...list, { id, pack, qty }];
      const next = [...list];
      next[i] = { ...next[i], qty: Math.min(999, next[i].qty + qty) };
      return next;
    });
    setLastAdded({ id, pack, at: Date.now() });
    setOpen(true);
  }, []);

  const setQty = useCallback((id, pack, qty) => {
    setItems((list) =>
      qty < 1
        ? list.filter((x) => !(x.id === id && x.pack === pack))
        : list.map((x) => (x.id === id && x.pack === pack ? { ...x, qty: Math.min(999, qty) } : x)),
    );
  }, []);

  const remove = useCallback((id, pack) => setQty(id, pack, 0), [setQty]);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((n, x) => n + x.qty, 0);
    const priced = items.every((x) => priceOf(x.id, x.pack) != null);
    const total = priced ? items.reduce((n, x) => n + x.qty * priceOf(x.id, x.pack), 0) : null;
    return { items, count, total, open, setOpen, add, setQty, remove, clear, lastAdded };
  }, [items, open, add, setQty, remove, clear, lastAdded]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
