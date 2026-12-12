import { Check, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { formatCreated, formatDue, isOverdue, todayKey } from '../dates';
import type { TodoItem } from '../useTodos';
import styles from './TaskRow.module.css';

type Props = {
  item: TodoItem;
  onToggle: (key: string) => void;
  onRename: (key: string, title: string) => void;
  onSetDueDate: (key: string, dueDate: string | null) => void;
  onRemove: (key: string) => void;
};

export default function TaskRow({ item, onToggle, onRename, onSetDueDate, onRemove }: Props) {
  const hintId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.title);
  const title = useRef<HTMLButtonElement>(null);
  const editor = useRef<HTMLInputElement>(null);
  const finished = useRef(false);
  const wasEditing = useRef(false);

  useEffect(() => {
    if (editing) {
      editor.current?.focus();
      editor.current?.select();
    } else if (wasEditing.current) {
      title.current?.focus();
    }
    wasEditing.current = editing;
  }, [editing]);

  function startEditing() {
    if (item.pending || item.leaving) return;
    finished.current = false;
    setDraft(item.title);
    setEditing(true);
  }

  function finish(save: boolean) {
    if (finished.current) return;
    finished.current = true;
    if (save) onRename(item.key, draft);
    setEditing(false);
  }

  function onEditorKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      finish(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      finish(false);
    }
  }

  function onTitleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      startEditing();
    }
  }

  const overdue = item.dueDate !== null && !item.done && isOverdue(item.dueDate, todayKey());

  const className = [
    styles.row,
    item.entering ? styles.entering : '',
    item.leaving ? styles.leaving : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li className={className} data-testid="task-row" aria-hidden={item.leaving || undefined}>
      <div className={styles.inner}>
        <label className={styles.check}>
          <input
            className={styles.checkbox}
            data-testid="task-checkbox"
            type="checkbox"
            checked={item.done}
            disabled={item.pending || item.leaving}
            aria-label={`Mark “${item.title}” as ${item.done ? 'not done' : 'done'}`}
            onChange={() => onToggle(item.key)}
          />
          <span className={styles.box} aria-hidden="true">
            <Check className={styles.tick} size={18} strokeWidth={2.5} />
          </span>
        </label>

        <div className={styles.body}>
          {editing ? (
            <input
              ref={editor}
              className={styles.editor}
              data-testid="task-edit-input"
              type="text"
              aria-label="Edit task"
              maxLength={200}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onEditorKeyDown}
              onBlur={() => finish(true)}
            />
          ) : (
            <button
              ref={title}
              type="button"
              className={`${styles.title} ${item.done ? styles.done : ''}`}
              data-testid="task-title"
              aria-describedby={hintId}
              onDoubleClick={startEditing}
              onKeyDown={onTitleKeyDown}
            >
              {item.title}
            </button>
          )}
          {item.createdAt && (
            <span className={styles.created} data-testid="task-created">
              Created {formatCreated(item.createdAt)}
            </span>
          )}
        </div>
        <span id={hintId} className={styles.hint}>
          Double-click or press Enter to edit
        </span>

        {item.dueDate !== null &&
          (overdue ? (
            <span className={styles.overdue} data-testid="task-overdue">
              Overdue: {formatDue(item.dueDate)}
            </span>
          ) : (
            <span
              className={`${styles.due} ${item.done ? styles.dueDone : ''}`}
              data-testid="task-due"
            >
              Due {formatDue(item.dueDate)}
            </span>
          ))}

        <input
          className={styles.date}
          data-testid="task-date"
          type="date"
          aria-label={`Due date for “${item.title}”`}
          value={item.dueDate ?? ''}
          disabled={item.pending || item.leaving}
          onChange={(event) => onSetDueDate(item.key, event.target.value || null)}
        />

        <button
          type="button"
          className={styles.delete}
          data-testid="task-delete"
          aria-label={`Delete “${item.title}”`}
          disabled={item.pending || item.leaving}
          onClick={() => onRemove(item.key)}
        >
          <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
