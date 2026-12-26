import { vi } from 'vitest';
import type { Todo } from '../src/types';

export type FakeApi = {
  todos: Todo[];
  /** Makes the next request that matches `method` answer 500. */
  failNext: (method: string) => void;
  calls: string[];
};

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

/** Replaces `fetch` with an in-memory copy of the API's contract. */
export function installFakeApi(seed: Array<Pick<Todo, 'title'> & Partial<Todo>> = []): FakeApi {
  let counter = 0;
  const make = (t: Pick<Todo, 'title'> & Partial<Todo>): Todo => ({
    id: t.id ?? `id-${++counter}`,
    title: t.title,
    done: t.done ?? false,
    dueDate: t.dueDate ?? null,
    createdAt: t.createdAt,
  });

  const api: FakeApi = {
    todos: seed.map(make),
    calls: [],
    failNext: (method) => failing.add(method.toUpperCase()),
  };
  const failing = new Set<string>();

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase();
      const path = String(input);
      api.calls.push(`${method} ${path}`);
      if (failing.delete(method)) return json(500, { error: 'The server is unavailable.' });

      const id = path.match(/^\/api\/todos\/(.+)$/)?.[1];
      const body = init?.body ? JSON.parse(String(init.body)) : {};

      if (path === '/api/todos' && method === 'GET') return json(200, api.todos);
      if (path === '/api/todos' && method === 'POST') {
        const todo = make({ title: body.title, dueDate: body.dueDate ?? null, createdAt: new Date().toISOString() });
        api.todos.push(todo);
        return json(201, todo);
      }
      const todo = api.todos.find((t) => t.id === id);
      if (!todo) return json(404, { error: 'Task not found.' });
      if (method === 'PATCH') {
        Object.assign(todo, body);
        return json(200, todo);
      }
      if (method === 'DELETE') {
        api.todos = api.todos.filter((t) => t !== todo);
        return json(204);
      }
      return json(405, { error: 'Method not allowed.' });
    }),
  );

  return api;
}
