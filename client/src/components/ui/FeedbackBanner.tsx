import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

interface FeedbackBannerProps {
  type: 'success' | 'error';
  message: string;
  onDismiss?: () => void;
}

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({ type, message, onDismiss }) => {
  const isSuccess = type === 'success';
  return (
    <div
      className={`px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-3 animate-fade-in-up ${
        isSuccess
          ? 'bg-[#EAF0EC] border-[#C7CBB8] text-[#1E3A2E]'
          : 'bg-[#FDF2F2] border-[#F0C8C8] text-[#9B2C2C]'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-[#1E3A2E] shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-[#9B2C2C] shrink-0" />
        )}
        <span className="font-medium leading-relaxed">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="opacity-60 hover:opacity-100 p-1 rounded-lg transition-opacity cursor-pointer"
          aria-label="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
