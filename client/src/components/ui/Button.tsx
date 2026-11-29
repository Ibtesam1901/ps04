import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  pill?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  pill = false,
  className = '',
  children,
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A2E]/30 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] shadow-sm hover:shadow-md',
    secondary: 'bg-[#E8E4D8] hover:bg-[#DDD7C6] text-[#252823]',
    outline: 'bg-[#FFFDF7] hover:bg-[#F3EEDB] text-[#252823] border border-[#DDD7C6]',
    ghost: 'bg-transparent hover:bg-[#E8E4D8]/60 text-[#252823]',
    danger: 'bg-[#FDF2F2] hover:bg-[#FBE4E4] text-[#9B2C2C] border border-[#F2CACA]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-xs sm:text-[13px]',
    lg: 'px-6 py-3 text-sm',
  };

  const radius = pill ? 'rounded-full' : 'rounded-xl';

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${radius} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
