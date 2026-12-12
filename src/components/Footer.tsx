import { useRef, useState } from 'react';
import ConfirmDialog from './ConfirmDialog';
import styles from './Footer.module.css';

type Props = { total: number; doneCount: number; onClearDone: () => void; onClearAll: () => void };

export default function Footer({ total, doneCount, onClearDone, onClearAll }: Props) {
  const [confirming, setConfirming] = useState(false);
  const clearAllRef = useRef<HTMLButtonElement>(null);
  if (total === 0) return null;

  const cancel = () => {
    setConfirming(false);
    clearAllRef.current?.focus();
  };
  const confirm = () => {
    setConfirming(false);
    onClearAll();
  };

  return (
    <footer className={styles.footer}>
      {doneCount > 0 && (
        <button type="button" className={styles.clear} data-testid="clear-done" onClick={onClearDone}>
          Clear done
        </button>
      )}
      <button
        ref={clearAllRef}
        type="button"
        className={`${styles.clear} ${styles.clearAll}`}
        data-testid="clear-all"
        onClick={() => setConfirming(true)}
      >
        Clear all
      </button>
      {confirming && (
        <ConfirmDialog
          title="Remove all tasks?"
          confirmLabel="Remove all"
          onConfirm={confirm}
          onCancel={cancel}
        />
      )}
    </footer>
  );
}
