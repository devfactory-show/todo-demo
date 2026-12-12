import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { installFakeApi } from './fakeApi';

const byId = (id: string) => screen.getByTestId(id);
const rows = () => screen.queryAllByTestId('task-row');

async function renderApp(seed: Parameters<typeof installFakeApi>[0] = []) {
  const api = installFakeApi(seed);
  const user = userEvent.setup();
  render(<App />);
  // The skeleton shows until the first answer arrives.
  await waitFor(() => expect(screen.queryByTestId('loading')).not.toBeInTheDocument());
  return { api, user };
}

describe('empty state', () => {
  it('shows the empty state when there are no tasks', async () => {
    await renderApp();
    expect(screen.getByText('Nothing to do yet')).toBeInTheDocument();
    expect(screen.getByText('Add your first task above')).toBeInTheDocument();
    expect(rows()).toHaveLength(0);
    expect(byId('progress')).toHaveTextContent('No tasks yet');
    expect(screen.queryByTestId('clear-done')).not.toBeInTheDocument();
  });

  it('shows skeleton rows while loading, not a spinner alone', () => {
    installFakeApi();
    render(<App />);
    expect(byId('loading')).toBeInTheDocument();
  });
});

describe('adding', () => {
  it('renders a typed task, clears the field and keeps focus', async () => {
    const { user, api } = await renderApp();
    await user.type(byId('add-input'), 'Buy oat milk{Enter}');

    expect(await screen.findByText('Buy oat milk')).toBeInTheDocument();
    expect(rows()).toHaveLength(1);
    expect(byId('add-input')).toHaveValue('');
    expect(byId('add-input')).toHaveFocus();
    expect(screen.queryByText('Nothing to do yet')).not.toBeInTheDocument();
    await waitFor(() => expect(api.todos.map((t) => t.title)).toEqual(['Buy oat milk']));
  });

  it('keeps the Add button enabled; an empty submit does nothing and keeps focus in the field', async () => {
    const { user, api } = await renderApp();
    expect(byId('add-button')).toBeEnabled();

    await user.click(byId('add-button'));
    expect(byId('add-input')).toHaveFocus();
    await user.type(byId('add-input'), '   {Enter}');
    expect(byId('add-input')).toHaveFocus();

    expect(rows()).toHaveLength(0);
    expect(api.calls.filter((c) => c.startsWith('POST'))).toHaveLength(0);
  });

  it('adds with the Add button', async () => {
    const { user } = await renderApp();
    await user.type(byId('add-input'), 'Call Sam');
    await user.click(byId('add-button'));
    expect(await screen.findByText('Call Sam')).toBeInTheDocument();
    expect(byId('add-input')).toHaveFocus();
  });

  it('shows the banner and removes the task when the API refuses it', async () => {
    const { user, api } = await renderApp();
    api.failNext('POST');
    await user.type(byId('add-input'), 'Doomed{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn.t add/i);
    expect(screen.queryByText('Doomed')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Doomed')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('progress and toggling', () => {
  const seed = [{ title: 'One' }, { title: 'Two' }, { title: 'Three', done: true }];

  it('updates the progress line when a task is toggled', async () => {
    const { user, api } = await renderApp(seed);
    expect(byId('progress')).toHaveTextContent('1 of 3 done');

    await user.click(screen.getAllByTestId('task-checkbox')[0]);
    expect(byId('progress')).toHaveTextContent('2 of 3 done');
    await waitFor(() => expect(api.todos[0].done).toBe(true));

    await user.click(screen.getAllByTestId('task-checkbox')[2]);
    expect(byId('progress')).toHaveTextContent('1 of 3 done');
  });

  it('is announced politely', async () => {
    await renderApp(seed);
    expect(byId('progress')).toHaveAttribute('aria-live', 'polite');
  });

  it('rolls the change back and shows the banner when the API refuses it', async () => {
    const { user, api } = await renderApp(seed);
    api.failNext('PATCH');
    await user.click(screen.getAllByTestId('task-checkbox')[0]);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(byId('progress')).toHaveTextContent('1 of 3 done');
    expect(screen.getAllByTestId('task-checkbox')[0]).not.toBeChecked();
  });
});

describe('tasks left', () => {
  it('counts the tasks that are not done yet', async () => {
    await renderApp([{ title: 'One' }, { title: 'Two', done: true }, { title: 'Three' }]);
    expect(byId('tasks-left')).toHaveTextContent(/^2 tasks left$/);
  });

  it('uses the singular for one task left', async () => {
    const { user } = await renderApp([{ title: 'One' }, { title: 'Two', done: true }]);
    expect(byId('tasks-left')).toHaveTextContent(/^1 task left$/);

    await user.click(byId('filter-done'));
    expect(byId('tasks-left')).toHaveTextContent(/^1 task left$/);
  });

  it('updates when a task is toggled', async () => {
    const { user } = await renderApp([{ title: 'One' }, { title: 'Two' }]);
    await user.click(screen.getAllByTestId('task-checkbox')[0]);
    expect(byId('tasks-left')).toHaveTextContent(/^1 task left$/);
  });

  it('is hidden when the list is empty', async () => {
    await renderApp();
    expect(screen.queryByTestId('tasks-left')).not.toBeInTheDocument();
  });
});

describe('filters', () => {
  const seed = [{ title: 'One' }, { title: 'Two', done: true }, { title: 'Three' }];

  it('shows counts and filters the list', async () => {
    const { user } = await renderApp(seed);
    expect(byId('filter-all')).toHaveAccessibleName(/all\s*3/i);
    expect(byId('filter-active')).toHaveAccessibleName(/active\s*2/i);
    expect(byId('filter-done')).toHaveAccessibleName(/done\s*1/i);

    await user.click(byId('filter-done'));
    expect(rows()).toHaveLength(1);
    expect(screen.getByText('Two')).toBeInTheDocument();

    await user.click(byId('filter-active'));
    expect(rows()).toHaveLength(2);

    await user.click(byId('filter-all'));
    expect(rows()).toHaveLength(3);
  });

  it('moves between filters with the arrow keys', async () => {
    const { user } = await renderApp(seed);
    byId('filter-all').focus();
    await user.keyboard('{ArrowRight}');
    expect(byId('filter-active')).toBeChecked();
    expect(rows()).toHaveLength(2);
  });
});

describe('deleting and clearing', () => {
  it('deletes a task', async () => {
    const { user, api } = await renderApp([{ title: 'One' }, { title: 'Two' }]);
    await user.click(
      within(rows()[0]).getByTestId('task-delete'),
    );
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(screen.queryByText('One')).not.toBeInTheDocument();
    await waitFor(() => expect(api.todos.map((t) => t.title)).toEqual(['Two']));
  });

  it('clears the done tasks', async () => {
    const { user, api } = await renderApp([
      { title: 'One', done: true },
      { title: 'Two' },
      { title: 'Three', done: true },
    ]);
    await user.click(byId('clear-done'));
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(screen.getByText('Two')).toBeInTheDocument();
    expect(screen.queryByTestId('clear-done')).not.toBeInTheDocument();
    await waitFor(() => expect(api.todos.map((t) => t.title)).toEqual(['Two']));
  });
});

describe('inline edit', () => {
  it('has no native tooltip, and describes the edit gesture for assistive tech', async () => {
    await renderApp([{ title: 'Water the plants' }]);
    const title = byId('task-title');
    expect(title).not.toHaveAttribute('title');
    expect(title).toHaveAccessibleDescription(/double-click or press enter to edit/i);
  });

  it('saves with Enter', async () => {
    const { user, api } = await renderApp([{ title: 'Water the plants' }]);
    await user.dblClick(byId('task-title'));
    const input = screen.getByTestId('task-edit-input');
    expect(input).toHaveFocus();
    await user.clear(input);
    await user.type(input, 'Water the ferns{Enter}');

    expect(byId('task-title')).toHaveTextContent('Water the ferns');
    expect(screen.queryByTestId('task-edit-input')).not.toBeInTheDocument();
    expect(byId('task-title')).toHaveFocus();
    await waitFor(() => expect(api.todos[0].title).toBe('Water the ferns'));
  });

  it('opens with Enter on the focused title and cancels with Esc', async () => {
    const { user, api } = await renderApp([{ title: 'Water the plants' }]);
    byId('task-title').focus();
    await user.keyboard('{Enter}');

    const input = screen.getByTestId('task-edit-input');
    await user.clear(input);
    await user.type(input, 'Something else{Escape}');

    expect(screen.queryByTestId('task-edit-input')).not.toBeInTheDocument();
    expect(byId('task-title')).toHaveTextContent('Water the plants');
    expect(api.calls.filter((c) => c.startsWith('PATCH'))).toHaveLength(0);
  });
});
