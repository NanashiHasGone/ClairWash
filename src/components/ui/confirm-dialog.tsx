"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  noteLabel?: string;
  requiresNote?: boolean;
  showNote?: boolean;
  isSubmitting?: boolean;
  onConfirm: (note?: string) => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Kembali",
  noteLabel,
  requiresNote = false,
  showNote = true,
  isSubmitting = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [note, setNote] = useState("");

  const handleClose = useCallback(() => {
    setNote("");
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, handleClose]);

  if (!open) {
    return null;
  }

  const trimmedNote = note.trim();
  const canConfirm =
    !isSubmitting && (!showNote || !requiresNote || trimmedNote.length > 0);

  const handleConfirm = () => {
    onConfirm(trimmedNote || undefined);
    setNote("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy-900/50 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="w-full max-w-md rounded-t-[14px] bg-white p-5 shadow-xl sm:rounded-card sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="confirm-dialog-title" className="text-lg font-semibold text-navy-900">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Tutup dialog"
            disabled={isSubmitting}
            onClick={handleClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-body transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-60"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <p id="confirm-dialog-description" className="mt-2 text-sm leading-relaxed text-body">
          {description}
        </p>

        {showNote ? (
          <div className="mt-5">
            <Textarea
              label={noteLabel ?? (requiresNote ? "Alasan" : "Alasan (opsional)")}
              name="confirm-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder={requiresNote ? "Tuliskan alasan Anda" : "Boleh dikosongkan"}
              hint={requiresNote ? "Alasan wajib diisi." : undefined}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className={buttonStyles("secondary")}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm}
            className={buttonStyles("primary")}
          >
            {isSubmitting ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
