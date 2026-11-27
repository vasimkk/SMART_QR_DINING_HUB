import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { placeOrder } from '../services/api';

export function CartSummary({ cartItems, onUpdateQuantity, onClearCart, restaurantId = 1, restaurantName, tableNumber }) {
  const [submitting, setSubmitting] = useState(false);
  const total = cartItems.reduce((acc, item) => acc + item.effective_price * item.quantity, 0);

  if (cartItems.length === 0) return null;

  const handlePlaceOrder = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const order = await placeOrder(restaurantId, {
        table_number: parseInt(tableNumber, 10) || 1,
        items: cartItems.map((i) => ({
          menu_item_id: i.id,
          item_name: i.name,
          quantity: i.quantity,
          unit_price: i.effective_price
        }))
      });
      alert(`Order #${order.id} sent to kitchen for Table ${order.table_number}! Total: $${order.total_amount.toFixed(2)}.`);
      onClearCart();
    } catch (err) {
      alert(err.message || 'Could not place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="shrink-0 z-30 px-3 pb-2">
      <div className="bg-slate-950/95 backdrop-blur-md text-white p-3 rounded-2xl shadow-xl border border-orange-500/35 flex items-center justify-between animate-fadeIn">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center text-white font-bold text-sm shadow-xs">
            {cartItems.reduce((sum, i) => sum + i.quantity, 0)}
          </div>
          <div>
            <div className="text-xs text-slate-400">Order Total (Table {tableNumber || '1'}):</div>
            <div className="text-base font-extrabold text-white">${total.toFixed(2)}</div>
          </div>
        </div>

        <button
          onClick={handlePlaceOrder}
          disabled={submitting}
          className="py-2 px-4 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md text-xs flex items-center space-x-1.5 transition disabled:opacity-60"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{submitting ? 'Sending...' : 'Place Order'}</span>
        </button>
      </div>
    </div>
  );
}
