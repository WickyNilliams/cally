import { parseDate } from "../utils/date.js";
import type { PlainDate } from "../utils/temporal.js";
import {
  CalendarBase,
  type CalendarElementProps,
} from "../calendar-base/calendar-base.js";
import type { ComponentProps } from "../utils/base.js";

export type CalendarDateProps = ComponentProps<CalendarElementProps>;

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
