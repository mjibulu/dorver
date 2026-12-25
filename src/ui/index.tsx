import {
  createContext, useCallback, useContext, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type FormEvent, type ReactNode,
} from "react";
import { X } from "lucide-react";
import { Flag } from "./flag";

export const initials = (name: string) => name.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase();

const discs = ["#f9cfc8", "#e6c5dc", "#c7dbf3", "#f7dcae", "#c9ead9", "#d9d2f5"];
/** The same person always gets the same colour. */
const discOf = (name: string) => discs[[...name].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) % 9973, 7) % discs.length];

export function Avatar({ name, size = 36, online, country }: { name: string; size?: number; online?: boolean; country?: string }) {
  return (
    <span className={`avatar${country ? " flagged" : ""}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.35), "--disc": discOf(name) } as CSSProperties} aria-hidden="true">
      {initials(name)}
      {online !== undefined && <span className={`dot${online ? " on" : ""}`} />}
      {country && <Flag country={country} />}
    </span>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; side?: string };

export function IconButton({ label, side, className = "", type = "button", ...props }: IconButtonProps) {
  return <button {...props} type={type} className={`icon-btn ${className}`} aria-label={label} data-tip={label} data-side={side} />;
}

/** A button that opens a list of actions. Closes on a choice, Escape or a click elsewhere. */
export function Menu({ label, trigger, side, position = "", className = "icon-btn", children }: {
  label: string; trigger: ReactNode; side?: string; position?: string; className?: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>(".menu button")?.focus();
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return (
    <div
      className="menu-wrap"
      ref={root}
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
          button.current?.focus();
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const items = [...root.current!.querySelectorAll<HTMLElement>(".menu button")];
          const next = items.indexOf(document.activeElement as HTMLElement) + (event.key === "ArrowDown" ? 1 : -1);
          items.at(next % items.length)?.focus();
        }
      }}
      onBlur={(event) => { if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false); }}
    >
      <button
        ref={button} type="button" className={className} aria-label={label} data-tip={className.includes("icon-btn") ? label : undefined}
        data-side={side} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      {open && <div className={`menu ${position}`} id={id} onClick={(event) => { if ((event.target as Element).closest("button")) { setOpen(false); button.current?.focus(); } }}>{children}</div>}
    </div>
  );
}

export function Modal({ title, onClose, className, children }: { title: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={className} aria-labelledby={id} onClose={onClose} onClick={(event) => { if (event.target === ref.current) ref.current.close(); }}>
      <div className="form">
        <div className="row-between">
          <h2 id={id}>{title}</h2>
          <IconButton label="Close" side="end" onClick={() => ref.current?.close()}><X size={18} /></IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, text, action, onConfirm, onClose }: { title: string; text: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn danger" onClick={() => { onConfirm(); onClose(); }}>{action}</button>
      </div>
    </Modal>
  );
}

/** Reads a form's fields as trimmed text and keeps the page from reloading. */
export const submitted = (handler: (values: Record<string, string>) => void) => (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  handler(Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value).trim()])));
};

export const Dots = ({ label }: { label: string }) => <span className="dots" role="img" aria-label={label}><i /><i /><i /></span>;

interface Toast { text: string; undo?: () => void }
const ToastContext = createContext<(text: string, undo?: () => void) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((text: string, undo?: () => void) => setToast({ text, undo }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.undo ? 8000 : 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext value={show}>
      {children}
      <div role="status">
        {toast && (
          <div className="toast">
            {toast.text}
            {toast.undo ? <button type="button" onClick={() => { toast.undo?.(); setToast(null); }}>Undo</button> : <span />}
          </div>
        )}
      </div>
    </ToastContext>
  );
}

/** Shrinks a chosen picture so it fits in the browser's storage. */
export async function readPicture(file: File, size: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.8);
}

/** Black or white, whichever reads better on the colour. */
export function textOn(color: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(color.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05) >= 4.5 ? "#ffffff" : "#1d1b20";
}
