import { Modal } from './Overlay';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary', onConfirm, onCancel, children }) {
  const danger = tone === 'danger';
  return (
    <Modal open onClose={onCancel} title={title} size="sm"
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onCancel} data-autofocus={danger ? '' : undefined}>{cancelLabel}</button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} data-autofocus={danger ? undefined : ''}>{confirmLabel}</button>
        </>
      )}>
      <div className="flex gap-3">
        {danger && <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"><AlertTriangle className="h-5 w-5" aria-hidden="true" /></span>}
        <div className="text-sm text-muted">{message}{children}</div>
      </div>
    </Modal>
  );
}
