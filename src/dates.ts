const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Today's calendar date in the user's time zone, as YYYY-MM-DD. */
export const todayKey = (now = new Date()) =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** A task is overdue from the day after its due date; the comparison is on calendar dates. */
export const isOverdue = (dueDate: string, today: string) => dueDate < today;

/** Short form such as "9 Dec", with the year only when it is not the current year. */
export function formatDue(dueDate: string, now = new Date()) {
  const [year, month, day] = dueDate.split('-').map(Number);
  const short = `${day} ${MONTHS[month - 1]}`;
  return year === now.getFullYear() ? short : `${short} ${year}`;
}

/** The day a task was created in the user's time zone, in the short form of `formatDue`. */
export const formatCreated = (createdAt: string, now = new Date()) =>
  formatDue(todayKey(new Date(createdAt)), now);
