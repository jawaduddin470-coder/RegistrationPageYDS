import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        'text-display-hero',
        'text-display-section',
        'text-display-statement',
        'text-display-card',
      ],
      rounded: ['rounded-editorial', 'rounded-panel', 'rounded-monument'],
      shadow: ['shadow-editorial', 'shadow-chamber', 'shadow-gold', 'shadow-glass'],
    },
  },
});

/** Combines Tailwind CSS classes cleanly while preserving custom design-system tokens. */
export function cn(...inputs: ClassValue[]) {
  return customTwMerge(clsx(inputs));
}
