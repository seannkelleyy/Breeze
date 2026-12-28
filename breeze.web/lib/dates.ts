import dayjs, { type Dayjs } from 'dayjs';

export const ISO_DATE_FORMAT = 'YYYY-MM-DD';

type DateInput = string | number | Date | Dayjs | null | undefined;

const DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/;

/**
 * Parse a calendar date at local start of day. API date fields are RFC3339
 * timestamps at UTC midnight, so a leading YYYY-MM-DD is treated as the
 * calendar date (never shifted by the user's timezone).
 */
export function parseLocalDate(value: DateInput): Dayjs | null {
  if (value == null || value === '') return null;

  if (typeof value === 'string') {
    const match = DATE_PREFIX.exec(value);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = dayjs(new Date(year, month - 1, day));
      if (parsed.year() !== year || parsed.month() !== month - 1 || parsed.date() !== day) {
        return null;
      }
      return parsed.startOf('day');
    }
  }

  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.startOf('day') : null;
}

/** Format a calendar date as YYYY-MM-DD for date inputs and API payloads. */
export function toISODate(value: DateInput = new Date()): string {
  const parsed = parseLocalDate(value);
  return parsed ? parsed.format(ISO_DATE_FORMAT) : '';
}

/** Today's local calendar date as YYYY-MM-DD (never UTC-shifted). */
export function todayISO(): string {
  return dayjs().format(ISO_DATE_FORMAT);
}

/** Display format used across the app: Jan 2, 2026. */
export function formatDate(value: DateInput): string {
  const parsed = parseLocalDate(value);
  if (!parsed) return typeof value === 'string' ? value : '';
  return parsed.format('MMM D, YYYY');
}

/** Month-level display format: January 2026. */
export function formatMonthYear(value: DateInput): string {
  const parsed = parseLocalDate(value);
  if (!parsed) return typeof value === 'string' ? value : '';
  return parsed.format('MMMM YYYY');
}

/** Format an instant timestamp in the user's local timezone: Jan 2, 2026. */
export function formatTimestampDate(value: DateInput): string {
  if (value == null || value === '') return '';
  const parsed = dayjs(value);
  if (!parsed.isValid()) return typeof value === 'string' ? value : '';
  return parsed.format('MMM D, YYYY');
}
