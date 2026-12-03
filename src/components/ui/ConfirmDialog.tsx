import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  sqlPreview?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  sqlPreview,
  confirmLabel = 'Растау',
  cancelLabel = 'Болдырмау',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-[#111622] border border-[#26324B] rounded-lg overflow-hidden">
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#1F293D]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className={`w-5 h-5 shrink-0 ${danger ? 'text-rose-400' : 'text-amber-400'}`}
            />
            <h3 className="text-base font-semibold text-[#EEF2F7]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#68768F] hover:text-[#EEF2F7] transition-colors p-1"
            aria-label="Жабу"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <p className="text-sm text-[#9BA7BC] leading-relaxed">{description}</p>
          {sqlPreview && (
            <div className="bg-[#0A0D14] border border-[#1F293D] rounded-md p-3">
              <div className="text-xs text-[#68768F] mb-1.5">Орындалатын SQL командасы</div>
              <pre className="text-xs font-mono text-emerald-300 whitespace-pre-wrap break-all">
                {sqlPreview}
              </pre>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-[#0D121C] border-t border-[#1F293D]">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1C2538] border border-[#26324B] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
              danger
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {loading ? 'Орындалуда...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
