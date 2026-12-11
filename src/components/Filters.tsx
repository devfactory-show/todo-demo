import type { Filter } from '../types';
import styles from './Filters.module.css';

type Props = {
  value: Filter;
  counts: Record<Filter, number>;
  onChange: (filter: Filter) => void;
};

const options: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'done', label: 'Done' },
];

/** A radio group: Tab enters it once, the arrow keys move between the options. */
export default function Filters({ value, counts, onChange }: Props) {
  return (
    <div className={styles.group} role="radiogroup" aria-label="Show tasks">
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            className={styles.radio}
            data-testid={`filter-${option.value}`}
            type="radio"
            name="filter"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className={styles.face}>
            {option.label}
            <span className={styles.count}>{counts[option.value]}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
