// @vitest-environment node
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTodoApi } from '../api/handler.mjs';

let server: Server;
let base: string;

beforeEach(async () => {
  const api = createTodoApi();
  server = createServer((req, res) =>
    api(req, res, () => {
      res.statusCode = 418;
      res.end('not the api');
    }),
  );
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
});

const post = (title: unknown) =>
  fetch(`${base}/api/todos`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title }),
  });

const patch = (id: string, body: unknown) =>
  fetch(`${base}/api/todos/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('todo API', () => {
  it('starts with an empty list', async () => {
    const res = await fetch(`${base}/api/todos`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });

  it('lists a created item', async () => {
    const created = await post('  Buy oat milk ');
    expect(created.status).toBe(201);
    const item = await created.json();
    expect(item).toMatchObject({ title: 'Buy oat milk', done: false });
    expect(typeof item.id).toBe('string');

    const list = await (await fetch(`${base}/api/todos`)).json();
    expect(list).toEqual([item]);
  });

  it('refuses an empty or missing title', async () => {
    for (const title of ['', '   ', undefined, 42]) {
      const res = await post(title);
      expect(res.status).toBe(400);
      expect(await res.json()).toHaveProperty('error');
    }
  });

  it('toggles done with PATCH', async () => {
    const item = await (await post('Water the plants')).json();

    const done = await patch(item.id, { done: true });
    expect(done.status).toBe(200);
    expect(await done.json()).toMatchObject({ id: item.id, done: true });

    const undone = await patch(item.id, { done: false });
    expect(await undone.json()).toMatchObject({ done: false });
  });

  it('renames with PATCH', async () => {
    const item = await (await post('Water the plants')).json();
    const res = await patch(item.id, { title: 'Water the ferns' });
    expect(await res.json()).toMatchObject({ title: 'Water the ferns' });
  });

  it('refuses a bad PATCH and an unknown id', async () => {
    const item = await (await post('Call Sam')).json();
    expect((await patch(item.id, { done: 'yes' })).status).toBe(400);
    expect((await patch(item.id, { title: ' ' })).status).toBe(400);
    expect((await patch('missing', { done: true })).status).toBe(404);
  });

  it('stores the time a task was created', async () => {
    const before = Date.now();
    const item = await (await post('Water the plants')).json();
    const after = Date.now();

    expect(typeof item.createdAt).toBe('string');
    const created = Date.parse(item.createdAt);
    expect(created).toBeGreaterThanOrEqual(before);
    expect(created).toBeLessThanOrEqual(after);
    expect(await (await patch(item.id, { done: true })).json()).toMatchObject({ createdAt: item.createdAt });
  });

  it('returns a null due date when none is given', async () => {
    const item = await (await post('Water the plants')).json();
    expect(item.dueDate).toBeNull();
  });

  it('stores a calendar due date on POST and PATCH', async () => {
    const created = await fetch(`${base}/api/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Send the invoice', dueDate: '2026-12-09' }),
    });
    expect(created.status).toBe(201);
    const item = await created.json();
    expect(item).toMatchObject({ title: 'Send the invoice', dueDate: '2026-12-09' });

    const moved = await patch(item.id, { dueDate: '2027-01-31' });
    expect(await moved.json()).toMatchObject({ dueDate: '2027-01-31' });

    const cleared = await patch(item.id, { dueDate: null });
    expect(await cleared.json()).toMatchObject({ dueDate: null });
    expect((await (await fetch(`${base}/api/todos`)).json())[0].dueDate).toBeNull();
  });

  it('refuses a due date that is not a calendar date, and changes nothing', async () => {
    const item = await (await post('Call Sam')).json();
    const bad = ['2026-02-30', '2026-13-01', '2026-12-9', '2026-12-09T10:00', '2026-12-09Z', '', 20261209, '9 Dec'];

    for (const dueDate of bad) {
      const created = await fetch(`${base}/api/todos`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Never stored', dueDate }),
      });
      expect(created.status).toBe(400);
      expect(await created.json()).toHaveProperty('error');

      const res = await patch(item.id, { title: 'Changed', dueDate });
      expect(res.status).toBe(400);
      expect(await res.json()).toHaveProperty('error');
    }

    const list = await (await fetch(`${base}/api/todos`)).json();
    expect(list).toEqual([expect.objectContaining({ title: 'Call Sam', dueDate: null })]);
  });

  it('deletes an item', async () => {
    const item = await (await post('Book the train')).json();
    const res = await fetch(`${base}/api/todos/${item.id}`, { method: 'DELETE' });
    expect(res.status).toBe(204);

    expect(await (await fetch(`${base}/api/todos`)).json()).toEqual([]);
    const again = await fetch(`${base}/api/todos/${item.id}`, { method: 'DELETE' });
    expect(again.status).toBe(404);
  });

  it('keeps the creation order', async () => {
    await post('one');
    await post('two');
    await post('three');
    const list = await (await fetch(`${base}/api/todos`)).json();
    expect(list.map((t: { title: string }) => t.title)).toEqual(['one', 'two', 'three']);
  });

  it('passes other paths on to the next handler', async () => {
    const res = await fetch(`${base}/`);
    expect(res.status).toBe(418);
  });

  it('answers 404 for an unknown API path', async () => {
    const res = await fetch(`${base}/api/nothing`);
    expect(res.status).toBe(404);
  });
});
