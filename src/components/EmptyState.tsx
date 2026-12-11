import styles from './EmptyState.module.css';

type Props = {
  /** "none": no tasks at all. Otherwise the filter that matched nothing. */
  kind: 'none' | 'active' | 'done';
};

const filtered = {
  active: 'No active tasks',
  done: 'Nothing done yet',
};

export default function EmptyState({ kind }: Props) {
  if (kind !== 'none') {
    return (
      <p className={styles.filtered} data-testid="empty-filtered">
        {filtered[kind]}
      </p>
    );
  }

  return (
    <div className={styles.empty} data-testid="empty-state">
      <svg className={styles.art} viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <circle className={styles.blob} cx="60" cy="62" r="52" />
        <rect className={styles.sheet} x="28" y="24" width="64" height="76" rx="12" />
        <circle className={styles.dot} cx="45" cy="46" r="7" />
        <path
          className={styles.tick}
          d="M41.5 46l2.7 2.7 5-5.4"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect className={styles.line} x="58" y="43" width="22" height="6" rx="3" />
        <circle className={styles.ring} cx="45" cy="68" r="6.5" strokeWidth="2" />
        <rect className={styles.line} x="58" y="65" width="16" height="6" rx="3" />
        <circle className={styles.ring} cx="45" cy="88" r="6.5" strokeWidth="2" />
        <rect className={styles.line} x="58" y="85" width="20" height="6" rx="3" />
        <circle className={styles.spark} cx="94" cy="30" r="4" />
        <circle className={styles.spark} cx="23" cy="86" r="3" />
      </svg>
      <p className={styles.heading}>Nothing to do yet</p>
      <p className={styles.hint}>Add your first task above</p>
    </div>
  );
}
