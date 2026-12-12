import type { TodoItem } from '../useTodos';
import TaskRow from './TaskRow';
import styles from './TaskList.module.css';

type Props = {
  items: TodoItem[];
  onToggle: (key: string) => void;
  onRename: (key: string, title: string) => void;
  onSetDueDate: (key: string, dueDate: string | null) => void;
  onRemove: (key: string) => void;
};

export default function TaskList({ items, ...handlers }: Props) {
  return (
    <ul className={styles.list} aria-label="Tasks">
      {items.map((item) => (
        <TaskRow key={item.key} item={item} {...handlers} />
      ))}
    </ul>
  );
}
