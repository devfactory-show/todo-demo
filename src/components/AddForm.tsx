import { Plus } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import styles from './AddForm.module.css';

type Props = { onAdd: (title: string) => void };

export default function AddForm({ onAdd }: Props) {
  const [title, setTitle] = useState('');
  const input = useRef<HTMLInputElement>(null);
  // The button stays accent-coloured at rest; an empty submit just returns to the field.
  const canAdd = title.trim().length > 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    input.current?.focus();
    if (!canAdd) return;
    onAdd(title);
    setTitle('');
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
      <button className={styles.button} data-testid="add-button" type="submit">
        <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
        Add
      </button>
    </form>
  );
}
