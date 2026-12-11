export type Todo = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
};

export type Filter = 'all' | 'active' | 'done';
