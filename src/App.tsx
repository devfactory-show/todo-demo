import { useState } from 'react';
import styles from './App.module.css';
import AddForm from './components/AddForm';
import EmptyState from './components/EmptyState';
import ErrorBanner from './components/ErrorBanner';
import Filters from './components/Filters';
import Footer from './components/Footer';
import Header from './components/Header';
import Skeleton from './components/Skeleton';
import TaskList from './components/TaskList';
import TasksLeft from './components/TasksLeft';
import type { Filter } from './types';
import { useTodos } from './useTodos';

export default function App() {
  const { items, status, notice, add, toggle, rename, remove, clearDone } = useTodos();
  const [filter, setFilter] = useState<Filter>('all');

  // A task that is on its way out no longer counts.
  const counted = items.filter((i) => !i.leaving);
  const doneCount = counted.filter((i) => i.done).length;
  const counts: Record<Filter, number> = {
    all: counted.length,
    active: counted.length - doneCount,
    done: doneCount,
  };
  const shown = items.filter((i) => filter === 'all' || (filter === 'done' ? i.done : !i.done));

  return (
    <main className={styles.page}>
      <Header total={counted.length} done={doneCount} status={status} />

      <section className={styles.card} aria-label="Your tasks">
        <AddForm onAdd={(title) => void add(title)} />
        {notice && <ErrorBanner message={notice.message} onRetry={notice.retry} />}
        <Filters value={filter} counts={counts} onChange={setFilter} />

        {status === 'loading' ? (
          <Skeleton />
        ) : shown.length > 0 ? (
          <TaskList
            items={shown}
            onToggle={(key) => void toggle(key)}
            onRename={(key, title) => void rename(key, title)}
            onRemove={(key) => void remove(key)}
          />
        ) : status === 'ready' ? (
          <EmptyState kind={counted.length === 0 || filter === 'all' ? 'none' : filter} />
        ) : null}

        {counted.length > 0 && <TasksLeft count={counts.active} />}
        <Footer doneCount={doneCount} onClearDone={clearDone} />
      </section>
    </main>
  );
}
