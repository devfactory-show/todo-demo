import { Plus } from 'lucide-react';
import { useState, type FormEvent, type RefObject } from 'react';
import styles from './AddForm.module.css';

type Props = { onAdd: (title: string, dueDate: string | null) => void; inputRef: RefObject<HTMLInputElement | null> };

export default function AddForm({ onAdd, inputRef: input }: Props) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  // The button stays accent-coloured at rest; an empty submit just returns to the field.
  const canAdd = title.trim().length > 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    input.current?.focus();
    if (!canAdd) return;
    onAdd(title, dueDate || null);
    setTitle('');
    setDueDate('');
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        ref={input}
        className={styles.input}
        data-testid="add-input"
        type="text"
        name="title"
        placeholder="Add a task"
        aria-label="Add a task"
        autoComplete="off"
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <input
        className={styles.date}
        data-testid="add-date"
        type="date"
        name="dueDate"
        aria-label="Due date"
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
      />
      <button className={styles.button} data-testid="add-button" type="submit">
        <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
        Add
      </button>
    </form>
  );
}
