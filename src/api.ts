import type { Todo } from './types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: init?.body ? { 'content-type': 'application/json' } : undefined,
    });
  } catch {
    throw new Error('The server could not be reached.');
  }
  if (!res.ok) {
    let reason = 'The server refused the change.';
    try {
      const body = await res.json();
      if (typeof body?.error === 'string') reason = body.error;
    } catch {
      // keep the default reason
    }
    throw new Error(reason);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const listTodos = () => request<Todo[]>('/api/todos');

export const createTodo = (title: string, dueDate: string | null = null) =>
  request<Todo>('/api/todos', { method: 'POST', body: JSON.stringify({ title, dueDate }) });

export const updateTodo = (id: string, changes: Partial<Pick<Todo, 'title' | 'done' | 'dueDate'>>) =>
  request<Todo>(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });

export const deleteTodo = (id: string) =>
  request<void>(`/api/todos/${encodeURIComponent(id)}`, { method: 'DELETE' });
