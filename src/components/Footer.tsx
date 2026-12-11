import styles from './Footer.module.css';

type Props = { doneCount: number; onClearDone: () => void };

export default function Footer({ doneCount, onClearDone }: Props) {
  if (doneCount === 0) return null;
  return (
    <footer className={styles.footer}>
      <button type="button" className={styles.clear} data-testid="clear-done" onClick={onClearDone}>
        Clear done
      </button>
    </footer>
  );
}
