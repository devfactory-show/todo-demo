export type Todo = {
  id: string;
  title: string;
  done: boolean;
  /** A calendar date as YYYY-MM-DD, or null when the task has no due date. */
  dueDate: string | null;
  createdAt: string;
};

export type Filter = 'all' | 'active' | 'done';
