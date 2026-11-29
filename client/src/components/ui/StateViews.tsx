import React from 'react';

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center min-h-[280px] gap-3">
    <div className="w-7 h-7 rounded-full border-2 border-[#E2DDD0] border-t-[#1E3A2E] animate-spin" />
    <span className="text-xs text-[#5A5E55] font-medium">{label}</span>
  </div>
);

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-10 sm:p-12 text-center shadow-card">
    <div className="w-12 h-12 rounded-2xl bg-[#F3EEDB] border border-[#E2DDD0] text-[#5A5E55] flex items-center justify-center mx-auto mb-3.5">
      {icon}
    </div>
    <h3 className="text-base font-serif font-semibold text-[#252823]">{title}</h3>
    <p className="text-xs sm:text-sm text-[#5A5E55] mt-1.5 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-5 flex items-center justify-center gap-2">{action}</div>}
  </div>
);
