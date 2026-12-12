import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { formatDue, todayKey } from '../src/dates';
import { installFakeApi } from './fakeApi';

const byId = (id: string) => screen.getByTestId(id);
const rows = () => screen.queryAllByTestId('task-row');
/** A calendar date, relative to today in the user's time zone. */
const dayOffset = (days: number) => {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return todayKey(day);
};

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

describe('clear all', () => {
  it('shows the button only when there is at least one task', async () => {
    const { user } = await renderApp();
    expect(screen.queryByTestId('clear-all')).not.toBeInTheDocument();

    await user.type(byId('add-input'), 'One{Enter}');
    expect(await screen.findByText('One')).toBeInTheDocument();
    expect(byId('clear-all')).toHaveTextContent('Clear all');
  });

  it('shows Clear all beside Clear done', async () => {
    await renderApp([{ title: 'One', done: true }, { title: 'Two' }]);
    expect(byId('clear-done')).toBeInTheDocument();
    expect(byId('clear-all')).toBeInTheDocument();
  });

  it('opens a dialog with a title, Cancel and Remove all, and focuses Cancel', async () => {
    const { user, api } = await renderApp([{ title: 'One' }, { title: 'Two' }]);
    await user.click(byId('clear-all'));

    const dialog = byId('confirm-dialog');
    expect(dialog).toHaveAttribute('role', 'dialog');
    expect(within(dialog).getByRole('heading', { name: 'Remove all tasks?' })).toBeInTheDocument();
    expect(dialog).toHaveAccessibleName('Remove all tasks?');
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Remove all' })).toBeInTheDocument();
    expect(api.calls.filter((c) => c.startsWith('DELETE'))).toHaveLength(0);
  });

  it('removes every task when the user confirms', async () => {
    const { user, api } = await renderApp([{ title: 'One' }, { title: 'Two', done: true }]);
    await user.click(byId('clear-all'));
    await user.click(byId('confirm-remove'));

    await waitFor(() => expect(rows()).toHaveLength(0));
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Nothing to do yet')).toBeInTheDocument();
    expect(screen.queryByTestId('clear-all')).not.toBeInTheDocument();
    await waitFor(() => expect(api.todos).toEqual([]));
  });

  it('moves focus to the add field after Remove all, since the button goes away', async () => {
    const { user } = await renderApp([{ title: 'One' }]);
    await user.click(byId('clear-all'));
    await user.click(byId('confirm-remove'));

    await waitFor(() => expect(rows()).toHaveLength(0));
    expect(byId('add-input')).toHaveFocus();
  });

  it('changes nothing when the user cancels, and returns focus to the button', async () => {
    const { user, api } = await renderApp([{ title: 'One' }, { title: 'Two' }]);
    await user.click(byId('clear-all'));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
    expect(rows()).toHaveLength(2);
    expect(byId('clear-all')).toHaveFocus();
    expect(api.calls.filter((c) => c.startsWith('DELETE'))).toHaveLength(0);
  });

  it('closes with Escape and returns focus to the button', async () => {
    const { user, api } = await renderApp([{ title: 'One' }]);
    await user.click(byId('clear-all'));
    await user.keyboard('{Escape}');

    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
    expect(byId('clear-all')).toHaveFocus();
    expect(rows()).toHaveLength(1);
    expect(api.calls.filter((c) => c.startsWith('DELETE'))).toHaveLength(0);
  });

  it('keeps Tab inside the dialog', async () => {
    const { user } = await renderApp([{ title: 'One' }]);
    await user.click(byId('clear-all'));
    const dialog = byId('confirm-dialog');

    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Remove all' })).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(within(dialog).getByRole('button', { name: 'Remove all' })).toHaveFocus();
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

describe('due dates: adding', () => {
  it('adds a title with no date exactly as before', async () => {
    const { user, api } = await renderApp();
    await user.type(byId('add-input'), 'Buy oat milk{Enter}');

    expect(await screen.findByText('Buy oat milk')).toBeInTheDocument();
    expect(byId('add-date')).toHaveValue('');
    expect(screen.queryByTestId('task-due')).not.toBeInTheDocument();
    expect(screen.queryByTestId('task-overdue')).not.toBeInTheDocument();
    await waitFor(() => expect(api.todos[0]).toMatchObject({ title: 'Buy oat milk', dueDate: null }));
  });

  it('sends the title and the date together and shows the chip', async () => {
    const { user, api } = await renderApp();
    const due = dayOffset(3);
    fireEvent.change(byId('add-date'), { target: { value: due } });
    await user.type(byId('add-input'), 'Send the invoice');
    await user.click(byId('add-button'));

    expect(await screen.findByText('Send the invoice')).toBeInTheDocument();
    expect(byId('task-due')).toHaveTextContent(`Due ${formatDue(due)}`);
    expect(byId('add-date')).toHaveValue('');
    expect(byId('add-input')).toHaveFocus();
    await waitFor(() => expect(api.todos[0]).toMatchObject({ title: 'Send the invoice', dueDate: due }));
  });

  it('sends nothing for a date without a title and keeps focus in the field', async () => {
    const { user, api } = await renderApp();
    fireEvent.change(byId('add-date'), { target: { value: dayOffset(2) } });
    await user.click(byId('add-button'));

    expect(byId('add-input')).toHaveFocus();
    expect(rows()).toHaveLength(0);
    expect(api.calls.filter((c) => c.startsWith('POST'))).toHaveLength(0);
  });

  it('accepts a past date', async () => {
    const { user, api } = await renderApp();
    const past = dayOffset(-30);
    fireEvent.change(byId('add-date'), { target: { value: past } });
    await user.type(byId('add-input'), 'Old task{Enter}');

    expect(await screen.findByTestId('task-overdue')).toHaveTextContent(`Overdue: ${formatDue(past)}`);
    await waitFor(() => expect(api.todos[0].dueDate).toBe(past));
  });
});

describe('due dates: row date control', () => {
  it('sets, changes and clears the due date', async () => {
    const { api } = await renderApp([{ title: 'Water the plants' }]);
    expect(screen.queryByTestId('task-due')).not.toBeInTheDocument();

    const later = dayOffset(10);
    fireEvent.change(byId('task-date'), { target: { value: later } });
    expect(byId('task-due')).toHaveTextContent(`Due ${formatDue(later)}`);
    await waitFor(() => expect(api.todos[0].dueDate).toBe(later));

    const sooner = dayOffset(5);
    fireEvent.change(byId('task-date'), { target: { value: sooner } });
    expect(byId('task-due')).toHaveTextContent(`Due ${formatDue(sooner)}`);
    await waitFor(() => expect(api.todos[0].dueDate).toBe(sooner));

    fireEvent.change(byId('task-date'), { target: { value: '' } });
    expect(screen.queryByTestId('task-due')).not.toBeInTheDocument();
    expect(byId('task-title')).toHaveTextContent('Water the plants');
    await waitFor(() => expect(api.todos[0].dueDate).toBeNull());
  });

  it('rolls the date back and shows the banner when the API refuses it', async () => {
    const before = dayOffset(4);
    const { user, api } = await renderApp([{ title: 'Pay rent', dueDate: before }]);
    api.failNext('PATCH');
    fireEvent.change(byId('task-date'), { target: { value: '' } });

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn.t save that change/i);
    expect(byId('task-date')).toHaveValue(before);
    expect(byId('task-due')).toHaveTextContent(`Due ${formatDue(before)}`);

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(api.todos[0].dueDate).toBeNull());
    expect(screen.queryByTestId('task-due')).not.toBeInTheDocument();
  });
});

describe('due dates: display', () => {
  it('shows the year only in other years', async () => {
    const thisYear = new Date().getFullYear();
    await renderApp([
      { title: 'This year', done: true, dueDate: `${thisYear}-03-05` },
      { title: 'Last year', done: true, dueDate: '2025-12-09' },
    ]);
    const chips = screen.getAllByTestId('task-due');
    expect(chips[0]).toHaveTextContent('Due 5 Mar');
    expect(chips[0]).not.toHaveTextContent(String(thisYear));
    expect(chips[1]).toHaveTextContent('Due 9 Dec 2025');
  });

  it('marks an open task due before today as overdue, with text', async () => {
    await renderApp([{ title: 'Send the invoice', dueDate: dayOffset(-1) }]);
    const label = byId('task-overdue');
    expect(label).toHaveTextContent(`Overdue: ${formatDue(dayOffset(-1))}`);
    expect(screen.queryByTestId('task-due')).not.toBeInTheDocument();
  });

  it('does not mark a task due today as overdue', async () => {
    await renderApp([{ title: 'Book the dentist', dueDate: todayKey() }]);
    expect(byId('task-due')).toHaveTextContent(`Due ${formatDue(todayKey())}`);
    expect(screen.queryByTestId('task-overdue')).not.toBeInTheDocument();
  });

  it('never marks a done task as overdue, and keeps the strikethrough', async () => {
    await renderApp([{ title: 'Filed the return', done: true, dueDate: dayOffset(-7) }]);
    expect(screen.queryByTestId('task-overdue')).not.toBeInTheDocument();
    expect(byId('task-due')).toHaveTextContent(`Due ${formatDue(dayOffset(-7))}`);
    expect(byId('task-title')).toHaveClass(/done/);
  });

  it('keeps the creation order whatever the due dates', async () => {
    await renderApp([
      { title: 'One', dueDate: dayOffset(9) },
      { title: 'Two' },
      { title: 'Three', dueDate: dayOffset(-9) },
    ]);
    expect(screen.getAllByTestId('task-title').map((t) => t.textContent)).toEqual(['One', 'Two', 'Three']);
  });

  it('does not show overdue in the header, footer or filters', async () => {
    await renderApp([{ title: 'Late', dueDate: dayOffset(-2) }]);
    expect(byId('progress')).toHaveTextContent('0 of 1 done');
    expect(byId('filter-active')).toHaveAccessibleName(/active\s*1/i);
    expect(screen.queryByText(/overdue/i, { selector: 'header *, footer *' })).not.toBeInTheDocument();
  });
});
