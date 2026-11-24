import type { Context } from "../utils/base.js";
import { signal, type ReadonlySignal } from "../utils/signals.js";
import type { PlainDate, PlainYearMonth } from "../utils/temporal.js";
import {
  getToday,
  getWeekNumber,
  type DateLike,
  type DaysOfWeek,
} from "../utils/date.js";

/** What descendants of a calendar dispatch, for the calendar to act upon */
export interface DayEvents {
  selectday: PlainDate;
  focusday: PlainDate;
  hoverday: PlainDate;
}

export type CalendarType = "date" | "range" | "multi";

export interface Page {
  start: PlainYearMonth;
  end: PlainYearMonth;
}

export interface CalendarContextValue {
  type: ReadonlySignal<CalendarType>;
  /**
   * The selected dates, regardless of type:
   * - date: zero or one dates
   * - range: empty, or the start and end of the range
   * - multi: any number of dates
   */
  value: ReadonlySignal<PlainDate[]>;
  min: ReadonlySignal<PlainDate | undefined>;
  max: ReadonlySignal<PlainDate | undefined>;
  today: ReadonlySignal<PlainDate | undefined>;
  firstDayOfWeek: ReadonlySignal<DaysOfWeek>;
  isDateDisallowed: ReadonlySignal<((date: DateLike) => boolean) | undefined>;
  getDayParts: ReadonlySignal<((date: DateLike) => string) | undefined>;
  /** given the first day of a week, as shown */
  getWeekNumber: ReadonlySignal<(date: DateLike) => number>;
  /** the month(s) shown. within a month, the same start and end */
  page: ReadonlySignal<Page>;
  focusedDate: ReadonlySignal<PlainDate>;
  showOutsideDays: ReadonlySignal<boolean | undefined>;
  showWeekNumbers: ReadonlySignal<boolean | undefined>;
  locale: ReadonlySignal<string | undefined>;
  formatWeekday: ReadonlySignal<"narrow" | "short">;
}

const today = getToday();
const yearMonth = today.toPlainYearMonth();
// a default of undefined, which is all it ever holds
const none = signal(undefined);

/**
 * Provided by a calendar to its months, headings, and selects. A month
 * provides it too, with its own page, to the headings within it.
 */
export const CalendarContext: Context<CalendarContextValue> = {
  name: "calendar-ctx",
  initial: {
    type: signal("date"),
    value: signal([]),
    min: none,
    max: none,
    today: none,
    firstDayOfWeek: signal(1),
    isDateDisallowed: none,
    getDayParts: none,
    getWeekNumber: signal(getWeekNumber),
    page: signal({ start: yearMonth, end: yearMonth }),
    focusedDate: signal(today),
    showOutsideDays: none,
    showWeekNumbers: none,
    locale: none,
    formatWeekday: signal("narrow"),
  },
};
