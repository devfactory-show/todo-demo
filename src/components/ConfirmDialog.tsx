import { useId, type KeyboardEvent } from 'react';
import styles from './ConfirmDialog.module.css';

type Props = { title: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void };

export default function ConfirmDialog({ title, confirmLabel, onConfirm, onCancel }: Props) {
  const titleId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
      return;
    }
    if (event.key !== 'Tab') return;
    // Keep Tab inside the dialog: it has two buttons, first and last.
    const buttons = event.currentTarget.querySelectorAll('button');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={styles.overlay}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
        data-testid="confirm-dialog"
        onKeyDown={onKeyDown}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} data-testid="confirm-cancel" onClick={onCancel} autoFocus>
            Cancel
          </button>
          <button type="button" className={styles.confirm} data-testid="confirm-remove" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
