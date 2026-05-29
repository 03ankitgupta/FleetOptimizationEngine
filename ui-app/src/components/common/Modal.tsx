import { PropsWithChildren } from "react";
import { createPortal } from "react-dom";

interface ModalProps extends PropsWithChildren {
  title: string;
  onClose: () => void;
  showHeaderClose?: boolean;
}

export function Modal({ title, onClose, children, showHeaderClose = true }: ModalProps) {
  return createPortal(
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          {showHeaderClose && (
            <button className="rounded bg-slate-100 px-2 py-1 text-sm hover:bg-slate-200" onClick={onClose} type="button">
              Close
            </button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
