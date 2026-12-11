import styles from './Skeleton.module.css';

const widths = [styles.wide, styles.medium, styles.narrow];

export default function Skeleton() {
  return (
    <ul className={styles.list} data-testid="loading" aria-busy="true" aria-label="Loading tasks">
      {widths.map((width, index) => (
        <li key={index} className={styles.row}>
          <span className={styles.circle} />
          <span className={`${styles.bar} ${width}`} />
        </li>
      ))}
    </ul>
  );
}
