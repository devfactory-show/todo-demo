import type { CSSProperties } from 'react';
import styles from './Header.module.css';

type Props = { total: number; done: number; status: 'loading' | 'ready' | 'error' };

function progressText({ total, done, status }: Props) {
  if (status === 'loading') return 'Loading your tasks';
  if (status === 'error' && total === 0) return 'Your tasks are not available';
  if (total === 0) return 'No tasks yet';
  return `${done} of ${total} done`;
}

export default function Header(props: Props) {
  const share = props.total === 0 ? 0 : props.done / props.total;

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>Today</h1>
      <p className={styles.progress} data-testid="progress" aria-live="polite">
        {progressText(props)}
      </p>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ '--share': share } as CSSProperties} />
      </div>
    </header>
  );
}
