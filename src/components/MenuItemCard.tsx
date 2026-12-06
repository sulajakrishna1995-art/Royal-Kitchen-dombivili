import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { MenuItem, MenuVariant } from '../data/menu';
import { DietaryMark } from './DietaryMark';

interface MenuItemCardProps {
  item: MenuItem;
  getCartQuantity: (itemId: string, variantId?: string) => number;
  onAddToCart: (item: MenuItem, variant?: MenuVariant) => void;
  onUpdateQuantity: (itemId: string, variantId: string | undefined, delta: number) => void;
}

export function MenuItemCard({
  item,
  getCartQuantity,
  onAddToCart,
  onUpdateQuantity,
}: MenuItemCardProps) {
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const activeVariant = item.variants ? item.variants[selectedVariantIndex] : undefined;
  const displayPrice = activeVariant ? activeVariant.price : item.price;
  const mrpNote = activeVariant?.mrpLabel ?? item.mrpLabel;
  const quantity = getCartQuantity(item.id, activeVariant?.id);

  return (
    <article className="group flex flex-col justify-between bg-[#FAF9F6]/92 backdrop-blur-md border border-white/30 rounded-xl p-5 shadow-[0_10px_30px_-14px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FAF9F6]/97 hover:border-[#E6C97A]/70 hover:shadow-[0_14px_36px_-14px_rgba(0,0,0,0.55)]">
      <div>
        <div className="flex items-center gap-2 text-xs text-[#6E6259] mb-2.5">
          <DietaryMark type={item.dietary} />
          {item.recommended && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#856F39]">Chef Recommended</span>
            </>
          )}
        </div>

        <h3 className="font-sans text-[16px] font-semibold text-[#33251D] leading-snug">
          {item.name}
        </h3>

        {item.description && (
          <p className="mt-1.5 text-[13.5px] text-[#665B54] leading-relaxed">
            {item.description}
          </p>
        )}

        {item.variants && item.variants.length > 0 && (
          <div className="mt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#7A6D63] mb-1.5">
              Select Option
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Options for ${item.name}`}>
              {item.variants.map((variant, idx) => {
                const isSelected = idx === selectedVariantIndex;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantIndex(idx)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742] ${
                      isSelected
                        ? 'bg-[#33251D] text-[#FAF9F6] border-[#33251D]'
                        : 'bg-[#FAF9F6] text-[#4E4037] border-[#E0D9CA] hover:border-[#8C7742]'
                    }`}
                  >
                    <span className="whitespace-nowrap">
                      {variant.label} — ₹{variant.price}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-[#EFECE4] flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-semibold text-[#33251D] tabular-nums">
            ₹{displayPrice}
          </span>
          {mrpNote && (
            <span className="text-[11px] text-[#7A6D63] whitespace-nowrap">
              ({mrpNote})
            </span>
          )}
        </div>

        {quantity === 0 ? (
          <button
            type="button"
            onClick={() => onAddToCart(item, activeVariant)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold tracking-wide text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        ) : (
          <div className="inline-flex items-center min-h-[40px] bg-[#F4F1EA] border border-[#D8CFBE] rounded-lg overflow-hidden shrink-0">
            <button
              type="button"
              aria-label={`Decrease quantity of ${item.name}`}
              onClick={() => onUpdateQuantity(item.id, activeVariant?.id, -1)}
              className="inline-flex items-center justify-center w-9 h-10 text-[#33251D] hover:bg-[#EAE4D7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8C7742]"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="w-8 text-center text-sm font-semibold text-[#33251D] tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity of ${item.name}`}
              onClick={() => onUpdateQuantity(item.id, activeVariant?.id, 1)}
              className="inline-flex items-center justify-center w-9 h-10 text-[#33251D] hover:bg-[#EAE4D7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8C7742]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
