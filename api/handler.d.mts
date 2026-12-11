import type { IncomingMessage, ServerResponse } from 'node:http';

export type TodoApi = (
  req: IncomingMessage,
  res: ServerResponse,
  next?: (error?: unknown) => void,
) => Promise<void>;

/** The to-do API as a Node middleware, with in-memory storage. */
export function createTodoApi(): TodoApi;
