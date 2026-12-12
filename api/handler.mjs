import { randomUUID } from 'node:crypto';

const MAX_TITLE = 200;
const MAX_BODY_BYTES = 10_000;

function send(res, status, body) {
  if (body === undefined) {
    res.statusCode = status;
    res.end();
    return;
  }
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (text.trim() === '') return {};
  const value = JSON.parse(text);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('not an object');
  }
  return value;
}

/** Returns a trimmed title, or null when the value is not a usable title. */
function cleanTitle(value) {
  if (typeof value !== 'string') return null;
  const title = value.trim();
  return title.length > 0 && title.length <= MAX_TITLE ? title : null;
}

const DUE_DATE_ERROR = 'The due date must be a calendar date in the form YYYY-MM-DD.';

/** Returns a YYYY-MM-DD string or null, or undefined when the value is not a calendar date. */
function cleanDueDate(value) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? value : undefined;
}

/**
 * The to-do API as a Node middleware `(req, res, next)`, with in-memory
 * storage. Dev (Vite) and production (server.mjs) mount the same handler.
 */
export function createTodoApi() {
  /** @type {{ id: string, title: string, done: boolean, dueDate: string | null, createdAt: string }[]} */
  let todos = [];

  return async function todoApi(req, res, next) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const { pathname } = url;
    if (pathname !== '/api' && !pathname.startsWith('/api/')) {
      next?.();
      return;
    }

    const match = pathname.match(/^\/api\/todos(?:\/([^/]+))?\/?$/);
    if (!match) {
      send(res, 404, { error: 'Not found.' });
      return;
    }
    const id = match[1] ? decodeURIComponent(match[1]) : undefined;
    const method = req.method ?? 'GET';

    try {
      if (id === undefined) {
        if (method === 'GET') return send(res, 200, todos);
        if (method === 'POST') {
          const body = await readJson(req);
          const title = cleanTitle(body.title);
          if (title === null) {
            return send(res, 400, { error: `A task needs a title of 1 to ${MAX_TITLE} characters.` });
          }
          const dueDate = 'dueDate' in body ? cleanDueDate(body.dueDate) : null;
          if (dueDate === undefined) return send(res, 400, { error: DUE_DATE_ERROR });
          const todo = {
            id: randomUUID(),
            title,
            done: false,
            dueDate,
            createdAt: new Date().toISOString(),
          };
          todos.push(todo);
          return send(res, 201, todo);
        }
        res.setHeader('allow', 'GET, POST');
        return send(res, 405, { error: 'Method not allowed.' });
      }

      const todo = todos.find((t) => t.id === id);
      if (method === 'PATCH' || method === 'DELETE') {
        if (!todo) return send(res, 404, { error: 'Task not found.' });
      }

      if (method === 'PATCH') {
        const body = await readJson(req);
        const next = {};
        if ('done' in body) {
          if (typeof body.done !== 'boolean') return send(res, 400, { error: '"done" must be true or false.' });
          next.done = body.done;
        }
        if ('title' in body) {
          const title = cleanTitle(body.title);
          if (title === null) {
            return send(res, 400, { error: `A task needs a title of 1 to ${MAX_TITLE} characters.` });
          }
          next.title = title;
        }
        if ('dueDate' in body) {
          const dueDate = cleanDueDate(body.dueDate);
          if (dueDate === undefined) return send(res, 400, { error: DUE_DATE_ERROR });
          next.dueDate = dueDate;
        }
        Object.assign(todo, next);
        return send(res, 200, todo);
      }

      if (method === 'DELETE') {
        todos = todos.filter((t) => t !== todo);
        return send(res, 204);
      }

      res.setHeader('allow', 'PATCH, DELETE');
      return send(res, 405, { error: 'Method not allowed.' });
    } catch {
      return send(res, 400, { error: 'The request body is not valid.' });
    }
  };
}
