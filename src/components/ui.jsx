import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

// ---------- Modal ----------

export function Modal({ open, onClose, title, children, footer, width = 'max-w-lg' }) {
  const panel = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const first = panel.current?.querySelector('input, select, textarea, button[data-autofocus]');
    first?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#04110d]/70 p-0 sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`rise-in flex max-h-[92vh] w-full ${width} flex-col rounded-t-3xl border border-line-strong bg-solid shadow-[0_32px_64px_-24px_rgb(0_0_0/0.6)] sm:rounded-3xl`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          <button className="btn btn-ghost btn-icon -mr-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

// ---------- Confirm + toast ----------

const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [toasts, setToasts] = useState([]);

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setDialog({ ...opts, resolve });
      }),
    [],
  );

  const close = (result) => {
    dialog?.resolve(result);
    setDialog(null);
  };

  const toast = useCallback((message, tone = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  return (
    <FeedbackContext.Provider value={{ confirm, toast }}>
      {children}
      <Modal
        open={Boolean(dialog)}
        onClose={() => close(false)}
        title={dialog?.title ?? ''}
        width="max-w-md"
        footer={
          <>
            <button className="btn" onClick={() => close(false)}>
              {dialog?.cancelLabel ?? 'Cancel'}
            </button>
            <button
              data-autofocus
              className={`btn ${dialog?.tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => close(true)}
            >
              {dialog?.confirmLabel ?? 'Confirm'}
            </button>
          </>
        }
      >
        <div className="space-y-2 text-sm leading-relaxed text-muted">{dialog?.body}</div>
      </Modal>
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`rise-in pointer-events-auto rounded-2xl border bg-solid px-4 py-3 text-sm shadow-[0_16px_40px_-16px_rgb(0_0_0/0.5)] ${
              t.tone === 'error' ? 'border-berry/50 text-berry' : 'border-gold/30 text-ink'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  return useContext(FeedbackContext);
}

// ---------- Form controls ----------

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-1">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-10 shrink-0 rounded-full border transition-colors ${
          checked ? 'border-transparent bg-[var(--accent-fill)]' : 'border-line-strong bg-sunken'
        }`}
      >
        <span
          className={`absolute top-[3px] left-0 h-4 w-4 rounded-full bg-[#fff4e3] shadow-sm transition-transform duration-150 ease-out ${
            checked ? 'translate-x-[19px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </label>
  );
}

export function Segmented({ value, onChange, options, size = 'md' }) {
  return (
    <div className="inline-flex rounded-full border border-line bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full font-medium transition-colors ${size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm'} ${
            value === o.value ? 'bg-gold-soft text-ink shadow-[inset_0_0_0_1px_rgb(212_175_55/0.4)]' : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 rounded-full border border-gold/40 bg-gold-soft p-3 text-gold">
          <Icon size={20} strokeWidth={1.75} />
        </div>
      )}
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {/* w-fit so the flourish spans exactly the title's width. */}
        <div className="w-fit max-w-full">
          <h1 className="font-display text-4xl font-semibold tracking-tight">{title}</h1>
          <Flourish className="mt-3" />
        </div>
        {description && <p className="mt-3 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Triggers a file download of text content. */
export function downloadText(filename, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Opens a file picker and resolves with parsed JSON. */
export function pickJsonFile() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        resolve(JSON.parse(await file.text()));
      } catch {
        reject(new Error('That file is not valid JSON.'));
      }
    };
    input.click();
  });
}

/** A thin gold rule with a diamond at its centre, as wide as the title above it. */
export function Flourish({ className = '' }) {
  return (
    <div className={`flex w-full items-center gap-2 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-linear-to-r from-gold/0 to-gold" />
      <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
      <span className="h-px flex-1 bg-linear-to-r from-gold to-gold/0" />
    </div>
  );
}
