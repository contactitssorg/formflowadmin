import { useEffect, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';
import { statusStyles } from '../lib/utils';

export function Spinner() {
  return (
    <div className="flex justify-center py-24">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusStyles[status] ?? ''}`}>
      {status}
    </span>
  );
}

export function ProgressBar({ used, max }: { used: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  const color = pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-warning' : 'bg-primary';
  return (
    <div className="min-w-[110px]">
      <div className="mb-1 text-xs text-ink-muted">
        <span className="font-semibold text-ink">{used}</span> / {max}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-page">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="card relative w-full max-w-md p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-page"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmModal(props: {
  title: string; message: ReactNode; confirmLabel: string; busy?: boolean;
  onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal title={props.title} onClose={props.onClose}>
      <div className="text-sm text-ink-muted">{props.message}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-secondary" onClick={props.onClose}>Cancel</button>
        <button className="btn-danger" disabled={props.busy} onClick={props.onConfirm}>
          {props.busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {props.confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
