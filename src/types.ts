export type Todo = {
  id: string;
  title: string;
  done: boolean;
  /** A calendar date as YYYY-MM-DD, or null when the task has no due date. */
  dueDate: string | null;
  /** An ISO time such as 2026-12-13T09:30:00.000Z; missing on tasks saved before it was stored. */
  createdAt?: string;
};

export type Filter = 'all' | 'active' | 'done';
