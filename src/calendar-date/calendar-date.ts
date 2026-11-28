import { parseDate } from "../utils/date.js";
import type { PlainDate } from "../utils/temporal.js";
import { CalendarBase } from "../calendar-base/calendar-base.js";

/**
 * A calendar for selecting a single date
 *
 * @property value - The currently selected date
 */
export class CalendarDate extends CalendarBase {
  protected parse(value: string) {
    const date = parseDate(value);
    return date ? [date] : [];
  }

  constructor() {
    super("date");
  }

  protected onSelect(date: PlainDate) {
    this.value = date.toString();
    this.emit("change", undefined, true);
  }
}

CalendarDate.define("calendar-date");

declare global {
  interface HTMLElementTagNameMap {
    "calendar-date": CalendarDate;
  }
}
