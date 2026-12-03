import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bm-card-panel w-full max-w-[330px] rounded-3xl p-6 flex flex-col items-center text-center">
        <div
          className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${
            destructive
              ? 'bg-red-500/20 border border-red-400/40 text-red-400'
              : 'bg-amber-400/20 border border-amber-300/40 text-amber-300'
          }`}
        >
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h3 className="font-display text-xl font-bold text-white mb-2">{title}</h3>
        <p className="text-sm text-indigo-100/80 mb-5 leading-relaxed">{message}</p>

        <div className="w-full grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="bm-btn-indigo min-h-[46px] rounded-2xl px-4 py-2.5 font-display font-bold text-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[46px] rounded-2xl px-4 py-2.5 font-display font-bold text-sm text-white shadow-lg ${
              destructive
                ? 'bg-gradient-to-b from-red-500 to-red-700 shadow-red-900/40'
                : 'bm-btn-purple'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
