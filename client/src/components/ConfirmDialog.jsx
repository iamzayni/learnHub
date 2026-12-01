import { useEffect, useId, useRef } from 'react';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      const val = dialog.returnValue;
      dialog.returnValue = '';
      if (val === 'confirm') {
        onConfirm();
      } else {
        onCancel();
      }
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <h1 id={titleId} style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
        {title}
      </h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>{message}</p>
      <form method="dialog" className="dialog-actions">
        <button type="submit" value="cancel" className="btn btn-secondary" autoFocus>
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className={`btn ${variant === 'danger' ? 'btn-danger' : 'btn-primary'}`}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
