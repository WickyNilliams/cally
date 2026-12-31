import { toDate } from "./date.js";

type Duration = { months: number } | { years: number } | { days: number };
type CompareResult = -1 | 0 | 1;

const ISO_DATE = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[0-1])$/;

const padZero = (value: number, length: number) =>
  value.toString().padStart(length, "0");

// unlike Temporal, the polyfill uses Date internally. but it doesn't accept
// a Date anywhere, so that it can be replaced by Temporal when available.
const fromDate = (date: Date) =>
  new PlainDate(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate()
  );

export class PlainDate {
  constructor(
    public readonly year: number,
    public readonly month: number,
    public readonly day: number
  ) {}

  // this is an incomplete implementation that only handles arithmetic on a single unit at a time.
  // i didn't want to get into more complex arithmetic since it get tricky fast
  // this is enough to serve my needs and will still be a drop-in replacement when actual Temporal API lands
  add(duration: Duration): PlainDate {
    if ("days" in duration) {
      return fromDate(toDate({ ...this, day: this.day + duration.days }));
    }

    // ensures date arithmetic is constrained
    // e.g. add 1 month to 31st March -> 30th April
    const yearMonth = this.toPlainYearMonth().add(duration);
    const day = Math.min(this.day, yearMonth.daysInMonth);
    return yearMonth.toPlainDate({ day });
  }

  /** The ISO day of week, Monday is 1 and Sunday is 7 */
  get dayOfWeek(): number {
    return toDate(this).getUTCDay() || 7;
  }

  get dayOfYear(): number {
    return (+toDate(this) - Date.UTC(this.year, 0, 0)) / 86400000;
  }

  toString(): string {
    return `${padZero(this.year, 4)}-${padZero(this.month, 2)}-${padZero(this.day, 2)}`;
  }

  toPlainYearMonth() {
    return new PlainYearMonth(this.year, this.month);
  }

  equals(date: PlainDate): boolean {
    return PlainDate.compare(this, date) === 0;
  }

  static compare(a: PlainDate, b: PlainDate): CompareResult {
    if (a.year < b.year) return -1;
    if (a.year > b.year) return 1;
    if (a.month < b.month) return -1;
    if (a.month > b.month) return 1;
    if (a.day < b.day) return -1;
    if (a.day > b.day) return 1;
    return 0;
  }

  static from(value: string): PlainDate {
    const match = value.match(ISO_DATE);

    if (!match) {
      throw new RangeError(value);
    }

    const [, year, month, day] = match;
    return new PlainDate(
      parseInt(year!, 10),
      parseInt(month!, 10),
      parseInt(day!, 10)
    );
  }
}

type YearMonthDuration = { months?: number; years?: number };

export class PlainYearMonth {
  constructor(
    public readonly year: number,
    public readonly month: number
  ) {}

  get daysInMonth(): number {
    // day 0 of the next month is the last day of this one
    return toDate({ year: this.year, month: this.month + 1, day: 0 }).getUTCDate();
  }

  add(duration: YearMonthDuration) {
    const date = toDate(this);
    const months = (duration.months ?? 0) + (duration.years ?? 0) * 12;
    date.setUTCMonth(date.getUTCMonth() + months);

    return new PlainYearMonth(date.getUTCFullYear(), date.getUTCMonth() + 1);
  }

  equals(date: PlainDate | PlainYearMonth) {
    return this.year === date.year && this.month === date.month;
  }

  toPlainDate({ day }: { day: number }) {
    return new PlainDate(this.year, this.month, day);
  }

  static compare(
    a: PlainYearMonth | { year: number; month: number },
    b: PlainYearMonth | { year: number; month: number }
  ): CompareResult {
    if (a.year < b.year) return -1;
    if (a.year > b.year) return 1;
    if (a.month < b.month) return -1;
    if (a.month > b.month) return 1;
    return 0;
  }
}
