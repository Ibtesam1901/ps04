import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'stone' | 'forest';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  variant = 'surface',
  padding = 'md',
  className = '',
  children,
  ...props
}) => {
  const variants: Record<NonNullable<CardProps['variant']>, string> = {
    surface: 'bg-[#FFFDF7] border border-[#E2DDD0] text-[#252823] shadow-card',
    stone: 'bg-[#F3EEDB]/75 border border-[#E2DDD0] text-[#252823]',
    forest: 'bg-[#1E3A2E] border border-[#1E3A2E] text-[#FFFDF7] shadow-editorial',
  };

  const paddings: Record<NonNullable<CardProps['padding']>, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <div
      className={`rounded-2xl transition-all duration-200 ${variants[variant]} ${paddings[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
