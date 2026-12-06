import { useState, type FormEvent } from 'react';
import { Check, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { MenuItem, MenuVariant } from '../data/menu';
import {
  KITCHEN_DISPLAY_PHONE,
  PACKING_CHARGE,
  buildWhatsAppUrl,
  type OrderMode,
} from '../data/kitchenConfig';
import { PaymentQrCard } from './PaymentQrCard';

export interface CartItem {
  key: string;
  item: MenuItem;
  variant?: MenuVariant;
  quantity: number;
}

interface OrderBagDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  orderMode: OrderMode;
  onOrderModeChange: (mode: OrderMode) => void;
  onUpdateQuantity: (itemId: string, variantId: string | undefined, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

interface ConfirmedOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  fulfillment: OrderMode;
  address: string;
  notes: string;
  lines: { label: string; quantity: number; lineTotal: number }[];
  itemsSubtotal: number;
  packingCharge: number;
  total: number;
}

export function OrderBagDrawer({
  isOpen,
  onClose,
  items,
  orderMode,
  onOrderModeChange,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: OrderBagDrawerProps) {
  const fulfillment = orderMode;
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const itemsSubtotal = items.reduce((sum, entry) => {
    const unitPrice = entry.variant ? entry.variant.price : entry.item.price;
    return sum + unitPrice * entry.quantity;
  }, 0);

  const packingCharge = items.length > 0 ? PACKING_CHARGE : 0;
  const grandTotal = itemsSubtotal + packingCharge;

  const totalCount = items.reduce((sum, entry) => sum + entry.quantity, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (!trimmedName) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[0-9+\-\s]{10,15}$/.test(trimmedPhone)) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (fulfillment === 'delivery' && !trimmedAddress) {
      setFormError('Please enter your Dombivli West delivery address or landmark.');
      return;
    }

    const orderNum = `RK-${Math.floor(1000 + Math.random() * 9000)}`;
    const summary: ConfirmedOrder = {
      orderNumber: orderNum,
      customerName: trimmedName,
      phone: trimmedPhone,
      fulfillment,
      address: trimmedAddress,
      notes: notes.trim(),
      lines: items.map((entry) => {
        const unitPrice = entry.variant ? entry.variant.price : entry.item.price;
        const label = entry.variant
          ? `${entry.item.name} (${entry.variant.label})`
          : entry.item.name;
        return {
          label,
          quantity: entry.quantity,
          lineTotal: unitPrice * entry.quantity,
        };
      }),
      itemsSubtotal,
      packingCharge,
      total: grandTotal,
    };

    setConfirmedOrder(summary);
    onClearCart();
  };

  const formatOrderLines = (order: ConfirmedOrder) =>
    [
      `Royal Kitchen (Dombivli West) — Order ${order.orderNumber}`,
      `Customer: ${order.customerName} (${order.phone})`,
      order.fulfillment === 'delivery'
        ? `Mode: Home Delivery — ${order.address}`
        : 'Mode: Take-Away (Royal Kitchen Counter, Dombivli West)',
      '',
      ...order.lines.map((l) => `${l.quantity}x ${l.label} — ₹${l.lineTotal}`),
      '',
      `Item Subtotal: ₹${order.itemsSubtotal}`,
      `Packing Charges: ₹${order.packingCharge}`,
      `Delivery Charge: ${
        order.fulfillment === 'delivery' ? 'Excluded (Payable separately)' : 'Take-Away (₹0)'
      }`,
      `Total Payable: ₹${order.total}`,
      order.notes ? `Note: ${order.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const handleCopySummary = async () => {
    if (!confirmedOrder) return;
    const textLines = formatOrderLines(confirmedOrder);

    try {
      await navigator.clipboard.writeText(textLines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const buildWhatsAppCheckoutUrl = () => {
    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();
    const trimmedNotes = notes.trim();

    const itemLines = items.map((entry) => {
      const unitPrice = entry.variant ? entry.variant.price : entry.item.price;
      const label = entry.variant
        ? `${entry.item.name} (${entry.variant.label})`
        : entry.item.name;
      return `• ${entry.quantity}x ${label} — ₹${unitPrice * entry.quantity}`;
    });

    const message = [
      'Royal Kitchen (Dombivli West) — New Order',
      `Mode: ${fulfillment === 'delivery' ? 'Home Delivery' : 'Take-Away'}`,
      trimmedName ? `Name: ${trimmedName}` : '',
      trimmedPhone ? `Phone: ${trimmedPhone}` : '',
      fulfillment === 'delivery' && trimmedAddress
        ? `Address: ${trimmedAddress}`
        : '',
      '',
      'Order Items:',
      ...itemLines,
      '',
      `Item Subtotal: ₹${itemsSubtotal}`,
      `Packing Charges: ₹${packingCharge}`,
      `Delivery Charge: ${
        fulfillment === 'delivery' ? 'Excluded (Payable separately)' : 'Take-Away (₹0)'
      }`,
      `Total Payable: ₹${grandTotal}`,
      trimmedNotes ? `Instructions: ${trimmedNotes}` : '',
    ]
      .filter((line, idx, arr) => {
        if (line !== '') return true;
        return idx > 0 && arr[idx - 1] !== '';
      })
      .join('\n');

    return buildWhatsAppUrl(message);
  };

  const handleNewOrder = () => {
    setConfirmedOrder(null);
    setCustomerName('');
    setPhone('');
    setAddress('');
    setNotes('');
    setFormError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1D1510]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Order Bag"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-[#E0D9CA] shadow-2xl">
        <div className="px-6 py-4 bg-white border-b border-[#E6E1D6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#33251D]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#33251D]">
              {confirmedOrder ? 'Order Confirmation' : 'Your Order Bag'}
            </h2>
            {!confirmedOrder && totalCount > 0 && (
              <span className="text-xs font-medium text-[#665B54] tabular-nums">
                ({totalCount} {totalCount === 1 ? 'item' : 'items'})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#5C5048] hover:bg-[#F4F1EA] hover:text-[#33251D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="bg-white border border-[#E6E1D6] rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2E6F40]">
                  Order Received
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#33251D] mt-1">
                  Order #{confirmedOrder.orderNumber} Confirmed
                </h3>
                <p className="text-sm text-[#665B54] mt-1">
                  Royal Kitchen · Dombivli West is preparing your fresh order.
                </p>
              </div>

              <div className="border-t border-b border-[#EFECE4] py-4 space-y-2.5 text-sm">
                {confirmedOrder.lines.map((line, index) => (
                  <div key={index} className="flex justify-between gap-3">
                    <span className="text-[#33251D]">
                      <span className="font-semibold tabular-nums">{line.quantity}×</span>{' '}
                      {line.label}
                    </span>
                    <span className="font-medium text-[#33251D] tabular-nums shrink-0">
                      ₹{line.lineTotal}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-sm text-[#5C5048]">
                <div className="flex justify-between">
                  <span>Item Subtotal</span>
                  <span className="tabular-nums">₹{confirmedOrder.itemsSubtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>Packing Charges</span>
                  <span className="tabular-nums">₹{confirmedOrder.packingCharge}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span className="font-medium text-[#856F39]">
                    {confirmedOrder.fulfillment === 'delivery'
                      ? 'Excluded'
                      : 'Not Applicable (Take-Away)'}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-[#33251D] pt-2 border-t border-[#EFECE4]">
                  <span>
                    Total Payable{' '}
                    {confirmedOrder.fulfillment === 'delivery' ? '(Excl. Delivery)' : ''}
                  </span>
                  <span className="tabular-nums">₹{confirmedOrder.total}</span>
                </div>
                <p className="pt-2">
                  <span className="font-medium text-[#33251D]">Customer:</span>{' '}
                  {confirmedOrder.customerName} · {confirmedOrder.phone}
                </p>
                <p>
                  <span className="font-medium text-[#33251D]">Mode:</span>{' '}
                  {confirmedOrder.fulfillment === 'delivery'
                    ? `Home Delivery — ${confirmedOrder.address}`
                    : 'Take-Away at Royal Kitchen Counter, Dombivli West'}
                </p>
                {confirmedOrder.notes && (
                  <p>
                    <span className="font-medium text-[#33251D]">Instructions:</span>{' '}
                    {confirmedOrder.notes}
                  </p>
                )}
              </div>

              <PaymentQrCard
                compact
                amount={confirmedOrder.total}
                orderNote={`Order ${confirmedOrder.orderNumber}`}
                orderNumber={confirmedOrder.orderNumber}
                customerName={confirmedOrder.customerName}
                customerPhone={confirmedOrder.phone}
                customerAddress={confirmedOrder.address}
                fulfillment={confirmedOrder.fulfillment}
              />

              <div className="flex flex-col gap-2.5 pt-2">
                <a
                  href={buildWhatsAppUrl(formatOrderLines(confirmedOrder))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#256D3F] text-white hover:bg-[#1E5933] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Send Order via WhatsApp ({KITCHEN_DISPLAY_PHONE})</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-[#33251D] text-[#33251D] bg-white hover:bg-[#F4F1EA] transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-[#2E6F40]" aria-hidden="true" />
                      <span>Order Receipt Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copy Order Summary</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNewOrder}
                  className="w-full min-h-[42px] px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#33251D] text-[#FAF9F6] hover:bg-[#4A362B] transition-colors"
                >
                  Back to Menu
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#F4F1EA] border border-[#E6E1D6] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#8C7742]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#33251D]">
                Your bag is empty
              </h3>
              <p className="text-sm text-[#665B54] max-w-xs mt-2 leading-relaxed">
                Select crispy dosas, appams, curries, biryanis, or hot masala chai from our Dombivli West kitchen.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-[40px] px-5 py-2 text-sm font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="space-y-3">
                {items.map((entry) => {
                  const unitPrice = entry.variant ? entry.variant.price : entry.item.price;
                  const lineTotal = unitPrice * entry.quantity;
                  return (
                    <li
                      key={entry.key}
                      className="bg-white border border-[#E6E1D6] rounded-xl p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-semibold text-[#33251D] leading-snug">
                            {entry.item.name}
                          </h4>
                          {entry.variant && (
                            <p className="text-xs text-[#665B54] mt-0.5">
                              Option: {entry.variant.label}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(entry.key)}
                          aria-label={`Remove ${entry.item.name}`}
                          className="text-[#8A7D74] hover:text-[#9E2A2B] p-1 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center bg-[#FAF9F6] border border-[#E0D9CA] rounded-lg overflow-hidden">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${entry.item.name}`}
                            onClick={() =>
                              onUpdateQuantity(entry.item.id, entry.variant?.id, -1)
                            }
                            className="w-8 h-8 inline-flex items-center justify-center text-[#33251D] hover:bg-[#EFECE4]"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold text-[#33251D] tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${entry.item.name}`}
                            onClick={() =>
                              onUpdateQuantity(entry.item.id, entry.variant?.id, 1)
                            }
                            className="w-8 h-8 inline-flex items-center justify-center text-[#33251D] hover:bg-[#EFECE4]"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#33251D] tabular-nums">
                          ₹{lineTotal}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <form onSubmit={handleSubmit} className="bg-white border border-[#E6E1D6] rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#33251D]">
                    Order Details · Take-Away &amp; Home Delivery Only
                  </h3>
                  <p className="text-xs text-[#665B54] mt-0.5">
                    No dine-in available. Pay via Cash or UPI on Home Delivery or at our Take-Away counter.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 p-1 bg-[#F4F1EA] rounded-lg" role="group" aria-label="Order fulfillment mode">
                  <button
                    type="button"
                    onClick={() => onOrderModeChange('delivery')}
                    className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      fulfillment === 'delivery'
                        ? 'bg-white text-[#33251D] shadow-sm'
                        : 'text-[#665B54] hover:text-[#33251D]'
                    }`}
                  >
                    Home Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => onOrderModeChange('takeaway')}
                    className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      fulfillment === 'takeaway'
                        ? 'bg-white text-[#33251D] shadow-sm'
                        : 'text-[#665B54] hover:text-[#33251D]'
                    }`}
                  >
                    Take-Away
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label htmlFor="rk-name" className="block text-xs font-medium text-[#4E4037] mb-1">
                      Full Name
                    </label>
                    <input
                      id="rk-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Rajesh Kulkarni"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                    />
                  </div>

                  <div>
                    <label htmlFor="rk-phone" className="block text-xs font-medium text-[#4E4037] mb-1">
                      Mobile Number
                    </label>
                    <input
                      id="rk-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 98200 00000"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                    />
                  </div>

                  {fulfillment === 'delivery' && (
                    <div>
                      <label htmlFor="rk-address" className="block text-xs font-medium text-[#4E4037] mb-1">
                        Dombivli West Address &amp; Landmark
                      </label>
                      <textarea
                        id="rk-address"
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Flat / Building name, Road, Near Landmark, Dombivli West"
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="rk-notes" className="block text-xs font-medium text-[#4E4037] mb-1">
                      Cooking Instructions (Optional)
                    </label>
                    <input
                      id="rk-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Less spicy, extra chutney"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-medium text-[#9E2A2B]" role="alert">
                    {formError}
                  </p>
                )}

                <div className="pt-2 border-t border-[#EFECE4] space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#5C5048]">
                    <span>Item Subtotal</span>
                    <span className="tabular-nums">₹{itemsSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-[#5C5048]">
                    <span>Packing Charges</span>
                    <span className="tabular-nums">₹{packingCharge}</span>
                  </div>
                  <div className="flex justify-between text-[#5C5048]">
                    <span>Delivery Charge</span>
                    <span className="font-medium text-[#856F39]">
                      {fulfillment === 'delivery' ? 'Excluded' : 'Take-Away (₹0)'}
                    </span>
                  </div>
                  {fulfillment === 'delivery' && (
                    <p className="text-[11px] text-[#7A6D63]">
                      Delivery charges are excluded and payable separately as per distance/actuals.
                    </p>
                  )}
                  <div className="flex justify-between text-base font-semibold text-[#33251D] pt-1 border-t border-[#EFECE4]">
                    <span>
                      Total Payable {fulfillment === 'delivery' ? '(Excl. Delivery)' : ''}
                    </span>
                    <span className="tabular-nums">₹{grandTotal}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="submit"
                    className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] active:scale-[0.99] transition-all"
                  >
                    Confirm Order · ₹{grandTotal}
                  </button>
                  <a
                    href={buildWhatsAppCheckoutUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#256D3F] rounded-lg hover:bg-[#1E5933] active:scale-[0.99] transition-all"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Proceed to WhatsApp Checkout</span>
                  </a>
                </div>
              </form>

              <PaymentQrCard
                compact
                amount={grandTotal}
                orderNote="Royal Kitchen Order"
                customerName={customerName}
                customerPhone={phone}
                customerAddress={address}
                fulfillment={fulfillment}
              />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
