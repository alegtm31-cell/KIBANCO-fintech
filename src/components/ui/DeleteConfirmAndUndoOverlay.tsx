import React, { useEffect } from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';

export const DeleteConfirmAndUndoOverlay: React.FC = () => {
  const {
    pendingDelete,
    undoToast,
    confirmPendingDelete,
    cancelPendingDelete,
    undoLastDelete,
    dismissUndoToast,
  } = useFinanceStore();

  useEffect(() => {
    if (!pendingDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelPendingDelete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete, cancelPendingDelete]);

  return (
    <>
      {/* Compact Delete Confirmation Dialog */}
      {pendingDelete && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="kb-delete-confirm-title"
          aria-describedby="kb-delete-confirm-detail"
          className="kb-backdrop-enter fixed inset-0 z-50 bg-[#162235]/50 flex items-center justify-center p-4"
          onClick={cancelPendingDelete}
        >
          <div
            className="kb-modal-enter w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FBECEC] text-[#9E3B3B] flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2
                  id="kb-delete-confirm-title"
                  className="text-sm font-bold text-[#162235]"
                >
                  {pendingDelete.title}
                </h2>
                <p
                  id="kb-delete-confirm-detail"
                  className="text-xs text-[#526480] leading-relaxed"
                >
                  {pendingDelete.detail}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={cancelPendingDelete}
                className="py-2.5 px-3 rounded-xl bg-[#EDF2F8] text-xs font-bold text-[#162235] hover:bg-[#E8EFFA] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                autoFocus
                onClick={confirmPendingDelete}
                className="py-2.5 px-3 rounded-xl bg-[#9E3B3B] hover:brightness-95 text-xs font-bold text-white transition-all"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Undo Snackbar (positioned clear of the bottom-right FAB) */}
      {undoToast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[86px] z-40 flex justify-center">
          <div className="w-full max-w-xl pl-4 pr-[72px]">
            <div
              key={undoToast.id}
              role="status"
              aria-live="polite"
              className="kb-toast-enter pointer-events-auto rounded-xl bg-[#30476B] text-white px-3.5 py-2.5 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-medium truncate">
                {undoToast.message}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={undoLastDelete}
                  className="px-2.5 py-1 rounded-lg bg-white/18 hover:bg-white/28 text-xs font-bold text-white inline-flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Deshacer
                </button>
                <button
                  type="button"
                  onClick={dismissUndoToast}
                  aria-label="Cerrar aviso"
                  className="p-1 rounded-lg text-[#C7D5EB] hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
