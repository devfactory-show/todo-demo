import { CircleAlert } from 'lucide-react';
import styles from './ErrorBanner.module.css';

type Props = { message: string; onRetry: () => void };

export default function ErrorBanner({ message, onRetry }: Props) {
  return (
    <div className={styles.banner} role="alert" data-testid="error-banner">
      <CircleAlert className={styles.icon} size={20} strokeWidth={1.75} aria-hidden="true" />
      <p className={styles.message}>{message}</p>
      <button type="button" className={styles.retry} data-testid="error-retry" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
