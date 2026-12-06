import type { DietaryType } from '../data/menu';

interface DietaryMarkProps {
  type: DietaryType;
}

export function DietaryMark({ type }: DietaryMarkProps) {
  const isVeg = type === 'veg';
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5048]">
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[2px] border ${
          isVeg ? 'border-[#2E6F40]' : 'border-[#9A5B13]'
        }`}
      >
        {isVeg ? (
          <span className="w-1.5 h-1.5 rounded-full bg-[#2E6F40]" />
        ) : (
          <span className="w-0 h-0 border-l-[3.5px] border-l-transparent border-r-[3.5px] border-r-transparent border-b-[6px] border-b-[#9A5B13]" />
        )}
      </span>
      <span>{isVeg ? 'Pure Veg' : 'Contains Egg'}</span>
    </span>
  );
}
