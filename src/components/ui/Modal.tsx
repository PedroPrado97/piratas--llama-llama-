import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  footer,
  closable = true,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
  closable?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Guarda a função de fechar numa referência: assim o efeito abaixo roda só ao abrir/fechar,
  // e não a cada letra digitada (antes isso tirava o foco do campo de texto).
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const closableRef = useRef(closable);
  closableRef.current = closable;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    if (!ref.current?.contains(document.activeElement)) {
      const auto = ref.current?.querySelector<HTMLElement>("[autofocus], input");
      (auto ?? ref.current)?.focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && closableRef.current) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center p-2 sm:p-4"
          style={{ background: "rgba(20,12,9,.72)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && closable) onClose();
          }}
        >
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            className={`wood-plank relative flex max-h-[94dvh] w-full flex-col rounded-[22px] p-2 outline-none ${wide ? "max-w-5xl" : "max-w-xl"}`}
            style={{ border: "3px solid #1a0f0b", boxShadow: "0 30px 80px rgba(0,0,0,.6), inset 0 0 0 2px rgba(233,180,76,.35)" }}
            initial={{ y: 30, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 20, scale: 0.97, opacity: 0 }}
          >
            <div className="flex items-center justify-between gap-3 px-3 py-2">
              <h2 className="font-pirate text-3xl leading-none gold-text sm:text-4xl">{title}</h2>
              {closable && (
                <button className="icon-btn" onClick={onClose} aria-label="Fechar">
                  <X size={20} />
                </button>
              )}
            </div>
            <div className="parchment min-h-0 flex-1 overflow-y-auto rounded-[16px] p-3 sm:p-5">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 px-2 pt-2 pb-1">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
