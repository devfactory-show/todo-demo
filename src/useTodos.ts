import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from './api';
import type { Todo } from './types';

/** A task as the screen holds it: the server's fields plus view state. */
export type TodoItem = Todo & {
  /** Stable React key, kept when a temporary id is swapped for the server's. */
  key: string;
  /** Created locally, not confirmed by the server yet. */
  pending?: boolean;
  entering?: boolean;
  leaving?: boolean;
};

export type Notice = { message: string; retry: () => void };
type Status = 'loading' | 'ready' | 'error';

export const EXIT_MS = 180;

const reducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const fromServer = (todo: Todo): TodoItem => ({ ...todo, key: todo.id });

export function useTodos() {
  const [items, setItems] = useState<TodoItem[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [notice, setNotice] = useState<Notice | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const tempCounter = useRef(0);

  const patch = useCallback((key: string, changes: Partial<TodoItem>) => {
    setItems((current) => current.map((i) => (i.key === key ? { ...i, ...changes } : i)));
  }, []);

  const load = useCallback(async () => {
    setNotice(null);
    setStatus('loading');
    try {
      setItems((await api.listTodos()).map(fromServer));
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      setNotice({ message: describe(error, 'load your tasks'), retry: () => void load() });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const fail = useCallback((error: unknown, doing: string, retry: () => void) => {
    setNotice({ message: describe(error, doing), retry });
  }, []);

  const add = useCallback(
    async (rawTitle: string, dueDate: string | null = null) => {
      const title = rawTitle.trim();
      if (!title) return;
      setNotice(null);
      const key = `new-${++tempCounter.current}`;
      const temporary: TodoItem = {
        id: key,
        key,
        title,
        done: false,
        dueDate,
        createdAt: new Date().toISOString(),
        pending: true,
        entering: !reducedMotion(),
      };
      setItems((current) => [...current, temporary]);
      try {
        const created = await api.createTodo(title, dueDate);
        patch(key, { ...created, pending: false });
      } catch (error) {
        setItems((current) => current.filter((i) => i.key !== key));
        fail(error, `add “${title}”`, () => void add(title, dueDate));
      }
    },
    [fail, patch],
  );

  const toggle = useCallback(
    async (key: string) => {
      const item = itemsRef.current.find((i) => i.key === key);
      if (!item || item.pending) return;
      setNotice(null);
      const done = !item.done;
      patch(key, { done });
      try {
        await api.updateTodo(item.id, { done });
      } catch (error) {
        patch(key, { done: item.done });
        fail(error, 'save that change', () => void toggle(key));
      }
    },
    [fail, patch],
  );

  const rename = useCallback(
    async (key: string, rawTitle: string) => {
      const item = itemsRef.current.find((i) => i.key === key);
      const title = rawTitle.trim();
      if (!item || item.pending || !title || title === item.title) return;
      setNotice(null);
      patch(key, { title });
      try {
        await api.updateTodo(item.id, { title });
      } catch (error) {
        patch(key, { title: item.title });
        fail(error, 'rename that task', () => void rename(key, title));
      }
    },
    [fail, patch],
  );

  const setDueDate = useCallback(
    async (key: string, dueDate: string | null) => {
      const item = itemsRef.current.find((i) => i.key === key);
      if (!item || item.pending || item.leaving || item.dueDate === dueDate) return;
      setNotice(null);
      patch(key, { dueDate });
      try {
        await api.updateTodo(item.id, { dueDate });
      } catch (error) {
        patch(key, { dueDate: item.dueDate });
        fail(error, 'save that change', () => void setDueDate(key, dueDate));
      }
    },
    [fail, patch],
  );

  const remove = useCallback(
    async (key: string) => {
      const index = itemsRef.current.findIndex((i) => i.key === key);
      const item = itemsRef.current[index];
      if (!item || item.pending || item.leaving) return;
      setNotice(null);
      patch(key, { leaving: true });
      const exit = wait(reducedMotion() ? 0 : EXIT_MS);
      void exit.then(() => setItems((current) => current.filter((i) => i.key !== key)));
      try {
        await api.deleteTodo(item.id);
      } catch (error) {
        await exit;
        setItems((current) => {
          if (current.some((i) => i.key === key)) {
            return current.map((i) => (i.key === key ? { ...i, leaving: false } : i));
          }
          const copy = [...current];
          copy.splice(Math.min(index, copy.length), 0, { ...item, leaving: false, entering: false });
          return copy;
        });
        fail(error, 'delete that task', () => void remove(key));
      }
    },
    [fail, patch],
  );

  const clearDone = useCallback(() => {
    for (const item of itemsRef.current) {
      if (item.done) void remove(item.key);
    }
  }, [remove]);

  const clearAll = useCallback(() => {
    for (const item of itemsRef.current) void remove(item.key);
  }, [remove]);

  return { items, status, notice, add, toggle, rename, setDueDate, remove, clearDone, clearAll };
}

function describe(error: unknown, doing: string) {
  const reason = error instanceof Error ? error.message : 'Something went wrong.';
  return `Couldn’t ${doing}. ${reason}`;
}
