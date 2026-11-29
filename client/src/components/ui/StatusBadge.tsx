import React from 'react';

type BadgeTone = 'forest' | 'sage' | 'amber' | 'rose' | 'stone';

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = 'sage',
  children,
  className = '',
}) => {
  const tones: Record<BadgeTone, string> = {
    forest: 'bg-[#EAF0EC] text-[#1E3A2E] border-[#C7CBB8]',
    sage: 'bg-[#F0F2EA] text-[#3E5245] border-[#D5DAC8]',
    amber: 'bg-[#FDF6E2] text-[#8A5A12] border-[#EED9A7]',
    rose: 'bg-[#FDF2F2] text-[#9B2C2C] border-[#F0C8C8]',
    stone: 'bg-[#F2EFE6] text-[#5A5E55] border-[#DFD9C9]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
