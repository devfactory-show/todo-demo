import styles from './TasksLeft.module.css';

type Props = { count: number };

export default function TasksLeft({ count }: Props) {
  return (
    <p className={styles.left} data-testid="tasks-left">
      {count} {count === 1 ? 'task' : 'tasks'} left
    </p>
  );
}
