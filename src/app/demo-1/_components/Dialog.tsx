"use client";

import { useEffect, useRef } from "react";

/** A native modal: focus stays inside, Escape and a tap outside close it. */
export function Dialog({ open, onClose, label, className, children }: { open: boolean; onClose: () => void; label: string; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={className}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      {open && children}
    </dialog>
  );
}
