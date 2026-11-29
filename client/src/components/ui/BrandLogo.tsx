import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = '', size = 'md' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`inline-flex items-center justify-center rounded-xl text-[#1E3A2E] ${
          size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
        }`}
      >
        <ShieldCheck className={size === 'sm' ? 'w-5 h-5 stroke-[1.9]' : 'w-6 h-6 stroke-[1.9]'} />
      </span>
      <span
        className={`font-serif font-semibold tracking-tight text-[#252823] ${
          size === 'sm' ? 'text-base' : 'text-[19px]'
        }`}
      >
        Identity Vault
      </span>
    </div>
  );
};
